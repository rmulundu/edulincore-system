import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageSquare, Share2 } from 'lucide-react';
import { AlertBanner } from '../../components/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface DemoRequestRow {
  id: number;
  requesterName: string;
  organizationName: string;
  organizationType: string;
  district: string | null;
  email: string | null;
  phoneNumber: string;
  demoRoleUsed: string | null;
  message: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

interface DemoHubResponse {
  requests: DemoRequestRow[];
  demoSchools: Array<{
    id: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
  }>;
  demoDebs: Array<{
    id: number;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    district: string;
  }>;
  demoPeo?: Array<{
    id: number;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    province: string;
  }>;
}

const SHARE_LINKS = [
  {
    key: 'all',
    label: 'All Portals Demo Launcher',
    path: '/demo',
    audience: 'For prospective schools, districts, or provinces to explore every role',
    credentials: 'One-click launch · Password (if typing manually): demo123',
  },
  {
    key: 'school',
    label: 'School Portals Demo (All 5 Roles)',
    path: '/demo/school',
    audience: 'For Schools testing Student, Parent, Teacher, School IT & Headteacher together',
    credentials: 'All 5 school demo accounts · Password (if typing manually): demo123',
  },
  {
    key: 'peo',
    label: 'PEO Provincial Office Demo',
    path: '/demo/peo',
    audience: 'For Provincial Education Officers overseeing districts & schools',
    credentials: 'demo.peo@edulincore.com · Password: demo123 · Demo Province',
  },
  {
    key: 'district_admin',
    label: 'District System Admin Demo',
    path: '/demo/district-admin',
    audience: 'For District System Administrators managing district schools, DEBS & school leaders',
    credentials: 'demo.districtadmin@edulincore.com · Password: demo123 · Demo District',
  },
  {
    key: 'debs',
    label: 'DEBS District Office Demo',
    path: '/demo/debs',
    audience: 'For District Education Board Secretaries',
    credentials: 'demo.debs@edulincore.com · Password: demo123 · Demo District',
  },
  {
    key: 'headteacher',
    label: 'Headteacher Demo',
    path: '/demo/headteacher',
    audience: 'For School Headteachers & Principals',
    credentials: 'demo.head@edulincore.com · Password: demo123 · EduLinCore Demo Combined School',
  },
  {
    key: 'it',
    label: 'Senior School IT Demo',
    path: '/demo/it',
    audience: 'For Senior School IT & Data Administrators',
    credentials: 'demo.it@edulincore.com · Password: demo123 · EduLinCore Demo Combined School',
  },
  {
    key: 'teacher',
    label: 'Teacher Marks Portal Demo',
    path: '/demo/teacher',
    audience: 'For Subject & Class Teachers',
    credentials: 'demo.teacher@edulincore.com · Password: demo123 · EduLinCore Demo Combined School',
  },
  {
    key: 'parent',
    label: 'Parent / Guardian Demo',
    path: '/demo/parent',
    audience: 'For Parents viewing report cards',
    credentials: 'demo.parent@edulincore.com · Password: demo123 · EduLinCore Demo Combined School',
  },
  {
    key: 'student',
    label: 'Student Portal Demo',
    path: '/demo/student',
    audience: 'For Pupils / Students checking results',
    credentials: 'Student ID: 2610001 (No password) · EduLinCore Demo Combined School',
  },
];

export function AdminDemoHubPanel() {
  const { idToken } = useAuth();
  const [data, setData] = useState<DemoHubResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const load = useCallback(async () => {
    if (!idToken) return;
    try {
      const res = await apiRequest<DemoHubResponse>('/api/admin/demo-hub', {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load demo hub.');
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      setErr('Unable to copy automatically. Select and copy the link manually.');
    }
  };

  const updateRequestStatus = async (id: number, status: string) => {
    setErr('');
    setMsg('');
    const currentReq = data?.requests.find((r) => r.id === id);
    try {
      await apiRequest(`/api/admin/demo-requests/${id}`, {
        method: 'PATCH',
        token: idToken,
        body: { status, adminNotes: notesById[id] ?? currentReq?.adminNotes ?? '' },
      });
      setMsg(`Version request #${id} updated to ${status}.`);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to update request.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1e3a8a]">
            Client Demo Links &amp; Version Requests
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Share direct sandbox links with prospective schools and DEBS offices. All demo sessions
            display a Request Full Version prompt pointing directly to you.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            copyText(
              'full_invite',
              `Hello! Try our EduLinCore School, DEBS, District System Admin & PEO Live Demo here:\n${origin}/demo\n\nDirect PEO Demo: ${origin}/demo/peo\nDirect District System Admin Demo: ${origin}/demo/district-admin\nDirect DEBS Demo: ${origin}/demo/debs\nDirect School Demo: ${origin}/demo/school\n\nDemo Password (if typing manually): demo123\nTo activate the full version for your institution, contact the Super Admin on +260 977 323 918 or admin@edulincore.com.`
            )
          }
          className="shrink-0 px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          {copiedKey === 'full_invite' ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Invite Message Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>Copy Client WhatsApp / Email Invite</span>
            </>
          )}
        </button>
      </div>

      <AlertBanner
        visible={Boolean(err)}
        className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
      >
        {err}
      </AlertBanner>
      <AlertBanner
        visible={Boolean(msg)}
        className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
      >
        {msg}
      </AlertBanner>

      {/* Shareable Demo Links */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Shareable Client Demo Links</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {SHARE_LINKS.length} ready links
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {SHARE_LINKS.map((item) => {
            const fullUrl = `${origin}${item.path}`;
            return (
              <div
                key={item.key}
                className="border border-slate-200 rounded-lg p-4 bg-slate-50/70 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.audience}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(item.key, fullUrl)}
                      className="px-2.5 py-1.5 rounded bg-white border border-slate-300 hover:bg-blue-50 hover:border-blue-300 text-xs font-semibold text-[#1e3a8a] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === item.key ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                    <a
                      href={item.path}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-600"
                      title="Open demo link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <a
                  href={item.path}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-[11px] font-mono text-blue-700 hover:underline bg-white border border-slate-200 rounded px-2.5 py-1.5 truncate"
                >
                  {fullUrl}
                </a>
                <div className="text-[11px] text-slate-600">{item.credentials}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Incoming Full Version Requests */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#1e3a8a]" />
            <h3 className="text-sm font-bold text-slate-900">
              Prospective Client Full-Version Requests
            </h3>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {data?.requests.length ?? 0} total
          </span>
        </div>

        {!data?.requests.length ? (
          <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
            No full-version inquiries submitted yet. When clients test a demo and click “Request Full
            Version”, their details appear here.
          </div>
        ) : (
          <div className="space-y-3">
            {data.requests.map((req) => (
              <div
                key={req.id}
                className="border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50/50"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {req.organizationName}{' '}
                      <span className="text-xs font-medium text-slate-500">
                        · {req.organizationType.replace('_', ' ')}
                        {req.district ? ` · ${req.district}` : ''}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Contact: <strong>{req.requesterName}</strong> · {req.phoneNumber}
                      {req.email ? ` · ${req.email}` : ''}
                    </div>
                    {req.message && (
                      <p className="text-xs text-slate-700 mt-1.5 bg-white border border-slate-200 rounded px-2.5 py-1.5">
                        {req.message}
                      </p>
                    )}
                  </div>

                  <span
                    className={`self-start text-xs font-bold capitalize ${
                      req.status === 'activated'
                        ? 'text-emerald-700'
                        : req.status === 'contacted'
                        ? 'text-blue-700'
                        : req.status === 'closed'
                        ? 'text-slate-600'
                        : 'text-amber-700'
                    }`}
                  >
                    &bull; {req.status}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={notesById[req.id] ?? req.adminNotes ?? ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Admin follow-up notes..."
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(['contacted', 'activated', 'closed'] as const).map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => updateRequestStatus(req.id, nextStatus)}
                        className="px-2.5 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 capitalize cursor-pointer"
                      >
                        Mark {nextStatus}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
