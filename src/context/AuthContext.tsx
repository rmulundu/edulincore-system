import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onIdTokenChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { ApiError, apiRequest, registerTokenRefresher } from '../lib/api.ts';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { PortalSession } from '../types/edulincore.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  idToken: string | null;
  portalSession: PortalSession | null;
  loading: boolean;
  revokedNotice: string;
  clearRevokedNotice: () => void;
  signInWithGoogle: () => Promise<string>;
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
  const [portalSession, setPortalSessionState] = useState<PortalSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [revokedNotice, setRevokedNotice] = useState('');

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

  const completePortalLogin = useCallback(
    (session: PortalSession, authToken?: string | null) => {
      if (authToken) {
        idTokenRef.current = authToken;
        setIdToken(authToken);
      }
      setPortalSession(session);
    },
    [setPortalSession]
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
      if (user) {
        try {
          const token = await user.getIdToken();
          idTokenRef.current = token;
          setIdToken(token);
          if (!initialResolved || !portalSessionRef.current) {
            await refreshSession(token);
          }
        } catch {
          if (!initialResolved) {
            idTokenRef.current = null;
            setIdToken(null);
            setPortalSession(null);
          }
        }
      } else if (!idTokenRef.current?.startsWith('edl1.')) {
        idTokenRef.current = null;
        setIdToken(null);
        setPortalSession(null);
      }
      initialResolved = true;
      setLoading(false);
    });
    return () => unsub();
  }, [refreshSession, setPortalSession]);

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
          'Google Sign-In is not enabled for this domain yet. Sign in directly using your EduLinCore email/ID and password below.'
        );
      }
      throw err;
    }
  }, [refreshSession]);

  const portalLogout = useCallback(async () => {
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
    if (idTokenRef.current?.startsWith('edl1.')) {
      idTokenRef.current = null;
      setIdToken(null);
    }
    setPortalSession(null);
  }, [setPortalSession]);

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
        clearRevokedNotice: () => setRevokedNotice(''),
        signInWithGoogle,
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
