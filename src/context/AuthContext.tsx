import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onIdTokenChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { ApiError, apiRequest, registerTokenRefresher } from '../lib/api.ts';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import {
  PortalSession,
  RememberedDeviceAccount,
  SocialMatchOption,
} from '../types/edulincore.ts';

export interface SocialLoginOutcome {
  status: 'logged_in' | 'requires_selection' | 'not_linked';
  session?: PortalSession;
  matches?: SocialMatchOption[];
  googleEmail?: string | null;
  googleIdToken?: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  idToken: string | null;
  portalSession: PortalSession | null;
  loading: boolean;
  revokedNotice: string;
  rememberedDevices: RememberedDeviceAccount[];
  loadingDevices: boolean;
  clearRevokedNotice: () => void;
  refreshRememberedDevices: () => Promise<RememberedDeviceAccount[]>;
  loginWithDevice: (deviceRecordId: number) => Promise<PortalSession>;
  forgetDevice: (deviceRecordId: number) => Promise<void>;
  rememberCurrentDevice: () => Promise<void>;
  signInWithGoogle: () => Promise<string>;
  socialLoginWithGoogle: (opts?: {
    preferredRole?: string;
    selectedAccount?: { role: string; entityId: number; schoolId: number | null };
    rememberDevice?: boolean;
    existingGoogleIdToken?: string;
  }) => Promise<SocialLoginOutcome>;
  linkGoogleAccount: () => Promise<{ email: string }>;
  signOutGoogle: () => Promise<void>;
  refreshSession: (overrideToken?: string) => Promise<PortalSession | null>;
  completePortalLogin: (session: PortalSession, authToken?: string | null) => void;
  portalLogout: () => Promise<void>;
  setPortalSession: React.Dispatch<React.SetStateAction<PortalSession | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const idTokenRef = useRef<string | null>(null);
  const portalSessionRef = useRef<PortalSession | null>(null);
  const explicitLogoutRef = useRef(false);
  const [portalSession, setPortalSessionState] = useState<PortalSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [revokedNotice, setRevokedNotice] = useState('');
  const [rememberedDevices, setRememberedDevices] = useState<RememberedDeviceAccount[]>([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  const setPortalSession: React.Dispatch<React.SetStateAction<PortalSession | null>> = useCallback(
    (action) => {
      setPortalSessionState((prev) => {
        const next = typeof action === 'function' ? action(prev) : action;
        portalSessionRef.current = next;
        return next;
      });
    },
    []
  );

  const refreshRememberedDevices = useCallback(async (): Promise<RememberedDeviceAccount[]> => {
    setLoadingDevices(true);
    try {
      const res = await apiRequest<{ devices: RememberedDeviceAccount[] }>(
        '/api/auth/remembered-devices',
        { timeoutMs: 12000 }
      );
      const list = Array.isArray(res.devices) ? res.devices : [];
      setRememberedDevices(list);
      return list;
    } catch {
      return [];
    } finally {
      setLoadingDevices(false);
    }
  }, []);

  const completePortalLogin = useCallback(
    (session: PortalSession, authToken?: string | null) => {
      explicitLogoutRef.current = false;
      if (authToken) {
        idTokenRef.current = authToken;
        setIdToken(authToken);
      }
      setPortalSession(session);
      void refreshRememberedDevices();
    },
    [refreshRememberedDevices, setPortalSession]
  );

  useEffect(() => {
    registerTokenRefresher(async () => {
      const current = auth.currentUser;
      if (!current) return idTokenRef.current;
      const fresh = await current.getIdToken(true);
      idTokenRef.current = fresh;
      setIdToken(fresh);
      return fresh;
    });
    return () => registerTokenRefresher(null);
  }, []);

  const refreshSession = useCallback(
    async (overrideToken?: string): Promise<PortalSession | null> => {
      const tokenToUse = overrideToken ?? idTokenRef.current;
      if (!tokenToUse) {
        setPortalSession(null);
        return null;
      }
      try {
        const res = await apiRequest<{ portalSession: PortalSession | null }>('/api/auth/session', {
          token: tokenToUse,
          timeoutMs: 25000,
        });
        setPortalSession(res.portalSession);
        return res.portalSession;
      } catch (err) {
        // Keep active session intact on transient network or 5xx traffic spikes so users are never kicked out mid-entry
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setPortalSession(null);
          return null;
        }
        return portalSessionRef.current;
      }
    },
    [setPortalSession]
  );

  useEffect(() => {
    const handleRevoked = (ev: Event) => {
      const detail = (ev as CustomEvent<{ code?: string; message?: string }>).detail;
      if (detail?.code === 'PASSWORD_RESET_REQUIRED' || detail?.code === 'SCHOOL_SUSPENDED') {
        void refreshSession();
        return;
      }
      setPortalSession(null);
      setRevokedNotice(
        detail?.message || 'Your portal access was updated by Super Admin or District Admin.'
      );
    };
    window.addEventListener('edulincore:portal-revoked', handleRevoked);
    return () => window.removeEventListener('edulincore:portal-revoked', handleRevoked);
  }, [refreshSession, setPortalSession]);

  useEffect(() => {
    let initialResolved = false;
    const unsub = onIdTokenChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && !explicitLogoutRef.current) {
        try {
          const token = await user.getIdToken();
          if (!idTokenRef.current?.startsWith('edl1.')) {
            idTokenRef.current = token;
            setIdToken(token);
            if (!initialResolved || !portalSessionRef.current) {
              await refreshSession(token);
            }
          }
        } catch {
          if (!initialResolved && !idTokenRef.current?.startsWith('edl1.')) {
            idTokenRef.current = null;
            setIdToken(null);
            setPortalSession(null);
          }
        }
      } else if (!idTokenRef.current?.startsWith('edl1.')) {
        // Try HttpOnly trusted-device cookie auto-login on boot when no active portal token is in memory
        if (!initialResolved && !explicitLogoutRef.current) {
          try {
            const auto = await apiRequest<{
              authToken: string | null;
              portalSession: PortalSession | null;
            }>('/api/auth/auto-login', { timeoutMs: 12000 });
            if (auto.authToken && auto.portalSession) {
              idTokenRef.current = auto.authToken;
              setIdToken(auto.authToken);
              setPortalSession(auto.portalSession);
            } else {
              idTokenRef.current = null;
              setIdToken(null);
              setPortalSession(null);
            }
          } catch {
            idTokenRef.current = null;
            setIdToken(null);
            setPortalSession(null);
          }
        } else {
          idTokenRef.current = null;
          setIdToken(null);
          setPortalSession(null);
        }
      }
      if (!initialResolved) {
        void refreshRememberedDevices();
      }
      initialResolved = true;
      setLoading(false);
    });
    return () => unsub();
  }, [refreshRememberedDevices, refreshSession, setPortalSession]);

  const signInWithGoogle = useCallback(async (): Promise<string> => {
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const token = await result.user.getIdToken();
      idTokenRef.current = token;
      setFirebaseUser(result.user);
      setIdToken(token);
      await refreshSession(token);
      return token;
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'Google Sign-In domain is not yet allowlisted in Firebase Console. Sign in with your portal ID/password or add this hostname in Firebase Authentication Authorized Domains.'
        );
      }
      throw err;
    }
  }, [refreshSession]);

  const socialLoginWithGoogle = useCallback(
    async (opts?: {
      preferredRole?: string;
      selectedAccount?: { role: string; entityId: number; schoolId: number | null };
      rememberDevice?: boolean;
      existingGoogleIdToken?: string;
    }): Promise<SocialLoginOutcome> => {
      let googleToken = opts?.existingGoogleIdToken ?? '';
      let googleEmailFromUser: string | null = null;

      if (!googleToken) {
        try {
          const result = await signInWithPopup(auth, googleAuthProvider);
          googleToken = await result.user.getIdToken();
          googleEmailFromUser = result.user.email ?? null;
          setFirebaseUser(result.user);
        } catch (err) {
          const code = (err as { code?: string } | null)?.code;
          if (code === 'auth/unauthorized-domain') {
            throw new Error(
              'Google Sign-In is not enabled for this deployment domain yet. Sign in with your EduLinCore ID/email and password below, or add this domain in Firebase Auth.'
            );
          }
          if (code === 'auth/popup-closed-by-user') {
            throw new Error('Google sign-in popup was closed before completing.');
          }
          throw err;
        }
      }

      try {
        const res = await apiRequest<{
          success?: boolean;
          requiresSelection?: boolean;
          authToken?: string;
          portalSession?: PortalSession;
          matches?: SocialMatchOption[];
          googleEmail?: string | null;
        }>('/api/auth/social-login', {
          method: 'POST',
          body: {
            googleIdToken: googleToken,
            preferredRole: opts?.preferredRole,
            selectedAccount: opts?.selectedAccount,
            rememberDevice: opts?.rememberDevice ?? true,
          },
        });

        if (res.requiresSelection && Array.isArray(res.matches)) {
          return {
            status: 'requires_selection',
            matches: res.matches,
            googleEmail: res.googleEmail ?? googleEmailFromUser,
            googleIdToken: googleToken,
          };
        }

        if (res.portalSession && res.authToken) {
          completePortalLogin(res.portalSession, res.authToken);
          return {
            status: 'logged_in',
            session: res.portalSession,
          };
        }

        return { status: 'not_linked', googleEmail: googleEmailFromUser };
      } catch (err) {
        if (err instanceof ApiError && err.code === 'SOCIAL_ACCOUNT_NOT_LINKED') {
          return {
            status: 'not_linked',
            googleEmail: googleEmailFromUser,
            googleIdToken: googleToken,
          };
        }
        throw err;
      }
    },
    [completePortalLogin]
  );

  const linkGoogleAccount = useCallback(async (): Promise<{ email: string }> => {
    const activeToken = idTokenRef.current;
    if (!activeToken) {
      throw new Error('Sign into a portal before linking your Google account.');
    }
    let googleToken = '';
    let email = '';
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      googleToken = await result.user.getIdToken();
      email = result.user.email || '';
      setFirebaseUser(result.user);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'Google Sign-In is not allowlisted for this domain yet in Firebase Authentication.'
        );
      }
      throw err;
    }
    await apiRequest('/api/auth/social-link', {
      method: 'POST',
      token: activeToken,
      body: { googleIdToken: googleToken },
    });
    return { email };
  }, []);

  const loginWithDevice = useCallback(
    async (deviceRecordId: number): Promise<PortalSession> => {
      const res = await apiRequest<{ authToken: string; portalSession: PortalSession }>(
        '/api/auth/device-login',
        {
          method: 'POST',
          body: { deviceRecordId },
        }
      );
      completePortalLogin(res.portalSession, res.authToken);
      return res.portalSession;
    },
    [completePortalLogin]
  );

  const forgetDevice = useCallback(
    async (deviceRecordId: number): Promise<void> => {
      await apiRequest(`/api/auth/remembered-devices/${deviceRecordId}`, {
        method: 'DELETE',
      });
      setRememberedDevices((prev) => prev.filter((d) => d.id !== deviceRecordId));
    },
    []
  );

  const rememberCurrentDevice = useCallback(async (): Promise<void> => {
    const tokenToUse = idTokenRef.current;
    if (!tokenToUse) throw new Error('Sign in first to remember this device.');
    await apiRequest('/api/auth/remember-current-device', {
      method: 'POST',
      token: tokenToUse,
    });
    await refreshRememberedDevices();
  }, [refreshRememberedDevices]);

  const portalLogout = useCallback(async () => {
    explicitLogoutRef.current = true;
    const tokenToUse = idTokenRef.current;
    if (tokenToUse) {
      try {
        await apiRequest('/api/auth/portal-logout', {
          method: 'POST',
          token: tokenToUse,
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    idTokenRef.current = null;
    setIdToken(null);
    setPortalSession(null);
    await refreshRememberedDevices();
  }, [refreshRememberedDevices, setPortalSession]);

  const signOutGoogle = useCallback(async () => {
    await portalLogout();
    if (auth.currentUser) {
      await signOut(auth);
    }
    idTokenRef.current = null;
    setFirebaseUser(null);
    setIdToken(null);
    setPortalSession(null);
  }, [portalLogout, setPortalSession]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        idToken,
        portalSession,
        loading,
        revokedNotice,
        rememberedDevices,
        loadingDevices,
        clearRevokedNotice: () => setRevokedNotice(''),
        refreshRememberedDevices,
        loginWithDevice,
        forgetDevice,
        rememberCurrentDevice,
        signInWithGoogle,
        socialLoginWithGoogle,
        linkGoogleAccount,
        signOutGoogle,
        refreshSession,
        completePortalLogin,
        portalLogout,
        setPortalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
