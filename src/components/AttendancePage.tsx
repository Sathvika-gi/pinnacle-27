import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ToastMessage } from '../types';
import {
  fetchOrganizerRegistration,
  getRegistrationMembers,
  getStoredOrganizerToken,
  organizerLogin,
  setStoredOrganizerToken,
  toggleRegistrationVerification,
  updateParticipantAttendance,
  verifyOrganizerSession,
  type OrganizerRegistrationRecord,
} from '../services/organizer';
import { QrScannerModal } from './QrScannerModal';

interface AttendancePageProps {
  registrationId: string | null;
  onScanNavigate: (nextRegistrationId: string) => void;
  onOpenAdminHub: (eventId?: string) => void;
  onToast: (type: ToastMessage['type'], title: string, description?: string) => void;
}

type PendingAttendanceAction =
  | { type: 'single'; memberIndex: number; memberName: string; nextPresent: boolean }
  | { type: 'all' };

export function AttendancePage({
  registrationId,
  onScanNavigate,
  onOpenAdminHub,
  onToast,
}: AttendancePageProps) {
  const prefersReduced = useReducedMotion();

  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  // Registration state
  const [registration, setRegistration] = useState<OrganizerRegistrationRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Unvalidated warning gate state
  const [ignoredUnverifiedAlert, setIgnoredUnverifiedAlert] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAttendanceAction | null>(null);

  // Scanner modal
  const [scannerOpen, setScannerOpen] = useState(false);

  const handleUnauthorized = useCallback(() => {
    setStoredOrganizerToken(null);
    setAuthenticated(false);
    setRegistration(null);
  }, []);

  useEffect(() => {
    let active = true;
    const token = getStoredOrganizerToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }
    verifyOrganizerSession()
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch(() => {
        if (active) {
          setStoredOrganizerToken(null);
          setAuthenticated(false);
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadRegistration = useCallback(
    async (id: string) => {
      setLoading(true);
      setErrorMsg(null);
      setIgnoredUnverifiedAlert(false);
      setPendingAction(null);
      try {
        const record = await fetchOrganizerRegistration(id);
        setRegistration(record);
      } catch (err) {
        const e = err as Error & { status?: number };
        if (e.status === 401) {
          handleUnauthorized();
          return;
        }
        setRegistration(null);
        setErrorMsg(e.message || 'Could not load this registration.');
      } finally {
        setLoading(false);
      }
    },
    [handleUnauthorized]
  );

  useEffect(() => {
    if (!authenticated) return;
    if (!registrationId) {
      setRegistration(null);
      setErrorMsg('No registration ID was provided in the link.');
      return;
    }
    void loadRegistration(registrationId);
  }, [authenticated, registrationId, loadRegistration]);

  const members = useMemo(
    () => (registration ? getRegistrationMembers(registration) : []),
    [registration]
  );

  const presentCount = useMemo(() => {
    if (!registration) return 0;
    return members.filter((m) => Boolean(registration.attendance?.[String(m.memberIndex)])).length;
  }, [registration, members]);

  const allPresent = members.length > 0 && presentCount === members.length;

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loginLoading) return;
    setLoginError(null);
    setLoginLoading(true);
    try {
      await organizerLogin(password);
      setPassword('');
      setAuthenticated(true);
      onToast('success', 'Admin Portal Unlocked', 'Ready to mark attendance.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify password.';
      setLoginError(msg);
      setShake(true);
      window.setTimeout(() => setShake(false), 450);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleValidate = async (): Promise<boolean> => {
    if (!registration || verifying) return false;
    setVerifying(true);
    try {
      const updated = await toggleRegistrationVerification(registration.id, true);
      setRegistration((prev) =>
        prev
          ? { ...prev, verified: updated.verified, verifiedAt: updated.verifiedAt }
          : prev
      );
      setIgnoredUnverifiedAlert(false);
      setPendingAction(null);
      onToast('success', 'Registration Validated', `${registration.leadName} (${registration.id})`);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not validate registration.';
      onToast('error', 'Validation Failed', msg);
      return false;
    } finally {
      setVerifying(false);
    }
  };

  const commitSingleAttendance = async (
    memberIndex: number,
    memberName: string,
    nextPresent: boolean
  ) => {
    if (!registration) return;
    const key = `${registration.id}:${memberIndex}`;
    setSavingKey(key);
    try {
      const updated = await updateParticipantAttendance(
        registration.id,
        memberIndex,
        nextPresent,
        memberName
      );
      setRegistration((prev) =>
        prev ? { ...prev, attendance: updated.attendance } : prev
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update attendance.';
      onToast('error', 'Attendance Update Failed', msg);
    } finally {
      setSavingKey(null);
    }
  };

  const commitMarkAllPresent = async () => {
    if (!registration || markingAll) return;
    const missing = members.filter((m) => !registration.attendance?.[String(m.memberIndex)]);
    if (missing.length === 0) return;

    setMarkingAll(true);
    try {
      let latestAttendance = { ...registration.attendance };
      for (const m of missing) {
        const updated = await updateParticipantAttendance(
          registration.id,
          m.memberIndex,
          true,
          m.name
        );
        latestAttendance = updated.attendance;
      }
      setRegistration((prev) =>
        prev ? { ...prev, attendance: latestAttendance } : prev
      );
      onToast('success', 'All Marked Present', `${members.length} / ${members.length} participants checked in.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not mark all participants present.';
      onToast('error', 'Update Failed', msg);
    } finally {
      setMarkingAll(false);
    }
  };

  const requestToggleMember = (
    memberIndex: number,
    memberName: string,
    nextPresent: boolean
  ) => {
    if (!registration) return;
    if (nextPresent && !registration.verified && !ignoredUnverifiedAlert) {
      setPendingAction({ type: 'single', memberIndex, memberName, nextPresent });
      return;
    }
    void commitSingleAttendance(memberIndex, memberName, nextPresent);
  };

  const requestMarkAllPresent = () => {
    if (!registration) return;
    if (!registration.verified && !ignoredUnverifiedAlert) {
      setPendingAction({ type: 'all' });
      return;
    }
    void commitMarkAllPresent();
  };

  const handleValidateAndProceed = async () => {
    const action = pendingAction;
    const ok = await handleValidate();
    if (!ok || !action) return;
    if (action.type === 'single') {
      await commitSingleAttendance(action.memberIndex, action.memberName, action.nextPresent);
    } else {
      await commitMarkAllPresent();
    }
  };

  const handleIgnoreAndProceed = async () => {
    const action = pendingAction;
    setIgnoredUnverifiedAlert(true);
    setPendingAction(null);
    if (!action) return;
    if (action.type === 'single') {
      await commitSingleAttendance(action.memberIndex, action.memberName, action.nextPresent);
    } else {
      await commitMarkAllPresent();
    }
  };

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
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5B800]">
                Attendance Check-In
              </p>
              <h1 className="font-display text-2xl font-extrabold text-[#F5F5F5]">
                Organizer Sign In
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#A8A8A8] leading-relaxed mb-6">
            Enter the organizer password to open{' '}
            {registrationId ? (
              <span className="font-mono-tech text-xs text-[#FFD54A]">{registrationId}</span>
            ) : (
              'the attendance card'
            )}{' '}
            and mark attendance.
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
                htmlFor="attendance-organizer-password"
                className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
              >
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A8A8A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="attendance-organizer-password"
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
                <span>Unlock Check-In</span>
              )}
            </button>
          </form>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="min-h-screen pt-24 pb-16 px-4 sm:px-6 bg-[#0A0A0A]">
      <div className="max-w-xl mx-auto space-y-5">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenAdminHub(registration?.eventId)}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{registration ? 'Event Dashboard' : 'Admin Hub'}</span>
          </button>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>Scan Next QR</span>
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-12 flex flex-col items-center justify-center gap-3 text-[#A8A8A8]">
            <Loader2 className="w-6 h-6 animate-spin text-[#F5B800]" />
            <p className="font-mono-tech text-xs uppercase tracking-widest">
              Loading team pass...
            </p>
          </div>
        ) : errorMsg || !registration ? (
          <div className="rounded-2xl border border-red-500/40 bg-[#161616] p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-950/40 border border-red-500/40 flex items-center justify-center text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-[#F5F5F5]">
                Registration Not Found
              </h1>
              <p className="text-sm text-[#A8A8A8]">
                {errorMsg || 'We could not find a registration matching that QR code.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
            >
              <ScanLine className="w-4 h-4" />
              <span>Scan Another QR</span>
            </button>
          </div>
        ) : (
          /* Single Team Attendance Card */
          <motion.article
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-[#2C2C2C] bg-[#161616] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
          >
            {/* Card Header */}
            <div className="p-5 sm:p-6 border-b border-[#2C2C2C] bg-[#0A0A0A]/55 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <span className="inline-block font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em] px-2.5 py-0.5 rounded-full bg-[#F5B800]/15 border border-[#F5B800]/40 text-[#FFD54A]">
                    {registration.category}
                  </span>
                  <h1 className="font-display text-2xl font-extrabold text-[#F5F5F5] leading-tight pt-1">
                    {registration.eventName}
                  </h1>
                  <p className="font-mono-tech text-xs text-[#F5B800]">
                    {registration.id}
                  </p>
                </div>

                {registration.verified ? (
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Validated</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border border-amber-500/50 bg-amber-500/15 text-amber-300 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Not Validated</span>
                  </span>
                )}
              </div>

              <div className="text-xs text-[#A8A8A8] space-y-0.5">
                {registration.teamName && (
                  <p className="text-sm font-bold text-[#F5F5F5]">
                    Team: {registration.teamName}
                  </p>
                )}
                <p>
                  {registration.college} · {registration.department} · {registration.yearOfStudy}
                </p>
              </div>
            </div>

            {/* Unvalidated Banner + Validate Button (ONLY shown if not validated) */}
            {!registration.verified && (
              <div className="p-4 sm:px-6 bg-amber-500/10 border-b border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-amber-300">Not validated yet.</strong> Please
                    validate this registration before marking attendance.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void handleValidate()}
                  className="min-h-[38px] shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-amber-300 disabled:opacity-60 transition-colors"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Validating...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Validate</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Inline Alert Prompt when trying to mark attendance on an unvalidated registration */}
            {pendingAction && !registration.verified && (
              <div
                role="alertdialog"
                aria-label="Validation required before attendance"
                className="mx-5 sm:mx-6 mt-5 rounded-xl border border-amber-500/60 bg-amber-950/35 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5 text-xs text-amber-100">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    This registration has not been validated yet. Validate it before marking
                    attendance, or ignore this alert to mark attendance anyway.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => void handleValidateAndProceed()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] disabled:opacity-60 transition-colors"
                  >
                    {verifying ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>Validate &amp; Mark</span>
                  </button>
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => void handleIgnoreAndProceed()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-400/40 bg-[#0A0A0A] text-xs font-semibold text-amber-200 hover:border-amber-300 transition-colors"
                  >
                    <span>Ignore &amp; Mark Anyway</span>
                  </button>
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => setPendingAction(null)}
                    className="min-h-[38px] px-3 py-2 rounded-lg text-xs font-semibold text-[#A8A8A8] hover:text-[#F5F5F5] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Progress & Mark All Present */}
            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                    Attendance Progress
                  </p>
                  <p className="font-display text-xl font-extrabold text-[#F5F5F5] tabular-nums">
                    <span className={allPresent ? 'text-emerald-400' : 'text-[#F5B800]'}>
                      {presentCount}
                    </span>
                    <span className="text-sm font-semibold text-[#A8A8A8]">
                      {' '}
                      / {members.length} Present
                    </span>
                  </p>
                </div>

                {!allPresent && (
                  <button
                    type="button"
                    disabled={markingAll || Boolean(savingKey)}
                    onClick={requestMarkAllPresent}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-60 transition-colors"
                  >
                    {markingAll ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Marking All...</span>
                      </>
                    ) : (
                      <>
                        <CheckCheck className="w-4 h-4" />
                        <span>Mark All Present</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full rounded-full bg-[#0A0A0A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    allPresent ? 'bg-emerald-500' : 'bg-[#F5B800]'
                  }`}
                  style={{
                    width: `${
                      members.length > 0 ? Math.round((presentCount / members.length) * 100) : 0
                    }%`,
                  }}
                />
              </div>

              {/* Team Member Rows */}
              <div className="space-y-2.5">
                {members.map((member) => {
                  const present = Boolean(registration.attendance?.[String(member.memberIndex)]);
                  const saving = savingKey === `${registration.id}:${member.memberIndex}`;
                  return (
                    <div
                      key={`${registration.id}-m-${member.memberIndex}`}
                      className={`rounded-xl border p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                        present
                          ? 'border-emerald-500/45 bg-emerald-950/18'
                          : 'border-[#2C2C2C] bg-[#0A0A0A]/75'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg border border-[#F5B800]/30 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800] shrink-0 mt-0.5">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold text-[#F5F5F5] truncate">
                              {member.name}
                            </p>
                            {member.isLead && (
                              <span className="font-mono-tech text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-[#F5B800]/40 bg-[#F5B800]/10 text-[#FFD54A]">
                                Lead
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#A8A8A8] truncate">
                            {[member.gender, member.phone].filter(Boolean).join(' · ') ||
                              `Member ${member.memberIndex + 1}`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={saving || markingAll}
                        aria-pressed={present}
                        aria-label={`Mark ${member.name} ${present ? 'absent' : 'present'}`}
                        onClick={() =>
                          requestToggleMember(member.memberIndex, member.name, !present)
                        }
                        className={`min-h-[42px] min-w-[100px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all disabled:opacity-60 shrink-0 ${
                          present
                            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                            : 'border-[#2C2C2C] bg-[#161616] text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#FFD54A]'
                        }`}
                      >
                        {saving ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : present ? (
                          <>
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>Present</span>
                          </>
                        ) : (
                          <span>Mark</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.article>
        )}
      </div>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(nextId) => {
          setScannerOpen(false);
          onScanNavigate(nextId);
        }}
      />
    </section>
  );
}
