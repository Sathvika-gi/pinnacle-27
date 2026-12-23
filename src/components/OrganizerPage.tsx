import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  EyeOff,
  Filter,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Maximize2,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { ALL_EVENTS } from '../data/events';
import { SYMPOSIUM_CONFIG } from '../config/symposium';
import { ToastMessage } from '../types';
import {
  fetchOrganizerEventRegistrations,
  fetchOrganizerEventStats,
  fetchOrganizerPaymentProof,
  getRegistrationMembers,
  getStoredOrganizerToken,
  organizerLogin,
  setStoredOrganizerToken,
  toggleRegistrationVerification,
  updateParticipantAttendance,
  verifyOrganizerSession,
  type OrganizerEventStat,
  type OrganizerRegistrationRecord,
  type PaymentProofRecord,
} from '../services/organizer';
import { QrScannerModal } from './QrScannerModal';

type EventViewMode = 'teams' | 'participants';

interface OrganizerEventCardMeta {
  id: string;
  name: string;
  categoryLabel: string;
  teamSizeLabel: string;
  feeLabel: string;
  minMembers: number;
}

interface FlattenedParticipant {
  key: string;
  registrationId: string;
  memberIndex: number;
  name: string;
  isLead: boolean;
  gender?: string;
  teamName?: string;
  college: string;
  department: string;
  yearOfStudy: string;
  email: string;
  phone: string;
  createdAt: string | null;
  verified: boolean;
  present: boolean;
  paymentProofId?: string;
}

interface ProofModalTarget {
  proofId: string;
  registrationId: string;
  leadName: string;
}

const ORGANIZER_EVENTS: OrganizerEventCardMeta[] = [
  {
    id: 'dev-arena-27',
    name: SYMPOSIUM_CONFIG.hackathon.name,
    categoryLabel: 'Hackathon',
    teamSizeLabel: SYMPOSIUM_CONFIG.hackathon.teamSizeLabel,
    feeLabel: SYMPOSIUM_CONFIG.hackathon.feeLabel,
    minMembers: 1,
  },
  ...ALL_EVENTS.map((e) => ({
    id: e.id,
    name: e.name,
    categoryLabel: e.categoryLabel,
    teamSizeLabel: e.teamSizeLabel,
    feeLabel: e.feeLabel,
    minMembers: e.minMembers,
  })),
];

interface OrganizerPageProps {
  initialEventId?: string | null;
  onExit: () => void;
  onSelectEventHash: (eventId: string | null) => void;
  onOpenAttendance: (registrationId: string) => void;
  onToast: (type: ToastMessage['type'], title: string, description?: string) => void;
}

function formatDateParts(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: '—', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: iso, time: '' };
  return {
    date: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    time: d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

function formatDateTimeCombined(iso: string | null): string {
  const { date, time } = formatDateParts(iso);
  return time ? `${date} · ${time}` : date;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

const proofRecordCache = new Map<string, PaymentProofRecord>();
const proofInflightCache = new Map<string, Promise<PaymentProofRecord>>();

function clearProofCache(): void {
  proofRecordCache.clear();
  proofInflightCache.clear();
}

function getCachedOrganizerPaymentProof(
  proofId: string,
  forceRefresh = false
): Promise<PaymentProofRecord> {
  if (!forceRefresh) {
    const cached = proofRecordCache.get(proofId);
    if (cached) return Promise.resolve(cached);
    const inflight = proofInflightCache.get(proofId);
    if (inflight) return inflight;
  }

  const req = fetchOrganizerPaymentProof(proofId)
    .then((record) => {
      proofRecordCache.set(proofId, record);
      proofInflightCache.delete(proofId);
      return record;
    })
    .catch((err) => {
      proofInflightCache.delete(proofId);
      throw err;
    });

  proofInflightCache.set(proofId, req);
  return req;
}

interface ProofThumbnailPreviewProps {
  proofId: string;
  alt: string;
  size?: 'sm' | 'md';
  onExpand: () => void;
  onUnauthorized: () => void;
}

function ProofThumbnailPreview({
  proofId,
  alt,
  size = 'sm',
  onExpand,
  onUnauthorized,
}: ProofThumbnailPreviewProps) {
  const containerRef = useRef<HTMLButtonElement>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(
    () => proofRecordCache.get(proofId)?.dataUrl ?? null
  );
  const [loading, setLoading] = useState<boolean>(
    () => !proofRecordCache.has(proofId)
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const cached = proofRecordCache.get(proofId);
    if (cached) {
      setDataUrl(cached.dataUrl);
      setLoading(false);
      setFailed(false);
      return;
    }

    let cancelled = false;
    let started = false;
    let observer: IntersectionObserver | null = null;
    let timerId: number | null = null;

    setLoading(true);
    setFailed(false);
    setDataUrl(null);

    const startFetch = () => {
      if (cancelled || started) return;
      started = true;
      observer?.disconnect();
      observer = null;

      getCachedOrganizerPaymentProof(proofId)
        .then((record) => {
          if (!cancelled) {
            setDataUrl(record.dataUrl);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (cancelled) return;
          const e = err as Error & { status?: number };
          if (e.status === 401) {
            onUnauthorized();
            return;
          }
          setFailed(true);
          setLoading(false);
        });
    };

    const el = containerRef.current;
    if (typeof IntersectionObserver !== 'undefined' && el) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            startFetch();
          }
        },
        { rootMargin: '160px' }
      );
      observer.observe(el);
    } else {
      timerId = window.setTimeout(startFetch, 0);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [proofId, onUnauthorized]);

  const sizeClass = size === 'md' ? 'w-14 h-14' : 'w-10 h-10';

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={onExpand}
      aria-label={`Expand payment proof for ${alt}`}
      title="Click to expand proof"
      className={`group relative ${sizeClass} rounded-lg overflow-hidden border border-[#2C2C2C] bg-[#0A0A0A] hover:border-[#F5B800] focus:outline-none focus:ring-2 focus:ring-[#F5B800]/60 transition-colors shrink-0 flex items-center justify-center`}
    >
      {loading ? (
        <span
          aria-label="Loading proof preview"
          className="w-full h-full flex items-center justify-center bg-[#161616]/80 animate-pulse"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B800]/70" />
        </span>
      ) : dataUrl && !failed ? (
        <>
          <img
            src={dataUrl}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-colors flex items-center justify-center"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#FFD54A] opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
          </span>
        </>
      ) : (
        <ImageIcon className="w-4 h-4 text-[#A8A8A8] group-hover:text-[#F5B800] transition-colors" />
      )}
    </button>
  );
}

export function OrganizerPage({
  initialEventId,
  onExit,
  onSelectEventHash,
  onOpenAttendance,
  onToast,
}: OrganizerPageProps) {
  const prefersReduced = useReducedMotion();

  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  // Portal state
  const [stats, setStats] = useState<OrganizerEventStat[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(initialEventId ?? null);

  // Per-event dashboard state
  const [viewMode, setViewMode] = useState<EventViewMode>('teams');
  const [registrations, setRegistrations] = useState<OrganizerRegistrationRecord[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [regsError, setRegsError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [savingAttendanceKey, setSavingAttendanceKey] = useState<string | null>(null);
  const [proofTarget, setProofTarget] = useState<ProofModalTarget | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [validationFilter, setValidationFilter] = useState<'all' | 'valid' | 'pending'>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | 'present' | 'absent'>('all');

  useEffect(() => {
    setSelectedEventId(initialEventId ?? null);
  }, [initialEventId]);

  const handleUnauthorized = useCallback(() => {
    clearProofCache();
    setStoredOrganizerToken(null);
    setAuthenticated(false);
    setStats([]);
    setRegistrations([]);
    setProofTarget(null);
  }, []);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const list = await fetchOrganizerEventStats();
      setStats(list);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        handleUnauthorized();
        return;
      }
      onToast('error', 'Failed to load counts', e.message);
    } finally {
      setLoadingStats(false);
    }
  }, [handleUnauthorized, onToast]);

  const loadEventRegistrations = useCallback(
    async (eventId: string) => {
      setLoadingRegs(true);
      setRegsError(null);
      setExpandedId(null);
      try {
        const list = await fetchOrganizerEventRegistrations(eventId);
        setRegistrations(list);
      } catch (err) {
        const e = err as Error & { status?: number };
        if (e.status === 401) {
          handleUnauthorized();
          return;
        }
        setRegsError(e.message || 'Unable to load registrations for this event.');
      } finally {
        setLoadingRegs(false);
      }
    },
    [handleUnauthorized]
  );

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

  useEffect(() => {
    if (!authenticated) return;
    if (selectedEventId) {
      void loadEventRegistrations(selectedEventId);
    } else {
      void loadStats();
    }
  }, [authenticated, selectedEventId, loadStats, loadEventRegistrations]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loginLoading) return;
    setLoginError(null);
    setLoginLoading(true);
    try {
      await organizerLogin(password);
      setPassword('');
      setAuthenticated(true);
      onToast('success', 'Admin Portal Unlocked', 'Select an event card to manage participants.');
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
    onSelectEventHash(null);
    onToast('info', 'Signed Out', 'Admin session ended.');
  };

  const handleSelectEvent = (eventId: string) => {
    setViewMode('teams');
    setSearchQuery('');
    setInstitutionFilter('all');
    setValidationFilter('all');
    setAttendanceFilter('all');
    setSelectedEventId(eventId);
    onSelectEventHash(eventId);
  };

  const handleBackToCards = () => {
    setSelectedEventId(null);
    setRegistrations([]);
    setProofTarget(null);
    onSelectEventHash(null);
  };

  const handleToggleVerify = async (reg: OrganizerRegistrationRecord) => {
    if (verifyingId) return;
    const targetVerified = !reg.verified;
    setVerifyingId(reg.id);
    try {
      const minSweep = targetVerified
        ? new Promise((resolve) => window.setTimeout(resolve, 650))
        : Promise.resolve();

      const [updated] = await Promise.all([
        toggleRegistrationVerification(reg.id, targetVerified),
        minSweep,
      ]);

      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === updated.id
            ? { ...r, verified: updated.verified, verifiedAt: updated.verifiedAt }
            : r
        )
      );
      onToast(
        'success',
        updated.verified ? 'Participant Verified' : 'Marked Pending',
        `${reg.leadName} (${reg.id})`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update verification status.';
      onToast('error', 'Update Failed', msg);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleToggleAttendance = async (
    registrationId: string,
    memberIndex: number,
    memberName: string,
    nextPresent: boolean
  ) => {
    const key = `${registrationId}:${memberIndex}`;
    if (savingAttendanceKey === key) return;
    setSavingAttendanceKey(key);
    try {
      const updated = await updateParticipantAttendance(
        registrationId,
        memberIndex,
        nextPresent,
        memberName
      );
      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === updated.id ? { ...r, attendance: updated.attendance } : r
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update attendance.';
      onToast('error', 'Attendance Update Failed', msg);
    } finally {
      setSavingAttendanceKey(null);
    }
  };

  const selectedEvent = useMemo(
    () => ORGANIZER_EVENTS.find((e) => e.id === selectedEventId) ?? null,
    [selectedEventId]
  );

  const statByEvent = useMemo(() => {
    const m = new Map<string, OrganizerEventStat>();
    for (const s of stats) m.set(s.eventId, s);
    return m;
  }, [stats]);

  const participantsList = useMemo<FlattenedParticipant[]>(() => {
    const list: FlattenedParticipant[] = [];
    for (const reg of registrations) {
      const members = getRegistrationMembers(reg);
      for (const m of members) {
        list.push({
          key: `${reg.id}:${m.memberIndex}`,
          registrationId: reg.id,
          memberIndex: m.memberIndex,
          name: m.name,
          isLead: m.isLead,
          gender: m.gender,
          teamName: reg.teamName,
          college: m.college || reg.college,
          department: m.department || reg.department,
          yearOfStudy: m.isLead ? reg.yearOfStudy : '—',
          email: reg.email,
          phone: m.phone || reg.phone,
          createdAt: reg.createdAt,
          verified: reg.verified,
          present: Boolean(reg.attendance?.[String(m.memberIndex)]),
          paymentProofId: reg.paymentProofId,
        });
      }
    }
    return list;
  }, [registrations]);

  const verifiedCount = useMemo(
    () => registrations.filter((r) => r.verified).length,
    [registrations]
  );

  const presentCount = useMemo(
    () => participantsList.filter((p) => p.present).length,
    [participantsList]
  );

  const institutionOptions = useMemo(() => {
    const unique = new Set<string>();
    for (const r of registrations) {
      const college = r.college.trim();
      if (college) unique.add(college);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [registrations]);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (institutionFilter !== 'all' && reg.college.trim() !== institutionFilter) return false;
      if (validationFilter === 'valid' && !reg.verified) return false;
      if (validationFilter === 'pending' && reg.verified) return false;
      if (q) {
        const matchesTeam = (reg.teamName ?? '').toLowerCase().includes(q);
        const matchesLead = reg.leadName.toLowerCase().includes(q);
        const matchesId = reg.id.toLowerCase().includes(q);
        if (!matchesTeam && !matchesLead && !matchesId) return false;
      }
      return true;
    });
  }, [registrations, institutionFilter, validationFilter, searchQuery]);

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participantsList.filter((p) => {
      if (institutionFilter !== 'all' && p.college.trim() !== institutionFilter) return false;
      if (validationFilter === 'valid' && !p.verified) return false;
      if (validationFilter === 'pending' && p.verified) return false;
      if (attendanceFilter === 'present' && !p.present) return false;
      if (attendanceFilter === 'absent' && p.present) return false;
      if (q) {
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesTeam = (p.teamName ?? '').toLowerCase().includes(q);
        const matchesId = p.registrationId.toLowerCase().includes(q);
        if (!matchesName && !matchesTeam && !matchesId) return false;
      }
      return true;
    });
  }, [participantsList, institutionFilter, validationFilter, attendanceFilter, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    institutionFilter !== 'all' ||
    validationFilter !== 'all' ||
    (viewMode === 'participants' && attendanceFilter !== 'all');

  const resetFilters = () => {
    setSearchQuery('');
    setInstitutionFilter('all');
    setValidationFilter('all');
    setAttendanceFilter('all');
  };

  const handleExportCsv = () => {
    if (!selectedEvent) return;
    if (viewMode === 'participants') {
      if (filteredParticipants.length === 0) return;
      const headers = [
        'Participant Name',
        'Role',
        'Gender',
        'Team Name',
        'Reference ID',
        'College',
        'Department',
        'Year',
        'Email',
        'Phone',
        'Validation',
        'Attendance',
        'Registered At',
      ];
      const rows = filteredParticipants.map((p) =>
        [
          p.name,
          p.isLead ? 'Lead' : `Member ${p.memberIndex + 1}`,
          p.gender ?? '',
          p.teamName ?? '',
          p.registrationId,
          p.college,
          p.department,
          p.yearOfStudy,
          p.email,
          p.phone,
          p.verified ? 'Valid' : 'Pending',
          p.present ? 'Present' : 'Absent',
          formatDateTimeCombined(p.createdAt),
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedEvent.id}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (filteredRegistrations.length === 0) return;
    const headers = [
      'Reference ID',
      'Validation',
      'Lead Name',
      'Leader Gender',
      'Team Name',
      'Team Members',
      'Attendance',
      'College',
      'Department',
      'Year',
      'Email',
      'Phone',
      'Registered At',
    ];
    const rows = filteredRegistrations.map((r) => {
      const members = getRegistrationMembers(r);
      const marked = members.filter((m) => r.attendance?.[String(m.memberIndex)]).length;
      const membersSummary =
        r.memberDetails && r.memberDetails.length > 0
          ? r.memberDetails
              .map(
                (m) =>
                  `${m.name} (${[m.gender, m.phone, m.department, m.college]
                    .filter(Boolean)
                    .join(', ')})`
              )
              .join('; ')
          : (r.members ?? []).join('; ');
      return [
        r.id,
        r.verified ? 'Valid' : 'Pending',
        r.leadName,
        r.gender ?? '',
        r.teamName ?? '',
        membersSummary,
        `${marked}/${members.length} present`,
        r.college,
        r.department,
        r.yearOfStudy,
        r.email,
        r.phone,
        formatDateTimeCombined(r.createdAt),
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedEvent.id}-teams.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
                Event Operations
              </p>
              <h1 className="font-display text-2xl font-extrabold text-[#F5F5F5]">
                Admin Portal
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#A8A8A8] leading-relaxed mb-6">
            Sign in with the organizer password configured in{' '}
            <code className="font-mono-tech text-xs text-[#FFD54A] bg-[#0A0A0A] px-1.5 py-0.5 rounded border border-[#2C2C2C]">
              ORGANIZER_PASSWORD
            </code>{' '}
            to verify participants and mark attendance for each event.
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
                htmlFor="organizer-password"
                className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
              >
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A8A8A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="organizer-password"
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
                <span>Enter Portal</span>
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

  return (
    <section className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-10 bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2C2C2C] pb-5">
          <div className="flex items-start sm:items-center gap-3.5">
            {selectedEvent ? (
              <button
                type="button"
                onClick={handleBackToCards}
                aria-label="Back to all event cards"
                className="w-11 h-11 rounded-xl border border-[#2C2C2C] bg-[#161616] flex items-center justify-center text-[#A8A8A8] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-11 h-11 rounded-xl border border-[#F5B800]/40 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800] shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
            )}
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5B800]">
                {selectedEvent
                  ? `${selectedEvent.categoryLabel} · Event Dashboard`
                  : 'Admin Portal'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F5F5]">
                {selectedEvent ? selectedEvent.name : 'Event Registration Hubs'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>Scan QR</span>
            </button>
            <button
              type="button"
              onClick={() =>
                selectedEventId ? void loadEventRegistrations(selectedEventId) : void loadStats()
              }
              disabled={loadingStats || loadingRegs}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingStats || loadingRegs ? 'animate-spin' : ''}`}
              />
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

        {/* EVENT CARDS GRID */}
        {!selectedEvent ? (
          <div className="space-y-4">
            <p className="text-sm text-[#A8A8A8]">
              Select an event card below to open its dedicated dashboard for verifying
              participants and marking attendance.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ORGANIZER_EVENTS.map((ev) => {
                const s = statByEvent.get(ev.id) ?? { eventId: ev.id, total: 0, verified: 0 };
                const pct = s.total > 0 ? Math.round((s.verified / s.total) * 100) : 0;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectEvent(ev.id)}
                    className="group text-left rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5 hover:border-[#F5B800] transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] px-2 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#FFD54A]">
                          {ev.categoryLabel}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#A8A8A8] group-hover:text-[#F5B800] group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors">
                        {ev.name}
                      </h2>
                      <p className="text-xs text-[#A8A8A8]">
                        {ev.teamSizeLabel} · {ev.feeLabel}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#2C2C2C]">
                      <div className="flex items-center justify-between text-xs font-mono-tech tabular-nums">
                        <span className="text-[#F5F5F5] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#F5B800]" />
                          {s.total} {s.total === 1 ? 'entry' : 'entries'}
                        </span>
                        <span className="text-emerald-400">
                          {s.verified} verified ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#0A0A0A] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#F5B800] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* DEDICATED PER-EVENT DASHBOARD */
          <div className="space-y-6">
            {/* Event Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Team Registrations
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-[#F5F5F5] tabular-nums">
                  {registrations.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Total Participants
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-[#FFD54A] tabular-nums">
                  {participantsList.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Verified Teams
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-emerald-400 tabular-nums">
                  {verifiedCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                  Attendance Present
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-emerald-400 tabular-nums">
                  {presentCount}
                  <span className="text-sm font-semibold text-[#A8A8A8]">
                    {' '}
                    / {participantsList.length}
                  </span>
                </p>
              </div>
            </div>

            {/* Action Toolbar + View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2C2C2C] bg-[#161616] p-4">
              <div className="inline-flex items-center p-1 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A]">
                <button
                  type="button"
                  onClick={() => setViewMode('teams')}
                  className={`min-h-[36px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === 'teams'
                      ? 'bg-[#F5B800] text-[#0A0A0A]'
                      : 'text-[#A8A8A8] hover:text-[#F5F5F5]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Teams ({filteredRegistrations.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('participants')}
                  className={`min-h-[36px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === 'participants'
                      ? 'bg-[#F5B800] text-[#0A0A0A]'
                      : 'text-[#A8A8A8] hover:text-[#F5F5F5]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Participants ({filteredParticipants.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 flex-1 sm:flex-initial justify-end">
                <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                  <Search
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-[#A8A8A8]/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      viewMode === 'teams'
                        ? 'Search by team name or ID...'
                        : 'Search by participant name or ID...'
                    }
                    aria-label={
                      viewMode === 'teams'
                        ? 'Search teams by team name or ID'
                        : 'Search participants by name or ID'
                    }
                    autoComplete="off"
                    className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs text-[#F5F5F5] placeholder:text-[#A8A8A8]/60 focus:outline-none focus:border-[#F5B800] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="p-1 rounded-md text-[#A8A8A8] hover:text-[#F5F5F5] absolute right-2 top-1/2 -translate-y-1/2 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#F5B800]/40 bg-[#F5B800]/10 text-xs font-semibold text-[#FFD54A] hover:bg-[#F5B800]/20 transition-colors"
                  >
                    Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={
                    viewMode === 'teams'
                      ? filteredRegistrations.length === 0
                      : filteredParticipants.length === 0
                  }
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-40 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export {viewMode === 'teams' ? 'Teams' : 'Participants'} CSV</span>
                </button>
              </div>
            </div>

            {regsError && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/25 px-4 py-3 text-sm text-red-200 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{regsError}</span>
              </div>
            )}

            {/* Table Container */}
            <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] overflow-hidden">
              {!loadingRegs && registrations.length > 0 && (
                <div className="px-4 py-2.5 border-b border-[#2C2C2C] bg-[#0A0A0A]/40 flex items-center justify-between gap-3">
                  <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8] tabular-nums">
                    {(() => {
                      const shown =
                        viewMode === 'teams'
                          ? filteredRegistrations.length
                          : filteredParticipants.length;
                      const total =
                        viewMode === 'teams'
                          ? registrations.length
                          : participantsList.length;
                      const noun =
                        viewMode === 'teams'
                          ? shown === 1
                            ? 'team'
                            : 'teams'
                          : shown === 1
                            ? 'participant'
                            : 'participants';
                      return shown !== total ? (
                        <>
                          <span className="text-[#F5B800] font-semibold">{shown}</span> of{' '}
                          <span className="text-[#F5F5F5]">{total}</span> {noun}
                        </>
                      ) : (
                        <>
                          <span className="text-[#F5B800] font-semibold">{shown}</span>{' '}
                          {noun}
                        </>
                      );
                    })()}
                  </p>
                </div>
              )}
              {loadingRegs ? (
                <div className="p-10 flex items-center justify-center gap-3 text-sm text-[#A8A8A8]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#F5B800]" />
                  <span>Loading {selectedEvent.name} participants...</span>
                </div>
              ) : registrations.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#A8A8A8]">
                  No registrations received yet for {selectedEvent.name}.
                </div>
              ) : viewMode === 'teams' ? (
                <div className="overflow-x-auto min-h-[260px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#2C2C2C] bg-[#0A0A0A]/60 font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                        <th className="py-3.5 px-4">Ref ID</th>
                        <th className="py-3.5 px-4">Participant / Team</th>
                        <th className="py-3.5 px-4">
                          <ColumnFilterHeader
                            label="Institution"
                            value={institutionFilter}
                            options={[
                              { value: 'all', label: 'All Institutions' },
                              ...institutionOptions.map((c) => ({ value: c, label: c })),
                            ]}
                            onChange={setInstitutionFilter}
                          />
                        </th>
                        <th className="py-3.5 px-4">Contact</th>
                        <th className="py-3.5 px-4">Registered</th>
                        <th className="py-3.5 px-4">Proof</th>
                        <th className="py-3.5 px-4">
                          <ColumnFilterHeader
                            label="Validation"
                            value={validationFilter}
                            options={[
                              { value: 'all', label: 'All Validation' },
                              { value: 'valid', label: 'Valid' },
                              { value: 'pending', label: 'Pending' },
                            ]}
                            onChange={(v) => setValidationFilter(v as 'all' | 'valid' | 'pending')}
                          />
                        </th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2C2C2C] text-sm">
                      {filteredRegistrations.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-10 text-center text-sm text-[#A8A8A8]">
                            No team registrations match the selected filters.
                          </td>
                        </tr>
                      ) : (
                        filteredRegistrations.map((reg) => {
                          const expanded = expandedId === reg.id;
                          return (
                            <EventParticipantRow
                              key={reg.id}
                              reg={reg}
                              expanded={expanded}
                              busy={verifyingId === reg.id}
                              savingAttendanceKey={savingAttendanceKey}
                              prefersReduced={Boolean(prefersReduced)}
                              onToggleExpand={() => setExpandedId(expanded ? null : reg.id)}
                              onToggleVerify={() => void handleToggleVerify(reg)}
                              onToggleAttendance={(memberIndex, memberName, nextPresent) =>
                                void handleToggleAttendance(reg.id, memberIndex, memberName, nextPresent)
                              }
                              onViewProof={() => {
                                if (!reg.paymentProofId) return;
                                setProofTarget({
                                  proofId: reg.paymentProofId,
                                  registrationId: reg.id,
                                  leadName: reg.leadName,
                                });
                              }}
                              onUnauthorized={handleUnauthorized}
                            />
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto min-h-[260px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#2C2C2C] bg-[#0A0A0A]/60 font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                        <th className="py-3.5 px-4">
                          <ColumnFilterHeader
                            label="Attendance"
                            value={attendanceFilter}
                            options={[
                              { value: 'all', label: 'All Attendance' },
                              { value: 'present', label: 'Present' },
                              { value: 'absent', label: 'Absent' },
                            ]}
                            onChange={(v) => setAttendanceFilter(v as 'all' | 'present' | 'absent')}
                          />
                        </th>
                        <th className="py-3.5 px-4">Participant</th>
                        <th className="py-3.5 px-4">Team / Ref ID</th>
                        <th className="py-3.5 px-4">
                          <ColumnFilterHeader
                            label="Institution"
                            value={institutionFilter}
                            options={[
                              { value: 'all', label: 'All Institutions' },
                              ...institutionOptions.map((c) => ({ value: c, label: c })),
                            ]}
                            onChange={setInstitutionFilter}
                          />
                        </th>
                        <th className="py-3.5 px-4">Registered</th>
                        <th className="py-3.5 px-4">Proof</th>
                        <th className="py-3.5 px-4">
                          <ColumnFilterHeader
                            label="Validation"
                            value={validationFilter}
                            align="right"
                            options={[
                              { value: 'all', label: 'All Validation' },
                              { value: 'valid', label: 'Valid' },
                              { value: 'pending', label: 'Pending' },
                            ]}
                            onChange={(v) => setValidationFilter(v as 'all' | 'valid' | 'pending')}
                          />
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2C2C2C] text-sm">
                      {filteredParticipants.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-10 text-center text-sm text-[#A8A8A8]">
                            No participants match the selected filters.
                          </td>
                        </tr>
                      ) : (
                        filteredParticipants.map((p) => {
                        const dateParts = formatDateParts(p.createdAt);
                        const saving = savingAttendanceKey === p.key;
                        return (
                          <tr
                            key={p.key}
                            className="hover:bg-[#0A0A0A]/40 transition-colors"
                          >
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <AttendanceCheckButton
                                present={p.present}
                                saving={saving}
                                label={`Mark ${p.name} ${p.present ? 'absent' : 'present'}`}
                                onClick={() =>
                                  void handleToggleAttendance(
                                    p.registrationId,
                                    p.memberIndex,
                                    p.name,
                                    !p.present
                                  )
                                }
                              />
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-[#F5F5F5]">{p.name}</p>
                                {p.isLead && (
                                  <span className="font-mono-tech text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-[#F5B800]/40 bg-[#F5B800]/10 text-[#FFD54A]">
                                    Lead
                                  </span>
                                )}
                                {p.gender && (
                                  <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                                    {p.gender}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#A8A8A8]">
                                {p.isLead ? p.email : p.phone}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-xs font-semibold text-[#FFD54A]">
                                {p.teamName || 'Individual'}
                              </p>
                              <p className="font-mono-tech text-[11px] text-[#A8A8A8]">
                                {p.registrationId}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-xs text-[#F5F5F5]">{p.college}</p>
                              <p className="text-xs text-[#A8A8A8]">
                                {p.yearOfStudy !== '—'
                                  ? `${p.department} · ${p.yearOfStudy}`
                                  : p.department}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <p className="text-xs text-[#F5F5F5]">{dateParts.date}</p>
                              <p className="font-mono-tech text-[11px] text-[#A8A8A8]">
                                {dateParts.time}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {p.paymentProofId ? (
                                <ProofThumbnailPreview
                                  proofId={p.paymentProofId}
                                  alt={p.name}
                                  size="sm"
                                  onExpand={() =>
                                    setProofTarget({
                                      proofId: p.paymentProofId!,
                                      registrationId: p.registrationId,
                                      leadName: p.name,
                                    })
                                  }
                                  onUnauthorized={handleUnauthorized}
                                />
                              ) : (
                                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]/70">
                                  No proof
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {p.verified ? (
                                <span className="inline-flex items-center gap-1 font-mono-tech text-[11px] px-2.5 py-1 rounded border border-emerald-500/50 bg-emerald-500/15 text-emerald-300">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Valid</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono-tech text-[11px] px-2.5 py-1 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                                  <Clock className="w-3 h-3" />
                                  <span>Pending</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <PaymentProofModal
        target={proofTarget}
        prefersReduced={Boolean(prefersReduced)}
        onClose={() => setProofTarget(null)}
        onUnauthorized={handleUnauthorized}
      />

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(regId) => {
          setScannerOpen(false);
          onOpenAttendance(regId);
        }}
      />
    </section>
  );
}

interface ColumnFilterHeaderProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  align?: 'left' | 'right';
  onChange: (nextValue: string) => void;
}

function ColumnFilterHeader({
  label,
  value,
  options,
  align = 'left',
  onChange,
}: ColumnFilterHeaderProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isFiltered = value !== 'all';

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 -mx-1.5 transition-colors hover:bg-[#161616] hover:text-[#F5F5F5] ${
          isFiltered ? 'text-[#F5B800]' : 'text-[#A8A8A8]'
        }`}
      >
        <span>{label}</span>
        <span className="relative inline-flex">
          <Filter className={`w-3 h-3 ${isFiltered ? 'text-[#F5B800] fill-[#F5B800]/20' : ''}`} />
          {isFiltered && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#F5B800]"
            />
          )}
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={`Filter by ${label}`}
          className={`absolute top-full mt-2 z-40 min-w-[180px] max-w-[260px] max-h-60 overflow-y-auto rounded-xl border border-[#2C2C2C] bg-[#161616] p-1.5 shadow-[0_18px_45px_rgba(0,0,0,0.85)] normal-case font-sans tracking-normal ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors ${
                  selected
                    ? 'bg-[#F5B800]/15 text-[#FFD54A] font-semibold'
                    : 'text-[#F5F5F5] hover:bg-[#0A0A0A]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check className="w-3.5 h-3.5 text-[#F5B800] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AttendanceCheckButtonProps {
  present: boolean;
  saving: boolean;
  label: string;
  onClick: () => void;
}

function AttendanceCheckButton({
  present,
  saving,
  label,
  onClick,
}: AttendanceCheckButtonProps) {
  return (
    <button
      type="button"
      disabled={saving}
      onClick={onClick}
      aria-label={label}
      aria-pressed={present}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all disabled:opacity-60 ${
        present
          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.5)]'
          : 'border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8] hover:border-[#F5B800] hover:text-[#F5B800]'
      }`}
    >
      <span
        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
          present
            ? 'border-emerald-400 bg-emerald-500 text-[#0A0A0A]'
            : 'border-[#A8A8A8]/50 bg-transparent'
        }`}
      >
        {saving ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : present ? (
          <Check className="w-3 h-3 stroke-[3]" />
        ) : null}
      </span>
      <span>{present ? 'Present' : 'Mark'}</span>
    </button>
  );
}

interface EventParticipantRowProps {
  reg: OrganizerRegistrationRecord;
  expanded: boolean;
  busy: boolean;
  savingAttendanceKey: string | null;
  prefersReduced: boolean;
  onToggleExpand: () => void;
  onToggleVerify: () => void;
  onToggleAttendance: (memberIndex: number, memberName: string, nextPresent: boolean) => void;
  onViewProof: () => void;
  onUnauthorized: () => void;
}

function EventParticipantRow({
  reg,
  expanded,
  busy,
  savingAttendanceKey,
  prefersReduced,
  onToggleExpand,
  onToggleVerify,
  onToggleAttendance,
  onViewProof,
  onUnauthorized,
}: EventParticipantRowProps) {
  const allMembers = getRegistrationMembers(reg);
  const dateParts = formatDateParts(reg.createdAt);

  return (
    <>
      <tr className="hover:bg-[#0A0A0A]/40 transition-colors">
        <td className="py-3.5 px-4 font-mono-tech text-xs text-[#F5B800] whitespace-nowrap">
          {reg.id}
        </td>
        <td className="py-3.5 px-4">
          {reg.teamName ? (
            <>
              <p className="text-base font-bold text-[#F5F5F5] leading-snug">
                {reg.teamName}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                <p className="text-[11px] text-[#F5B800]/80">
                  Leader: <span>{reg.leadName}</span>
                </p>
                {reg.gender && (
                  <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                    {reg.gender}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold text-[#F5F5F5]">{reg.leadName}</p>
              {reg.gender && (
                <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                  {reg.gender}
                </span>
              )}
            </div>
          )}
        </td>
        <td className="py-3.5 px-4">
          <p className="text-xs text-[#F5F5F5]">{reg.college}</p>
          <p className="text-xs text-[#A8A8A8]">
            {reg.department} · {reg.yearOfStudy}
          </p>
        </td>
        <td className="py-3.5 px-4">
          <p className="text-xs text-[#F5F5F5]">{reg.email}</p>
          <p className="font-mono-tech text-xs text-[#A8A8A8]">{reg.phone}</p>
        </td>
        <td className="py-3.5 px-4 whitespace-nowrap">
          <p className="text-xs text-[#F5F5F5]">{dateParts.date}</p>
          <p className="font-mono-tech text-[11px] text-[#A8A8A8]">{dateParts.time}</p>
        </td>
        <td className="py-3.5 px-4 whitespace-nowrap">
          {reg.paymentProofId ? (
            <ProofThumbnailPreview
              proofId={reg.paymentProofId}
              alt={reg.leadName}
              size="sm"
              onExpand={onViewProof}
              onUnauthorized={onUnauthorized}
            />
          ) : (
            <span className="inline-flex items-center px-2 py-1 rounded-lg border border-[#2C2C2C] bg-[#0A0A0A]/60 font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]/70">
              No proof
            </span>
          )}
        </td>
        <td className="py-3.5 px-4">
          <AnimatePresence mode="wait" initial={false}>
            {busy ? (
              <motion.span
                key="checking"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                className="relative overflow-hidden inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded border border-[#F5B800]/50 bg-[#F5B800]/10 text-[#FFD54A]"
              >
                {!prefersReduced && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-[#F5B800]/30 to-transparent"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
                  />
                )}
                <ScanLine className="w-3.5 h-3.5 animate-pulse relative z-10" />
                <span className="relative z-10">Checking...</span>
              </motion.span>
            ) : reg.verified ? (
              <motion.span
                key="valid"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0, scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.7)]"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valid</span>
              </motion.span>
            ) : (
              <motion.span
                key="pending"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]"
              >
                <Clock className="w-3 h-3" />
                <span>Pending</span>
              </motion.span>
            )}
          </AnimatePresence>
        </td>
        <td className="py-3.5 px-4 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-2">
            <motion.button
              type="button"
              disabled={busy}
              onClick={onToggleVerify}
              whileTap={prefersReduced ? undefined : { scale: 0.94 }}
              className={`relative overflow-hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all disabled:cursor-wait ${
                busy
                  ? 'border-[#F5B800] bg-[#F5B800]/20 text-[#FFD54A] shadow-[0_0_20px_-6px_rgba(245,184,0,0.7)]'
                  : reg.verified
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-[#F5B800]/50 bg-[#F5B800]/10 text-[#F5B800] hover:bg-[#F5B800]/20'
              }`}
            >
              {busy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : reg.verified ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verify</span>
                </>
              )}
            </motion.button>
            <button
              type="button"
              onClick={onToggleExpand}
              className="px-2.5 py-1.5 rounded-lg border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#A8A8A8] hover:text-[#F5F5F5] hover:border-[#F5B800]/40 transition-colors"
            >
              {expanded ? 'Hide' : 'Details'}
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-[#0A0A0A]/70">
          <td colSpan={8} className="px-5 py-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {allMembers.map((member) => {
                const present = Boolean(reg.attendance?.[String(member.memberIndex)]);
                const saving = savingAttendanceKey === `${reg.id}:${member.memberIndex}`;
                return (
                  <div
                    key={`${reg.id}-member-${member.memberIndex}`}
                    className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      present
                        ? 'border-emerald-500/40 bg-emerald-950/15'
                        : 'border-[#2C2C2C] bg-[#161616]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg border border-[#F5B800]/30 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800] shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                            Member {member.memberIndex + 1}
                          </span>
                          {member.isLead && (
                            <span className="font-mono-tech text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-[#F5B800]/40 bg-[#F5B800]/10 text-[#FFD54A]">
                              Lead
                            </span>
                          )}
                          {member.gender && (
                            <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8]">
                              {member.gender}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                          {member.name}
                        </p>
                        {(member.phone || member.department || member.college) && (
                          <div className="text-[11px] text-[#A8A8A8] space-y-0.5 pt-0.5">
                            {member.phone && (
                              <p className="font-mono-tech text-[#F5F5F5]/85">{member.phone}</p>
                            )}
                            {member.department && <p className="truncate">{member.department}</p>}
                            {member.college && <p className="truncate">{member.college}</p>}
                          </div>
                        )}
                      </div>
                    </div>
                    <AttendanceCheckButton
                      present={present}
                      saving={saving}
                      label={`Mark ${member.name} ${present ? 'absent' : 'present'}`}
                      onClick={() => onToggleAttendance(member.memberIndex, member.name, !present)}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#2C2C2C]/80">
              <div className="flex items-center gap-2 text-xs text-[#A8A8A8]">
                <ImageIcon className="w-3.5 h-3.5 text-[#F5B800]" />
                <span>Payment Proof:</span>
                {reg.paymentProofId ? (
                  <span className="font-mono-tech text-[11px] text-[#F5F5F5]">
                    {reg.paymentProofId}
                  </span>
                ) : (
                  <span className="font-mono-tech text-[11px] text-[#A8A8A8]/70">No proof uploaded</span>
                )}
              </div>
              {reg.paymentProofId && (
                <ProofThumbnailPreview
                  proofId={reg.paymentProofId}
                  alt={reg.leadName}
                  size="md"
                  onExpand={onViewProof}
                  onUnauthorized={onUnauthorized}
                />
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

interface PaymentProofModalProps {
  target: ProofModalTarget | null;
  prefersReduced: boolean;
  onClose: () => void;
  onUnauthorized: () => void;
}

function PaymentProofModal({
  target,
  prefersReduced,
  onClose,
  onUnauthorized,
}: PaymentProofModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [proof, setProof] = useState<PaymentProofRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!target) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [target, onClose]);

  useEffect(() => {
    if (!target) {
      setProof(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const cached = reloadNonce === 0 ? proofRecordCache.get(target.proofId) : undefined;
    if (cached) {
      setProof(cached);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setProof(null);

    getCachedOrganizerPaymentProof(target.proofId, reloadNonce > 0)
      .then((record) => {
        if (!cancelled) setProof(record);
      })
      .catch((err) => {
        if (cancelled) return;
        const e = err as Error & { status?: number };
        if (e.status === 401) {
          onUnauthorized();
          return;
        }
        setError(e.message || 'Unable to load payment proof screenshot.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target, reloadNonce, onUnauthorized]);

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="organizer-proof-modal-title"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pb-24 sm:p-6 bg-black/80 backdrop-blur-sm"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-[#2C2C2C] bg-[#161616] shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#2C2C2C] bg-[#0A0A0A]/70">
              <div className="min-w-0">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#F5B800]">
                  Payment Proof · {target.registrationId}
                </p>
                <h2
                  id="organizer-proof-modal-title"
                  className="font-display text-lg font-bold text-[#F5F5F5] truncate"
                >
                  {target.leadName}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close payment proof modal"
                className="w-9 h-9 rounded-xl border border-[#2C2C2C] bg-[#161616] flex items-center justify-center text-[#A8A8A8] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#A8A8A8]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#F5B800]" />
                  <span>Loading payment proof screenshot...</span>
                </div>
              ) : error ? (
                <div className="py-10 px-4 flex flex-col items-center justify-center gap-4 text-center">
                  <div className="rounded-xl border border-red-500/40 bg-red-950/25 px-4 py-3 text-sm text-red-200 flex items-center gap-2.5 max-w-md">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              ) : proof ? (
                <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={proof.dataUrl}
                    alt={`Payment proof for ${target.leadName} (${target.registrationId})`}
                    className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
                  />
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-[#2C2C2C] bg-[#0A0A0A]/70">
              <p className="font-mono-tech text-[11px] text-[#A8A8A8] truncate">
                {proof?.createdAt ? `Uploaded ${formatDateTimeCombined(proof.createdAt)}` : `Proof ID: ${target.proofId}`}
              </p>
              <div className="flex items-center gap-2.5">
                {proof && (
                  <a
                    href={proof.dataUrl}
                    download={proof.fileName || `payment-proof-${target.registrationId}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800]/50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
