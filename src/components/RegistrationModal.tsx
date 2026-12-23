import { useEffect, useRef, useState, FormEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, CheckCircle2, Loader2, ExternalLink, AlertCircle } from 'lucide-react';
import { SYMPOSIUM_CONFIG } from '../config/symposium';
import { useAuth } from '../context/AuthContext';
import {
  getRegistrationSettings,
  submitRegistration,
  type RegistrationGateStatus,
} from '../services/registrations';
import { SymposiumEvent } from '../types';

interface RegistrationModalProps {
  event: SymposiumEvent | null;
  onClose: () => void;
  onSuccessToast: (title: string, description: string) => void;
  onGoToDashboard?: () => void;
}

export function RegistrationModal({
  event,
  onClose,
  onSuccessToast,
  onGoToDashboard,
}: RegistrationModalProps) {
  const prefersReduced = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const { user, profile } = useAuth();

  const [leadName, setLeadName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [badmintonFormat, setBadmintonFormat] = useState<'Singles' | 'Doubles'>('Singles');
  const [members, setMembers] = useState<string[]>([]);
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('III Year');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inGameId, setInGameId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [gateStatus, setGateStatus] = useState<RegistrationGateStatus>({
    open: true,
    pauseMessage: '',
  });

  const effectiveTeamMax = event
    ? event.hasFormatChoice
      ? badmintonFormat === 'Doubles'
        ? 2
        : 1
      : event.maxMembers
    : 1;

  useEffect(() => {
    if (!event) return;
    setLeadName(profile?.displayName || user?.displayName || '');
    setTeamName('');
    setBadmintonFormat('Singles');
    setCollege(profile?.college || '');
    setDepartment(profile?.department || '');
    setYearOfStudy(profile?.yearOfStudy || 'III Year');
    setEmail(profile?.email || user?.email || '');
    setPhone(profile?.phone || '');
    setInGameId('');
    setErrorMsg(null);
    setSubmittedRef(null);
    setSubmitting(false);
    setGateStatus({ open: true, pauseMessage: '' });

    let cancelled = false;
    void getRegistrationSettings().then((status) => {
      if (!cancelled) setGateStatus(status);
    });

    const extraCount = Math.max(0, event.maxMembers - 1);
    setMembers(Array.from({ length: extraCount }, () => ''));

    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event, onClose, user, profile]);

  const triggerShake = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || submitting) return;

    if (leadName.trim().length < 2) {
      triggerShake('Please enter the participant or team lead name.');
      return;
    }
    if (effectiveTeamMax > 1 && teamName.trim().length < 2) {
      triggerShake('Please enter a team name.');
      return;
    }

    const requiredExtra = Math.max(0, effectiveTeamMax - 1);
    const activeMembers = members.slice(0, requiredExtra).map((m) => m.trim());
    if (requiredExtra > 0 && activeMembers.some((m) => m.length < 2)) {
      triggerShake(`Please enter all ${effectiveTeamMax} team member names.`);
      return;
    }
    if (college.trim().length < 2 || department.trim().length < 2) {
      triggerShake('Please enter your college and department.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      triggerShake('Please enter a valid email address.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      triggerShake('Please enter a valid phone number.');
      return;
    }
    if (event.requiresInGameId && inGameId.trim().length < 2) {
      triggerShake('Please enter your in-game ID.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const data = await submitRegistration({
        eventId: event.id,
        eventName: event.name,
        category: event.categoryLabel,
        leadName: leadName.trim(),
        teamName: effectiveTeamMax > 1 ? teamName.trim() : undefined,
        members: activeMembers,
        college: college.trim(),
        department: department.trim(),
        yearOfStudy,
        email: email.trim(),
        phone: phone.trim(),
        inGameId: event.requiresInGameId ? inGameId.trim() : undefined,
        badmintonFormat: event.hasFormatChoice ? badmintonFormat : undefined,
        participantUid: user?.uid,
      });

      setSubmittedRef(data.registrationId);
      setSubmitting(false);
      onSuccessToast(
        `Registration Recorded · ${event.name}`,
        `Reference ID: ${data.registrationId}`
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not submit registration. Please try again.';
      triggerShake(message);
      setSubmitting(false);
    }
  };

  const extraMemberSlots = Math.max(0, effectiveTeamMax - 1);
  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:outline-none transition-colors';

  return (
    <AnimatePresence>
      {event && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reg-modal-title"
          className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center sm:p-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 32 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-[#2C2C2C] bg-[#161616] shadow-[0_28px_80px_rgba(0,0,0,0.9)] overflow-hidden ${
              shake ? 'animate-shake' : ''
            }`}
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span
                aria-hidden="true"
                className="w-10 h-1 rounded-full bg-[#2C2C2C]"
              />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 sm:px-8 pt-3 sm:pt-7 pb-4 sm:pb-5 border-b border-[#2C2C2C] shrink-0">
              <div>
                <p className="font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                  Event Registration · {event.categoryLabel}
                </p>
                <h2
                  id="reg-modal-title"
                  className="font-display text-xl sm:text-3xl font-extrabold text-[#F5F5F5] mt-1"
                >
                  {event.name}
                </h2>
                <p className="mt-1 font-mono-tech text-xs text-[#A8A8A8] tabular-nums">
                  Team: {event.teamSizeLabel} · Fee: {event.feeLabel}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close registration form"
                onClick={onClose}
                className="w-11 h-11 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] flex items-center justify-center text-[#A8A8A8] hover:text-[#F5B800] hover:border-[#F5B800] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* External Google Form Option (when configured) */}
            {event.registrationUrl ? (
              <div className="px-5 sm:px-8 py-8 space-y-6 text-center overflow-y-auto">
                <p className="text-sm sm:text-base text-[#A8A8A8] max-w-md mx-auto leading-relaxed">
                  Registration for <strong className="text-[#F5F5F5]">{event.name}</strong>{' '}
                  is handled through the official event registration form.
                </p>
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-sm font-bold tracking-wider uppercase hover:bg-[#FFD54A] transition-colors"
                >
                  <span>Open Official Form</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <p className="text-xs text-[#A8A8A8]">
                  {SYMPOSIUM_CONFIG.registrationFeePaymentNote}
                </p>
              </div>
            ) : submittedRef ? (
              /* Recorded Confirmation */
              <div className="px-5 sm:px-8 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:pb-8 space-y-5 text-center overflow-y-auto">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#F5B800]/15 border border-[#F5B800] flex items-center justify-center text-[#F5B800]">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-bold text-[#F5F5F5]">
                    Details Recorded
                  </h3>
                  <p className="font-mono-tech text-sm text-[#F5B800]">
                    Reference ID: {submittedRef}
                  </p>
                  <p className="text-sm text-[#A8A8A8] max-w-md mx-auto leading-relaxed">
                    Your registration details for <strong className="text-[#F5F5F5]">{event.name}</strong>{' '}
                    ({event.feeLabel}) have been saved. {SYMPOSIUM_CONFIG.registrationFeePaymentNote}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  {onGoToDashboard && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToDashboard();
                      }}
                      className="min-h-[48px] w-full sm:w-auto px-7 py-3 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
                    >
                      Go to Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className={`min-h-[48px] w-full sm:w-auto px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                      onGoToDashboard
                        ? 'border border-[#2C2C2C] bg-[#0A0A0A] text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800]'
                        : 'bg-[#F5B800] text-[#0A0A0A] hover:bg-[#FFD54A]'
                    }`}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : !gateStatus.open ? (
              /* Registrations Paused by Super Admin */
              <div className="px-5 sm:px-8 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:pb-8 space-y-5 text-center overflow-y-auto">
                <div className="w-14 h-14 mx-auto rounded-full bg-amber-500/15 border border-amber-500/50 flex items-center justify-center text-amber-400">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-bold text-[#F5F5F5]">
                    Registrations Paused
                  </h3>
                  <p className="text-sm text-[#A8A8A8] max-w-md mx-auto leading-relaxed">
                    {gateStatus.pauseMessage ||
                      'New registrations are temporarily paused by the organizers. Please check back shortly.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] w-full sm:w-auto px-7 py-3 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-[#F5F5F5] text-xs font-bold uppercase tracking-wider hover:border-[#F5B800] hover:text-[#F5B800] transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              /* Event-Specific Registration Form */
              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex-1 flex flex-col overflow-hidden"
              >
                <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 space-y-4">
                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-500/50 bg-red-950/30 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-red-300"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {event.hasFormatChoice && (
                    <div className="space-y-2">
                      <label className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                        Match Format
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {(['Singles', 'Doubles'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setBadmintonFormat(fmt)}
                            className={`min-h-[44px] py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                              badmintonFormat === fmt
                                ? 'border-[#F5B800] bg-[#F5B800]/15 text-[#F5B800]'
                                : 'border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8] hover:text-[#F5F5F5]'
                            }`}
                          >
                            {fmt} ({fmt === 'Singles' ? '₹100' : '₹50 / person'})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-lead-name"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        {effectiveTeamMax > 1 ? 'Team Lead Name *' : 'Participant Name *'}
                      </label>
                      <input
                        id="reg-lead-name"
                        type="text"
                        required
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Full name"
                        className={inputClass}
                      />
                    </div>

                    {effectiveTeamMax > 1 && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="reg-team-name"
                          className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                        >
                          Team Name *
                        </label>
                        <input
                          id="reg-team-name"
                          type="text"
                          required
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Your team name"
                          className={inputClass}
                        />
                      </div>
                    )}
                  </div>

                  {extraMemberSlots > 0 && (
                    <div className="space-y-2.5">
                      <p className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                        Team Member Names ({extraMemberSlots} additional{' '}
                        {extraMemberSlots === 1 ? 'member' : 'members'}) *
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Array.from({ length: extraMemberSlots }).map((_, idx) => (
                          <input
                            key={idx}
                            type="text"
                            required
                            value={members[idx] ?? ''}
                            onChange={(e) => {
                              const next = [...members];
                              next[idx] = e.target.value;
                              setMembers(next);
                            }}
                            placeholder={`Member ${idx + 2} full name`}
                            aria-label={`Member ${idx + 2} full name`}
                            className={inputClass}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-college"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        College *
                      </label>
                      <input
                        id="reg-college"
                        type="text"
                        required
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="Institution name"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-dept"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Department *
                      </label>
                      <input
                        id="reg-dept"
                        type="text"
                        required
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g., Information Technology"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-year"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Year of Study *
                      </label>
                      <select
                        id="reg-year"
                        value={yearOfStudy}
                        onChange={(e) => setYearOfStudy(e.target.value)}
                        className={inputClass}
                      >
                        <option value="I Year">I Year</option>
                        <option value="II Year">II Year</option>
                        <option value="III Year">III Year</option>
                        <option value="IV Year">IV Year</option>
                        <option value="PG">Postgraduate</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-email"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Email *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        readOnly={Boolean(user?.email)}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@college.edu"
                        className={`${inputClass} ${
                          user?.email ? 'opacity-80 cursor-not-allowed' : ''
                        }`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-phone"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {event.requiresInGameId && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-ingame-id"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        In-Game ID(s) *
                      </label>
                      <input
                        id="reg-ingame-id"
                        type="text"
                        required
                        value={inGameId}
                        onChange={(e) => setInGameId(e.target.value)}
                        placeholder="Enter lead / squad in-game IDs"
                        className={inputClass}
                      />
                    </div>
                  )}
                </div>

                {/* Sticky Sheet Submit Footer */}
                <div className="px-5 sm:px-8 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[#2C2C2C] bg-[#161616] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                  <p className="text-[11px] sm:text-xs text-[#A8A8A8] leading-relaxed">
                    {SYMPOSIUM_CONFIG.registrationFeePaymentNote}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] disabled:opacity-60 transition-all whitespace-nowrap shrink-0"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Registration</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
