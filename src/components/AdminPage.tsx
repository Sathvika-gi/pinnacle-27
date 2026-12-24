import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Database,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ToastMessage } from '../types';
import {
  adminLogin,
  deleteAdminRegistration,
  deleteAdminUser,
  fetchAdminAuditLogs,
  fetchAdminOverview,
  fetchAdminPaymentProof,
  fetchAdminRegistrations,
  fetchAdminUsers,
  getStoredAdminToken,
  setStoredAdminToken,
  updateRegistrationSettings,
  verifyAdminSession,
  type AdminAuditLogRecord,
  type AdminAuthUserRecord,
  type AdminOverview,
  type AdminRegistrationRecord,
  type PaymentProofRecord,
} from '../services/admin';

type AdminTab = 'overview' | 'registrations' | 'users' | 'audit';

interface ConfirmTarget {
  type: 'registration' | 'user';
  id: string;
  label: string;
  sublabel: string;
}

interface ProofModalTarget {
  proofId: string;
  registrationId: string;
  eventName: string;
  leadName: string;
}

interface AdminPageProps {
  onExit: () => void;
  onToast: (type: ToastMessage['type'], title: string, description?: string) => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function shortUid(uid: string): string {
  if (uid.length <= 12) return uid;
  return `${uid.slice(0, 6)}…${uid.slice(-4)}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function actionBadgeStyle(action: string): string {
  switch (action) {
    case 'REGISTRATIONS_PAUSED':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-300';
    case 'REGISTRATIONS_RESUMED':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    case 'REGISTRATION_DELETED':
    case 'USER_DELETED':
      return 'border-red-500/40 bg-red-500/10 text-red-300';
    case 'ADMIN_LOGIN':
      return 'border-[#F5B800]/40 bg-[#F5B800]/10 text-[#FFD54A]';
    default:
      return 'border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]';
  }
}

export function AdminPage({ onExit, onToast }: AdminPageProps) {
  const prefersReduced = useReducedMotion();
  const confirmCloseRef = useRef<HTMLButtonElement>(null);
  const proofCloseRef = useRef<HTMLButtonElement>(null);

  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [registrations, setRegistrations] = useState<AdminRegistrationRecord[]>([]);
  const [users, setUsers] = useState<AdminAuthUserRecord[]>([]);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);

  // Registration gate form
  const [gateOpen, setGateOpen] = useState(true);
  const [pauseMessage, setPauseMessage] = useState('');
  const [savingGate, setSavingGate] = useState(false);

  // Filters
  const [regSearch, setRegSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [expandedRegId, setExpandedRegId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [expandedUserUid, setExpandedUserUid] = useState<string | null>(null);

  // Confirm delete modal
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Payment proof viewer modal
  const [proofTarget, setProofTarget] = useState<ProofModalTarget | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofData, setProofData] = useState<PaymentProofRecord | null>(null);

  const handleUnauthorized = useCallback(() => {
    setStoredAdminToken(null);
    setAuthenticated(false);
    setOverview(null);
    setRegistrations([]);
    setUsers([]);
    setAuditLogs([]);
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const ov = await fetchAdminOverview();
      setOverview(ov);
      setGateOpen(ov.settings.open);
      setPauseMessage(ov.settings.pauseMessage);

      if (!ov.adminStatus.configured) {
        setRegistrations([]);
        setUsers([]);
        setAuditLogs([]);
        return;
      }

      const [regsRes, usersRes, logsRes] = await Promise.allSettled([
        fetchAdminRegistrations(),
        fetchAdminUsers(),
        fetchAdminAuditLogs(),
      ]);

      if (regsRes.status === 'fulfilled') setRegistrations(regsRes.value);
      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.users);
        setAuthNotice(usersRes.value.authEnabled ? null : usersRes.value.notice ?? null);
      }
      if (logsRes.status === 'fulfilled') setAuditLogs(logsRes.value);

      const firstErr = [regsRes, usersRes, logsRes].find((r) => r.status === 'rejected');
      if (firstErr && firstErr.status === 'rejected') {
        const err = firstErr.reason as Error & { status?: number };
        if (err.status === 401) {
          handleUnauthorized();
          return;
        }
        setDataError(err.message || 'Some Firebase resources could not be loaded.');
      }
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        handleUnauthorized();
        return;
      }
      setDataError(e.message || 'Failed to load Firebase dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    let active = true;
    const token = getStoredAdminToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    verifyAdminSession()
      .then(() => {
        if (!active) return;
        setAuthenticated(true);
      })
      .catch(() => {
        if (!active) return;
        setStoredAdminToken(null);
        setAuthenticated(false);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authenticated) {
      void loadAllData();
    }
  }, [authenticated, loadAllData]);

  useEffect(() => {
    if (!confirmTarget) return;
    confirmCloseRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) setConfirmTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [confirmTarget, deleting]);

  useEffect(() => {
    if (!proofTarget) return;
    proofCloseRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProofTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);

    let active = true;
    setProofLoading(true);
    setProofError(null);
    setProofData(null);

    fetchAdminPaymentProof(proofTarget.proofId)
      .then((data) => {
        if (!active) return;
        setProofData(data);
      })
      .catch((err: Error & { status?: number }) => {
        if (!active) return;
        if (err.status === 401) {
          setProofTarget(null);
          handleUnauthorized();
          return;
        }
        setProofError(err.message || 'Could not load payment proof image.');
      })
      .finally(() => {
        if (active) setProofLoading(false);
      });

    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [proofTarget, handleUnauthorized]);

  const openProofModal = useCallback((reg: AdminRegistrationRecord) => {
    if (!reg.paymentProofId) return;
    setProofTarget({
      proofId: reg.paymentProofId,
      registrationId: reg.id,
      eventName: reg.eventName,
      leadName: reg.leadName,
    });
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loginLoading) return;
    setLoginError(null);
    setLoginLoading(true);
    try {
      await adminLogin(password);
      setPassword('');
      setAuthenticated(true);
      onToast('success', 'Super Admin Verified', 'Access granted to Firebase control console.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify password.';
      setLoginError(msg);
      setShake(true);
      window.setTimeout(() => setShake(false), 450);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = () => {
    handleUnauthorized();
    onToast('info', 'Signed Out', 'Super Admin session ended.');
  };

  const handleSaveGate = async (nextOpen: boolean) => {
    if (savingGate) return;
    setSavingGate(true);
    try {
      const updated = await updateRegistrationSettings(nextOpen, pauseMessage);
      setGateOpen(updated.open);
      setPauseMessage(updated.pauseMessage);
      setOverview((prev) => (prev ? { ...prev, settings: updated } : prev));
      const logs = await fetchAdminAuditLogs().catch(() => auditLogs);
      setAuditLogs(logs);
      onToast(
        'success',
        updated.open ? 'Registrations Opened' : 'Registrations Paused',
        updated.open
          ? 'Participants can now submit new registrations.'
          : 'New registration submissions are now blocked.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update registration gate.';
      onToast('error', 'Update Failed', msg);
    } finally {
      setSavingGate(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget || deleting) return;
    setDeleting(true);
    try {
      if (confirmTarget.type === 'registration') {
        await deleteAdminRegistration(confirmTarget.id);
        setRegistrations((prev) => prev.filter((r) => r.id !== confirmTarget.id));
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                counts: {
                  ...prev.counts,
                  registrations: Math.max(0, prev.counts.registrations - 1),
                  auditLogs: prev.counts.auditLogs + 1,
                },
              }
            : prev
        );
        onToast('success', 'Registration Deleted', confirmTarget.id);
      } else {
        const result = await deleteAdminUser(confirmTarget.id);
        const removedRegIds = new Set(result.deletedRegistrationIds);
        setUsers((prev) => prev.filter((u) => u.uid !== confirmTarget.id));
        if (removedRegIds.size > 0) {
          setRegistrations((prev) => prev.filter((r) => !removedRegIds.has(r.id)));
        }
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                counts: {
                  ...prev.counts,
                  users: Math.max(0, prev.counts.users - (result.deletedAuthUser ? 1 : 0)),
                  registrations: Math.max(
                    0,
                    prev.counts.registrations - result.deletedRegistrations
                  ),
                  auditLogs: prev.counts.auditLogs + 1,
                },
              }
            : prev
        );
        const parts: string[] = [];
        if (result.deletedAuthUser) parts.push('Auth account');
        if (result.deletedProfile) parts.push('profile');
        parts.push(
          `${result.deletedRegistrations} registration${result.deletedRegistrations === 1 ? '' : 's'}`
        );
        onToast(
          'success',
          'User Completely Deleted',
          `${confirmTarget.label} — swept ${parts.join(', ')}.`
        );
      }
      const logs = await fetchAdminAuditLogs().catch(() => auditLogs);
      setAuditLogs(logs);
      setConfirmTarget(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete operation failed.';
      onToast('error', 'Delete Failed', msg);
    } finally {
      setDeleting(false);
    }
  };

  const eventOptions = useMemo(() => {
    const names = Array.from(new Set(registrations.map((r) => r.eventName))).sort();
    return names;
  }, [registrations]);

  const userMaps = useMemo(() => {
    const byUid = new Map<string, AdminAuthUserRecord>();
    const byEmail = new Map<string, AdminAuthUserRecord>();
    for (const u of users) {
      byUid.set(u.uid, u);
      const emailKey = (u.email ?? '').trim().toLowerCase();
      if (emailKey) byEmail.set(emailKey, u);
    }
    return { byUid, byEmail };
  }, [users]);

  const getOwnerForRegistration = useCallback(
    (reg: AdminRegistrationRecord): AdminAuthUserRecord | null => {
      if (reg.participantUid) {
        const byUid = userMaps.byUid.get(reg.participantUid);
        if (byUid) return byUid;
      }
      const emailKey = reg.email.trim().toLowerCase();
      if (emailKey) {
        return userMaps.byEmail.get(emailKey) ?? null;
      }
      return null;
    },
    [userMaps]
  );

  const registrationsByUserUid = useMemo(() => {
    const map = new Map<string, AdminRegistrationRecord[]>();
    for (const u of users) {
      map.set(u.uid, []);
    }
    for (const reg of registrations) {
      const owner = getOwnerForRegistration(reg);
      if (owner) {
        const list = map.get(owner.uid);
        if (list) list.push(reg);
        else map.set(owner.uid, [reg]);
      }
    }
    return map;
  }, [users, registrations, getOwnerForRegistration]);

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return registrations.filter((r) => {
      if (eventFilter !== 'all' && r.eventName !== eventFilter) return false;
      if (!q) return true;
      const owner = getOwnerForRegistration(r);
      return (
        r.id.toLowerCase().includes(q) ||
        r.leadName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.college.toLowerCase().includes(q) ||
        r.eventName.toLowerCase().includes(q) ||
        (r.teamName ?? '').toLowerCase().includes(q) ||
        (r.participantUid ?? '').toLowerCase().includes(q) ||
        (r.gender ?? '').toLowerCase().includes(q) ||
        (r.members ?? []).some((m) => m.toLowerCase().includes(q)) ||
        (r.memberDetails ?? []).some(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.phone.toLowerCase().includes(q) ||
            m.college.toLowerCase().includes(q) ||
            m.department.toLowerCase().includes(q)
        ) ||
        (owner?.displayName ?? '').toLowerCase().includes(q) ||
        (owner?.email ?? '').toLowerCase().includes(q)
      );
    });
  }, [registrations, regSearch, eventFilter, getOwnerForRegistration]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.uid.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.displayName ?? '').toLowerCase().includes(q) ||
        u.providerIds.some((p) => p.toLowerCase().includes(q))
    );
  }, [users, userSearch]);

  if (checkingSession) {
    return (
      <section className="min-h-screen pt-28 pb-20 px-4 flex items-center justify-center bg-[#0A0A0A]">
        <div className="flex items-center gap-3 text-[#A8A8A8] font-mono-tech text-xs tracking-widest uppercase">
          <Loader2 className="w-4 h-4 animate-spin text-[#F5B800]" />
          <span>Verifying session...</span>
        </div>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="min-h-screen pt-28 pb-20 px-4 sm:px-6 flex items-center justify-center bg-[#0A0A0A]">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={`w-full max-w-md rounded-2xl border border-[#2C2C2C] bg-[#161616] p-7 sm:p-9 shadow-[0_24px_70px_rgba(0,0,0,0.75)] ${
            shake ? 'animate-shake' : ''
          }`}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl border border-[#F5B800]/40 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800]">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5B800]">
                Restricted Console
              </p>
              <h1 className="font-display text-2xl font-extrabold text-[#F5F5F5]">
                Super Admin
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#A8A8A8] leading-relaxed mb-6">
            Enter the backend developer password configured in{' '}
            <code className="font-mono-tech text-xs text-[#FFD54A] bg-[#0A0A0A] px-1.5 py-0.5 rounded border border-[#2C2C2C]">
              SUPER_ADMIN_PASSWORD
            </code>{' '}
            to manage Firebase registrations, user accounts, and database activity.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/50 bg-red-950/30 px-4 py-3 flex items-start gap-2.5 text-xs text-red-300"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
              >
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A8A8A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#A8A8A8] hover:text-[#F5B800] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading || !password.trim()}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] disabled:opacity-60 transition-colors"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Unlock Console</span>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={onExit}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 text-xs text-[#A8A8A8] hover:text-[#F5F5F5] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to PINNACLE&apos;27</span>
          </button>
        </motion.div>
      </section>
    );
  }

  const adminConfigured = overview?.adminStatus.configured ?? false;

  const tabs: { id: AdminTab; label: string; icon: typeof Database; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Database },
    {
      id: 'registrations',
      label: 'Registrations',
      icon: ClipboardList,
      count: overview?.counts.registrations,
    },
    { id: 'users', label: 'User Accounts', icon: Users, count: overview?.counts.users },
    {
      id: 'audit',
      label: 'DB Activity',
      icon: Activity,
      count: overview?.counts.auditLogs,
    },
  ];

  return (
    <section className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-10 bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2C2C2C] pb-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl border border-[#F5B800]/40 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800] shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5B800]">
                Firebase Control Console
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F5F5]">
                Super Admin Panel
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadAllData()}
              disabled={loadingData}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#A8A8A8] hover:border-red-500/50 hover:text-red-300 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Admin SDK Not Configured Notice */}
        {overview && !adminConfigured && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-amber-200">
                Firebase Admin SDK Credentials Missing
              </p>
              <p className="text-amber-100/80 leading-relaxed">
                Password verification worked, but the server cannot read/delete Firestore
                documents or list Firebase Auth users yet. Add these variables to{' '}
                <code className="font-mono-tech text-xs">.env</code> or Vercel secrets:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {overview.adminStatus.missingEnvKeys.map((key) => (
                  <span
                    key={key}
                    className="font-mono-tech text-xs px-2 py-1 rounded bg-[#0A0A0A] border border-amber-500/30 text-[#FFD54A]"
                  >
                    {key}
                  </span>
                ))}
              </div>
              {overview.adminStatus.error && (
                <p className="text-xs text-red-300 pt-1">{overview.adminStatus.error}</p>
              )}
            </div>
          </div>
        )}

        {dataError && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/25 px-4 py-3 text-sm text-red-200 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold uppercase tracking-wider transition-colors ${
                  active
                    ? 'border-[#F5B800] bg-[#F5B800]/15 text-[#F5B800]'
                    : 'border-[#2C2C2C] bg-[#161616] text-[#A8A8A8] hover:text-[#F5F5F5] hover:border-[#F5B800]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono-tech text-[11px] px-1.5 py-0.5 rounded bg-[#0A0A0A] text-[#F5F5F5] tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Registration Gate
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {gateOpen ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <span className="font-display text-2xl font-extrabold text-emerald-300">
                        OPEN
                      </span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-5 h-5 text-amber-400" />
                      <span className="font-display text-2xl font-extrabold text-amber-300">
                        PAUSED
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Total Registrations
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-[#F5F5F5] tabular-nums">
                  {overview?.counts.registrations ?? 0}
                </p>
              </div>

              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Auth User Accounts
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-[#F5F5F5] tabular-nums">
                  {overview?.counts.users ?? 0}
                </p>
              </div>

              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Audit Log Events
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-[#F5F5F5] tabular-nums">
                  {overview?.counts.auditLogs ?? 0}
                </p>
              </div>
            </div>

            {/* Registration Gate Control */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#F5F5F5]">
                      Control New Registrations
                    </h2>
                    <p className="text-sm text-[#A8A8A8] mt-1">
                      Pause or resume incoming Firestore registrations instantly across the app
                      and security rules.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingGate || !adminConfigured}
                    onClick={() => void handleSaveGate(!gateOpen)}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 shrink-0 ${
                      gateOpen
                        ? 'border border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                        : 'bg-[#F5B800] text-[#0A0A0A] hover:bg-[#FFD54A]'
                    }`}
                  >
                    {savingGate ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : gateOpen ? (
                      <PauseCircle className="w-4 h-4" />
                    ) : (
                      <PlayCircle className="w-4 h-4" />
                    )}
                    <span>{gateOpen ? 'Pause Registrations' : 'Resume Registrations'}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="pause-message"
                    className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                  >
                    Custom Pause Message (shown when closed)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      id="pause-message"
                      type="text"
                      value={pauseMessage}
                      onChange={(e) => setPauseMessage(e.target.value)}
                      placeholder="e.g., Online registrations have closed. Spot registration opens at 8:30 AM."
                      className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingGate || !adminConfigured}
                      onClick={() => void handleSaveGate(gateOpen)}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-50 transition-colors shrink-0"
                    >
                      Save Message
                    </button>
                  </div>
                  {overview?.settings.updatedAt && (
                    <p className="font-mono-tech text-[11px] text-[#A8A8A8]">
                      Last updated: {formatDateTime(overview.settings.updatedAt)}
                    </p>
                  )}
                </div>
              </div>

              {/* Firebase App Status */}
              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#F5F5F5]">
                  Firebase App Status
                </h2>
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-2 border-b border-[#2C2C2C] pb-2.5">
                    <dt className="text-[#A8A8A8]">Admin SDK</dt>
                    <dd
                      className={`font-mono-tech text-xs font-semibold ${
                        adminConfigured ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {adminConfigured ? 'CONNECTED' : 'NOT CONFIGURED'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#2C2C2C] pb-2.5">
                    <dt className="text-[#A8A8A8]">Project ID</dt>
                    <dd className="font-mono-tech text-xs text-[#F5F5F5] truncate">
                      {overview?.adminStatus.projectId || '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#2C2C2C] pb-2.5">
                    <dt className="text-[#A8A8A8]">Client Email</dt>
                    <dd className="font-mono-tech text-xs text-[#F5F5F5]">
                      {overview?.adminStatus.clientEmailConfigured ? 'SET' : 'MISSING'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#A8A8A8]">Private Key</dt>
                    <dd className="font-mono-tech text-xs text-[#F5F5F5]">
                      {overview?.adminStatus.privateKeyConfigured ? 'SET' : 'MISSING'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* REGISTRATIONS TAB */}
        {activeTab === 'registrations' && (
          <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#2C2C2C] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A8A8A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="Search by ref ID, name, email, college, or event..."
                  className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:outline-none"
                />
              </div>
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                aria-label="Filter by event"
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-sm text-[#F5F5F5] focus:border-[#F5B800] focus:outline-none"
              >
                <option value="all">All Events ({registrations.length})</option>
                {eventOptions.map((ev) => (
                  <option key={ev} value={ev}>
                    {ev}
                  </option>
                ))}
              </select>
            </div>

            {filteredRegistrations.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#A8A8A8]">
                {loadingData
                  ? 'Loading registrations...'
                  : 'No registration records match your current filter.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2C2C2C] bg-[#0A0A0A]/60 font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                      <th className="py-3.5 px-4">Ref ID</th>
                      <th className="py-3.5 px-4">Event</th>
                      <th className="py-3.5 px-4">Owner Account</th>
                      <th className="py-3.5 px-4">Lead / Team</th>
                      <th className="py-3.5 px-4">College</th>
                      <th className="py-3.5 px-4">Payment Proof</th>
                      <th className="py-3.5 px-4">Created</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2C2C2C] text-sm">
                    {filteredRegistrations.map((reg) => {
                      const expanded = expandedRegId === reg.id;
                      const owner = getOwnerForRegistration(reg);
                      return (
                        <FragmentRow
                          key={reg.id}
                          reg={reg}
                          owner={owner}
                          expanded={expanded}
                          onToggle={() => setExpandedRegId(expanded ? null : reg.id)}
                          onViewProof={() => openProofModal(reg)}
                          onDelete={() =>
                            setConfirmTarget({
                              type: 'registration',
                              id: reg.id,
                              label: `${reg.leadName} · ${reg.eventName}`,
                              sublabel: `${reg.id} (${reg.email})`,
                            })
                          }
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* USER ACCOUNTS TAB */}
        {activeTab === 'users' && (
          <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#2C2C2C]">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#A8A8A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by email, name, UID, or provider..."
                  className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:outline-none"
                />
              </div>
            </div>

            {authNotice && (
              <div className="mx-4 sm:mx-5 mb-4 rounded-xl border border-amber-500/40 bg-amber-950/20 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{authNotice}</span>
              </div>
            )}

            {filteredUsers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#A8A8A8]">
                {loadingData
                  ? 'Loading Firebase Auth users...'
                  : 'No Firebase Auth user accounts found yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2C2C2C] bg-[#0A0A0A]/60 font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                      <th className="py-3.5 px-4">User</th>
                      <th className="py-3.5 px-4">Registrations</th>
                      <th className="py-3.5 px-4">Provider(s)</th>
                      <th className="py-3.5 px-4">UID</th>
                      <th className="py-3.5 px-4">Created</th>
                      <th className="py-3.5 px-4">Last Sign-In</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2C2C2C] text-sm">
                    {filteredUsers.map((u) => {
                      const userRegs = registrationsByUserUid.get(u.uid) ?? [];
                      const expanded = expandedUserUid === u.uid;
                      return (
                        <UserFragmentRow
                          key={u.uid}
                          user={u}
                          userRegs={userRegs}
                          expanded={expanded}
                          onToggle={() => setExpandedUserUid(expanded ? null : u.uid)}
                          onViewProof={openProofModal}
                          onDelete={() =>
                            setConfirmTarget({
                              type: 'user',
                              id: u.uid,
                              label: u.email || u.displayName || u.uid,
                              sublabel: `UID: ${u.uid}`,
                            })
                          }
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* AUDIT LOGS TAB */}
        {activeTab === 'audit' && (
          <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2C2C2C]">
              <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
                Database Change & Audit Log
              </h2>
              <p className="text-xs text-[#A8A8A8] mt-0.5">
                Tracks admin sign-ins, registration gate toggles, and deleted records.
              </p>
            </div>

            {auditLogs.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#A8A8A8]">
                {loadingData ? 'Loading audit logs...' : 'No database changes recorded yet.'}
              </div>
            ) : (
              <ul className="divide-y divide-[#2C2C2C]">
                {auditLogs.map((log) => (
                  <li
                    key={log.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#0A0A0A]/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono-tech text-[11px] px-2 py-0.5 rounded border ${actionBadgeStyle(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                        {log.targetLabel && (
                          <span className="text-sm font-semibold text-[#F5F5F5]">
                            {log.targetLabel}
                          </span>
                        )}
                      </div>
                      {log.details && (
                        <p className="text-xs text-[#A8A8A8]">{log.details}</p>
                      )}
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#A8A8A8] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Payment Proof Viewer Modal */}
      <AnimatePresence>
        {proofTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-proof-modal-title"
            className="fixed inset-0 z-[135] flex items-center justify-center p-4"
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0 }}
              onClick={() => setProofTarget(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-sm"
            />
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-[#2C2C2C] bg-[#161616] shadow-[0_24px_70px_rgba(0,0,0,0.92)] overflow-hidden"
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-[#2C2C2C] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl border border-[#F5B800]/40 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800] shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="payment-proof-modal-title"
                      className="font-display text-base sm:text-lg font-bold text-[#F5F5F5] truncate"
                    >
                      Payment Proof
                    </h3>
                    <p className="text-xs text-[#A8A8A8] truncate">
                      <span className="font-mono-tech text-[#FFD54A]">
                        {proofTarget.registrationId}
                      </span>{' '}
                      · {proofTarget.leadName} · {proofTarget.eventName}
                    </p>
                  </div>
                </div>
                <button
                  ref={proofCloseRef}
                  type="button"
                  aria-label="Close payment proof dialog"
                  onClick={() => setProofTarget(null)}
                  className="p-2 rounded-lg text-[#A8A8A8] hover:text-[#F5F5F5] hover:bg-[#0A0A0A] transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                {proofLoading && (
                  <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#A8A8A8]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#F5B800]" />
                    <span className="font-mono-tech text-xs uppercase tracking-wider">
                      Fetching payment screenshot...
                    </span>
                  </div>
                )}

                {!proofLoading && proofError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-200"
                  >
                    <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-300">Unable to load payment proof</p>
                      <p className="text-xs text-red-200/80 mt-1">{proofError}</p>
                    </div>
                  </div>
                )}

                {!proofLoading && !proofError && proofData && (
                  <>
                    <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-2 flex items-center justify-center overflow-hidden">
                      <img
                        src={proofData.dataUrl}
                        alt={`Payment proof for ${proofTarget.registrationId}`}
                        className="max-h-[55vh] w-auto max-w-full rounded-lg object-contain"
                      />
                    </div>

                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs rounded-xl border border-[#2C2C2C] bg-[#0A0A0A]/80 p-4">
                      <div className="min-w-0">
                        <dt className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                          Filename
                        </dt>
                        <dd
                          className="text-[#F5F5F5] truncate"
                          title={proofData.fileName || 'payment-proof'}
                        >
                          {proofData.fileName || 'payment-proof'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                          Dimensions
                        </dt>
                        <dd className="font-mono-tech text-[#F5F5F5]">
                          {proofData.width && proofData.height
                            ? `${proofData.width} × ${proofData.height} px`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                          Size (Orig → Saved)
                        </dt>
                        <dd className="font-mono-tech text-[#FFD54A]">
                          {formatBytes(proofData.originalSize)} →{' '}
                          {formatBytes(proofData.compressedSize)}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                          Uploaded
                        </dt>
                        <dd className="text-[#F5F5F5]">
                          {formatDateTime(proofData.createdAt)}
                        </dd>
                      </div>
                    </dl>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-[#2C2C2C] bg-[#0A0A0A]/40 flex items-center justify-end gap-2.5 shrink-0">
                {proofData && (
                  <a
                    href={proofData.dataUrl}
                    download={proofData.fileName || `payment-proof-${proofData.registrationId}.webp`}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setProofTarget(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0 }}
              onClick={() => !deleting && setConfirmTarget(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.9)] space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl border border-red-500/40 bg-red-500/10 flex items-center justify-center text-red-400">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <h3
                    id="confirm-delete-title"
                    className="font-display text-lg font-bold text-[#F5F5F5]"
                  >
                    Confirm Deletion
                  </h3>
                </div>
                <button
                  ref={confirmCloseRef}
                  type="button"
                  disabled={deleting}
                  aria-label="Close confirmation dialog"
                  onClick={() => setConfirmTarget(null)}
                  className="p-1.5 rounded-lg text-[#A8A8A8] hover:text-[#F5F5F5] hover:bg-[#0A0A0A] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <p className="text-[#A8A8A8]">
                  {confirmTarget.type === 'registration'
                    ? 'This will permanently delete the following Firestore registration record:'
                    : 'This will permanently delete the user account and sweep ALL associated Firestore data (their participant profile and all event registrations linked to their UID or email):'}
                </p>
                <p className="font-semibold text-[#F5F5F5]">{confirmTarget.label}</p>
                <p className="font-mono-tech text-xs text-[#A8A8A8] break-all">
                  {confirmTarget.sublabel}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmTarget(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-500 disabled:opacity-60 transition-colors"
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Delete Permanently</span>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

interface FragmentRowProps {
  reg: AdminRegistrationRecord;
  owner: AdminAuthUserRecord | null;
  expanded: boolean;
  onToggle: () => void;
  onViewProof: () => void;
  onDelete: () => void;
}

function FragmentRow({
  reg,
  owner,
  expanded,
  onToggle,
  onViewProof,
  onDelete,
}: FragmentRowProps) {
  const memberDetails = reg.memberDetails ?? [];
  const legacyMembers = reg.members ?? [];
  const memberNames =
    memberDetails.length > 0 ? memberDetails.map((m) => m.name) : legacyMembers;
  return (
    <>
      <tr className="hover:bg-[#0A0A0A]/40 transition-colors">
        <td className="py-3.5 px-4 font-mono-tech text-xs text-[#F5B800] whitespace-nowrap">
          {reg.id}
        </td>
        <td className="py-3.5 px-4">
          <p className="font-semibold text-[#F5F5F5]">{reg.eventName}</p>
          <p className="text-xs text-[#A8A8A8]">{reg.category}</p>
        </td>
        <td className="py-3.5 px-4">
          {owner ? (
            <div>
              <p className="text-xs font-semibold text-[#F5F5F5]">
                {owner.displayName || 'Unnamed User'}
              </p>
              <p className="text-[11px] text-[#A8A8A8]">{owner.email || reg.email}</p>
              <p className="font-mono-tech text-[10px] text-[#FFD54A]/80">
                UID: {shortUid(owner.uid)}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs text-[#F5F5F5]">{reg.email}</p>
              <p className="font-mono-tech text-[10px] text-[#A8A8A8]">
                {reg.participantUid ? `UID: ${shortUid(reg.participantUid)}` : 'No linked UID'}
              </p>
            </div>
          )}
        </td>
        <td className="py-3.5 px-4">
          {reg.teamName ? (
            <>
              <p className="text-base font-bold text-[#F5F5F5] leading-snug">
                {reg.teamName}
              </p>
              <p className="text-[11px] text-[#F5B800]/80 mt-0.5">
                Leader: <span>{reg.leadName}</span>
                {reg.gender && (
                  <span className="ml-1.5 font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                    {reg.gender}
                  </span>
                )}
              </p>
            </>
          ) : (
            <p className="text-sm text-[#F5F5F5]">
              <span className="font-semibold">{reg.leadName}</span>
              {reg.gender && (
                <span className="ml-1.5 font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                  {reg.gender}
                </span>
              )}
            </p>
          )}
          {memberNames.length > 0 && (
            <p className="text-[11px] text-[#A8A8A8] mt-0.5">
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]/80 mr-1">
                Members:
              </span>
              {memberNames.join(', ')}
            </p>
          )}
        </td>
        <td className="py-3.5 px-4">
          <p className="text-xs text-[#F5F5F5]">{reg.college}</p>
          <p className="text-xs text-[#A8A8A8]">
            {reg.department} · {reg.yearOfStudy}
          </p>
          <p className="font-mono-tech text-[11px] text-[#A8A8A8] mt-0.5">{reg.phone}</p>
        </td>
        <td className="py-3.5 px-4 whitespace-nowrap">
          {reg.paymentProofId ? (
            <button
              type="button"
              onClick={onViewProof}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#F5B800]/50 bg-[#F5B800]/10 text-xs font-semibold text-[#FFD54A] hover:bg-[#F5B800]/20 transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>View Proof</span>
            </button>
          ) : (
            <span className="text-xs text-[#A8A8A8]/70 italic">No proof</span>
          )}
        </td>
        <td className="py-3.5 px-4 text-xs text-[#A8A8A8] whitespace-nowrap">
          {formatDateTime(reg.createdAt)}
        </td>
        <td className="py-3.5 px-4 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={onToggle}
              className="px-2.5 py-1.5 rounded-lg border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#A8A8A8] hover:text-[#F5B800] hover:border-[#F5B800]/50 transition-colors"
            >
              {expanded ? 'Hide' : 'Details'}
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-[#0A0A0A]/70">
          <td colSpan={8} className="px-5 py-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                  Leader Gender
                </p>
                <p className="text-[#F5F5F5]">{reg.gender || '—'}</p>
              </div>
              <div>
                <p className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                  In-Game ID / Format
                </p>
                <p className="text-[#F5F5F5]">
                  {reg.inGameId || reg.badmintonFormat || '—'}
                </p>
              </div>
              <div>
                <p className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                  Event ID / Proof ID
                </p>
                <p className="font-mono-tech text-[#FFD54A]">{reg.eventId}</p>
                {reg.paymentProofId && (
                  <p className="font-mono-tech text-[11px] text-[#A8A8A8] mt-0.5 break-all">
                    Proof: {reg.paymentProofId}
                  </p>
                )}
              </div>
              <div>
                <p className="font-mono-tech uppercase tracking-wider text-[#A8A8A8] mb-1">
                  Owner Contact / UID
                </p>
                <p className="text-[#F5F5F5]">{reg.email}</p>
                <p className="font-mono-tech text-[11px] text-[#A8A8A8] mt-0.5 break-all">
                  {reg.participantUid || 'Not recorded'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#2C2C2C]/80">
              <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8] mb-2">
                Team Members
              </p>
              {memberDetails.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {memberDetails.map((m, idx) => (
                    <div
                      key={`${reg.id}-md-${idx}`}
                      className="rounded-xl border border-[#2C2C2C] bg-[#161616] px-3.5 py-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#F5F5F5] truncate">
                          {m.name}
                        </span>
                        {m.gender && (
                          <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8] shrink-0">
                            {m.gender}
                          </span>
                        )}
                      </div>
                      {m.phone && (
                        <p className="font-mono-tech text-[11px] text-[#FFD54A]/90">
                          {m.phone}
                        </p>
                      )}
                      {m.department && (
                        <p className="text-[11px] text-[#A8A8A8] truncate">
                          {m.department}
                        </p>
                      )}
                      {m.college && (
                        <p className="text-[11px] text-[#A8A8A8] truncate">
                          {m.college}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : legacyMembers.length > 0 ? (
                <p className="text-xs text-[#F5F5F5]">{legacyMembers.join(', ')}</p>
              ) : (
                <p className="text-xs text-[#A8A8A8] italic">
                  Solo / no additional members
                </p>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

interface UserFragmentRowProps {
  user: AdminAuthUserRecord;
  userRegs: AdminRegistrationRecord[];
  expanded: boolean;
  onToggle: () => void;
  onViewProof: (reg: AdminRegistrationRecord) => void;
  onDelete: () => void;
}

function UserFragmentRow({
  user: u,
  userRegs,
  expanded,
  onToggle,
  onViewProof,
  onDelete,
}: UserFragmentRowProps) {
  return (
    <>
      <tr className="hover:bg-[#0A0A0A]/40 transition-colors">
        <td className="py-3.5 px-4">
          <div className="flex items-center gap-3">
            {u.photoURL ? (
              <img
                src={u.photoURL}
                alt=""
                className="w-8 h-8 rounded-full border border-[#2C2C2C] object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full border border-[#2C2C2C] bg-[#0A0A0A] flex items-center justify-center font-mono-tech text-xs text-[#F5B800]">
                {(u.displayName || u.email || '?')[0].toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-semibold text-[#F5F5F5]">
                {u.displayName || 'Unnamed User'}
              </p>
              <p className="text-xs text-[#A8A8A8]">{u.email || 'No email'}</p>
            </div>
          </div>
        </td>
        <td className="py-3.5 px-4 whitespace-nowrap">
          <button
            type="button"
            onClick={onToggle}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              userRegs.length > 0
                ? 'border-[#F5B800]/40 bg-[#F5B800]/10 text-[#FFD54A] hover:bg-[#F5B800]/20'
                : 'border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8] hover:text-[#F5F5F5]'
            }`}
          >
            <span className="font-mono-tech tabular-nums">{userRegs.length}</span>
            <span>{userRegs.length === 1 ? 'reg' : 'regs'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </td>
        <td className="py-3.5 px-4">
          <div className="flex flex-wrap gap-1.5">
            {u.providerIds.length > 0 ? (
              u.providerIds.map((p) => (
                <span
                  key={p}
                  className="font-mono-tech text-[11px] px-2 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#FFD54A]"
                >
                  {p}
                </span>
              ))
            ) : (
              <span className="text-xs text-[#A8A8A8]">—</span>
            )}
          </div>
        </td>
        <td className="py-3.5 px-4 font-mono-tech text-xs text-[#A8A8A8]" title={u.uid}>
          {shortUid(u.uid)}
        </td>
        <td className="py-3.5 px-4 text-xs text-[#A8A8A8] whitespace-nowrap">
          {formatDateTime(u.createdAt)}
        </td>
        <td className="py-3.5 px-4 text-xs text-[#A8A8A8] whitespace-nowrap">
          {formatDateTime(u.lastSignInAt)}
        </td>
        <td className="py-3.5 px-4 text-right">
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-[#0A0A0A]/70">
          <td colSpan={7} className="px-5 py-4">
            {userRegs.length === 0 ? (
              <p className="text-xs text-[#A8A8A8] italic">
                No event registrations are linked to this account.
              </p>
            ) : (
              <div className="space-y-2.5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Registrations Owned by {u.displayName || u.email || shortUid(u.uid)} (
                  {userRegs.length})
                </p>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {userRegs.map((reg) => {
                    const memberNames =
                      reg.memberDetails && reg.memberDetails.length > 0
                        ? reg.memberDetails.map((m) => m.name)
                        : reg.members ?? [];
                    return (
                      <div
                        key={reg.id}
                        className="rounded-xl border border-[#2C2C2C] bg-[#161616] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#F5F5F5]">
                              {reg.eventName}
                            </span>
                            <span className="font-mono-tech text-[11px] text-[#F5B800]">
                              {reg.id}
                            </span>
                          </div>
                          {reg.teamName && (
                            <p className="text-[11px] text-[#FFD54A]">
                              Team: {reg.teamName}
                            </p>
                          )}
                          <p className="text-[11px] text-[#A8A8A8]">
                            <span className="text-[#F5B800]/90">Lead:</span> {reg.leadName}
                            {reg.gender ? ` (${reg.gender})` : ''}
                            {memberNames.length > 0 && (
                              <>
                                {' · '}
                                <span className="text-[#A8A8A8]">Members:</span>{' '}
                                {memberNames.join(', ')}
                              </>
                            )}
                          </p>
                        </div>
                        <div className="shrink-0">
                          {reg.paymentProofId ? (
                            <button
                              type="button"
                              onClick={() => onViewProof(reg)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#F5B800]/50 bg-[#F5B800]/10 text-xs font-semibold text-[#FFD54A] hover:bg-[#F5B800]/20 transition-colors"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>View Proof</span>
                            </button>
                          ) : (
                            <span className="text-xs text-[#A8A8A8]/70 italic">
                              No proof
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
