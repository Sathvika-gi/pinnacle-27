import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  MapPin,
  Pencil,
  QrCode,
  RotateCw,
  Users,
  X,
} from 'lucide-react';
import type { EventScheduleOverride, ParticipantRegistration, SymposiumEvent } from '../types';

export function buildAttendanceUrl(registrationId: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/attendance/${encodeURIComponent(registrationId)}`;
}

interface TrainerCardFrontProps {
  registration: ParticipantRegistration;
  eventMeta?: SymposiumEvent;
  schedule?: EventScheduleOverride;
  compact?: boolean;
  canEdit?: boolean;
  onEdit?: () => void;
}

function TrainerCardFront({
  registration: reg,
  eventMeta,
  schedule,
  compact = true,
  canEdit = false,
  onEdit,
}: TrainerCardFrontProps) {
  const venue = schedule?.venue || 'To be announced';
  const time = schedule?.time || 'To be announced';
  const timeDisplay = schedule?.date ? `${schedule.date} · ${time}` : time;
  const memberCount =
    reg.memberDetails && reg.memberDetails.length > 0
      ? reg.memberDetails.length + 1
      : reg.members && reg.members.length > 0
        ? reg.members.length + 1
        : 1;

  return (
    <div className="relative h-full w-full rounded-[20px] p-[1px] bg-gradient-to-br from-[#FFD54A]/80 via-[#B8860B]/60 to-[#F5B800]/80 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
      <div className="relative h-full w-full rounded-[19px] bg-[#111111] flex flex-col justify-between p-4 sm:p-5 overflow-hidden">
        {/* Top subtle accent line */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#FFD54A]/70 to-transparent"
        />

        {/* Card Header: Category + Fee/Status */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-full bg-[#F5B800]/15 border border-[#F5B800]/40 text-[#FFD54A]">
              {reg.category}
            </span>

            {reg.verified ? (
              <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 shrink-0">
                <CheckCircle2 className="w-3 h-3" />
                <span>Verified</span>
              </span>
            ) : (
              <span className="inline-flex items-center font-mono-tech text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1C1C1C] border border-[#2C2C2C] text-[#A8A8A8] shrink-0">
                Pending
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2 pt-0.5">
            <h3
              className={`font-display font-extrabold text-[#F5F5F5] leading-tight line-clamp-2 ${
                compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {reg.eventName}
            </h3>
            {eventMeta?.feeLabel && (
              <span className="font-mono-tech text-xs font-bold text-[#F5B800] shrink-0">
                {eventMeta.feeLabel}
              </span>
            )}
          </div>
        </div>

        {/* Center Trainer Plate (Clean & Readable) */}
        <div
          className={`rounded-xl border border-[#F5B800]/25 bg-[#171717] space-y-2 ${
            compact ? 'my-3 p-3' : 'my-4 p-3.5'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-[#A8A8A8]">
            <span>{reg.teamName ? 'Team Entry' : 'Participant Pass'}</span>
            <span className="text-[#FFD54A]">{memberCount === 1 ? 'Solo' : `${memberCount} Members`}</span>
          </div>

          <div className="space-y-0.5">
            <p className="font-display text-base font-bold text-[#F5F5F5] truncate">
              {reg.teamName || reg.leadName}
            </p>
            {reg.teamName && (
              <p className="text-xs text-[#A8A8A8] truncate">
                Lead: <span className="text-[#F5F5F5]/90">{reg.leadName}</span>
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-[#2C2C2C] flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
              Ref ID
            </span>
            <span className="font-mono-tech text-[11px] font-semibold text-[#F5B800] truncate">
              {reg.id}
            </span>
          </div>
        </div>

        {/* Stat Bars: Venue & Time */}
        <div className="space-y-2 text-xs">
          <div className="rounded-lg border border-[#2C2C2C] bg-[#0A0A0A]/90 px-3 py-2 flex items-center gap-2.5">
            <MapPin
              className={`w-3.5 h-3.5 shrink-0 ${
                schedule?.venue ? 'text-[#F5B800]' : 'text-[#A8A8A8]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="font-mono-tech text-[9px] uppercase tracking-wider text-[#A8A8A8]">
                Venue
              </p>
              <p
                className={`truncate ${
                  schedule?.venue ? 'text-[#F5F5F5] font-medium' : 'text-[#A8A8A8] italic'
                }`}
              >
                {venue}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#2C2C2C] bg-[#0A0A0A]/90 px-3 py-2 flex items-center gap-2.5">
            <Clock
              className={`w-3.5 h-3.5 shrink-0 ${
                schedule?.time ? 'text-[#F5B800]' : 'text-[#A8A8A8]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="font-mono-tech text-[9px] uppercase tracking-wider text-[#A8A8A8]">
                Time
              </p>
              <p
                className={`truncate ${
                  schedule?.time ? 'text-[#F5F5F5] font-medium' : 'text-[#A8A8A8] italic'
                }`}
              >
                {timeDisplay}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Tap Hint */}
        <div
          className={`border-t border-[#2C2C2C] flex items-center justify-between gap-2 text-[11px] ${
            compact ? 'mt-3 pt-2.5' : 'mt-4 pt-3'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[#A8A8A8] min-w-0">
            <Users className="w-3.5 h-3.5 text-[#F5B800] shrink-0" />
            <span className="truncate">{reg.college || 'PINNACLE\'27'}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {compact && canEdit && onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                aria-label={`Edit team members for ${reg.eventName}`}
                title="Edit team members"
                className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-md border border-[#F5B800]/45 bg-[#F5B800]/10 text-[#FFD54A] hover:bg-[#F5B800] hover:text-[#0A0A0A] transition-colors"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#FFD54A] shrink-0">
              <QrCode className="w-3.5 h-3.5" />
              <span>QR</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface TrainerRegistrationCardProps {
  registration: ParticipantRegistration;
  eventMeta?: SymposiumEvent;
  schedule?: EventScheduleOverride;
  index: number;
  onSelect: (rect: DOMRect) => void;
  canEdit?: boolean;
  onEdit?: () => void;
  hidden?: boolean;
}

export function TrainerRegistrationCard({
  registration,
  eventMeta,
  schedule,
  index,
  onSelect,
  canEdit = false,
  onEdit,
  hidden = false,
}: TrainerRegistrationCardProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  const handleOpen = () => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (rect) onSelect(rect);
  };

  return (
    <motion.div
      ref={cardRef}
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: hidden ? 0 : 1, y: 0 }}
      whileHover={prefersReduced || hidden ? undefined : { y: -4 }}
      transition={{
        duration: hidden ? 0.12 : 0.35,
        delay: hidden ? 0 : Math.min(index * 0.05, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      aria-label={`Open QR pass for ${registration.eventName} (${registration.id})`}
      className={`group w-full h-full min-h-[380px] text-left rounded-[20px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] cursor-pointer flex flex-col ${
        hidden ? 'pointer-events-none' : ''
      }`}
    >
      <TrainerCardFront
        registration={registration}
        eventMeta={eventMeta}
        schedule={schedule}
        compact
        canEdit={canEdit}
        onEdit={onEdit}
      />
    </motion.div>
  );
}

interface ExpandedTrainerCardModalProps {
  registration: ParticipantRegistration | null;
  eventMeta?: SymposiumEvent;
  schedule?: EventScheduleOverride;
  originRect?: DOMRect | null;
  onClose: () => void;
  canEdit?: boolean;
  onEdit?: () => void;
}

export function ExpandedTrainerCardModal({
  registration,
  eventMeta,
  schedule,
  originRect = null,
  onClose,
  canEdit = false,
  onEdit,
}: ExpandedTrainerCardModalProps) {
  const prefersReduced = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [showBack, setShowBack] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);

  const originOffset = (() => {
    if (!originRect || typeof window === 'undefined') {
      return { x: 0, y: 24, scale: 0.85 };
    }
    const targetW = Math.min(360, window.innerWidth - 32);
    const targetH = 500;
    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;
    const viewCx = window.innerWidth / 2;
    const viewCy = window.innerHeight / 2;
    const scale = Math.min(
      Math.max(originRect.width / targetW, 0.35),
      Math.max(originRect.height / targetH, 0.35),
      1
    );
    return {
      x: originCx - viewCx,
      y: originCy - viewCy,
      scale,
    };
  })();

  useEffect(() => {
    if (!registration) return;
    setMembersOpen(false);
    setShowBack(true);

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
  }, [registration, onClose]);

  const qrValue = registration ? buildAttendanceUrl(registration.id) : '';
  const allMembers = registration
    ? [
        {
          name: registration.leadName,
          isLead: true,
          phone: registration.phone,
          college: registration.college,
          department: registration.department,
          yearOfStudy: registration.yearOfStudy,
          gender: registration.gender,
        },
        ...(registration.memberDetails && registration.memberDetails.length > 0
          ? registration.memberDetails.map((m) => ({
              name: m.name,
              isLead: false,
              phone: m.phone,
              college: m.college,
              department: m.department,
              yearOfStudy: m.yearOfStudy,
              gender: m.gender,
            }))
          : (registration.members ?? []).map((name) => ({
              name,
              isLead: false,
              phone: '',
              college: '',
              department: '',
              yearOfStudy: undefined as string | undefined,
              gender: undefined as string | undefined,
            }))),
      ]
    : [];

  return (
    <AnimatePresence>
      {registration && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${registration.eventName} QR pass`}
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 pb-24 sm:p-6 bg-black/82 backdrop-blur-sm overflow-y-auto"
        >
          <motion.div
            initial={
              prefersReduced
                ? false
                : { x: originOffset.x, y: originOffset.y, scale: originOffset.scale, opacity: 1 }
            }
            animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            exit={
              prefersReduced
                ? undefined
                : { x: originOffset.x, y: originOffset.y, scale: originOffset.scale, opacity: 0.4 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.52, ease: [0.22, 1, 0.36, 1] }
            }
            className="w-full max-w-[360px] flex flex-col items-center gap-4 my-auto"
          >
            {/* 3D Flip Container */}
            <div className="w-full perspective-1200">
              <motion.div
                initial={prefersReduced ? false : { rotateY: 0 }}
                animate={{ rotateY: showBack ? 180 : 0 }}
                exit={prefersReduced ? undefined : { rotateY: 0 }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.52, ease: [0.22, 1, 0.36, 1] }
                }
                onClick={() => setShowBack((prev) => !prev)}
                className="relative w-full min-h-[500px] preserve-3d cursor-pointer"
              >
                {/* FRONT */}
                <div className="absolute inset-0 backface-hidden">
                  <TrainerCardFront
                    registration={registration}
                    eventMeta={eventMeta}
                    schedule={schedule}
                    compact={false}
                  />
                </div>

                {/* BACK (QR CODE) */}
                <div className="absolute inset-0 backface-hidden rotate-y-180">
                  <div className="h-full w-full rounded-[20px] p-[1px] bg-gradient-to-br from-[#FFD54A]/80 via-[#B8860B]/60 to-[#F5B800]/80 shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
                    <div className="h-full w-full rounded-[19px] bg-[#111111] flex flex-col items-center p-5 text-center overflow-y-auto">
                      {/* Header */}
                      <div className="w-full space-y-1 shrink-0">
                        <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#F5B800]">
                          Attendance Pass · PINNACLE&apos;27
                        </p>
                        <h3 className="font-display text-lg font-extrabold text-[#F5F5F5] leading-snug line-clamp-2">
                          {registration.eventName}
                        </h3>
                        <p className="text-xs text-[#A8A8A8] truncate">
                          {registration.teamName
                            ? `Team: ${registration.teamName}`
                            : registration.leadName}
                        </p>
                      </div>

                      {/* QR Code Frame */}
                      <div className="my-4 rounded-2xl bg-white p-4 shadow-[0_0_28px_rgba(245,184,0,0.22)] shrink-0">
                        <QRCodeSVG
                          value={qrValue}
                          size={196}
                          level="M"
                          includeMargin={false}
                          bgColor="#FFFFFF"
                          fgColor="#0A0A0A"
                        />
                      </div>

                      {/* Ref & Members Dropdown */}
                      <div className="w-full space-y-2.5 shrink-0 mt-auto">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#F5B800]/40 bg-[#F5B800]/10 font-mono-tech text-xs font-semibold text-[#FFD54A]">
                          <span>{registration.id}</span>
                        </div>

                        <p className="text-[11px] text-[#A8A8A8] leading-snug">
                          Show this QR code to the event organizer to mark attendance.
                        </p>

                        {allMembers.length > 0 && (
                          <div
                            className="w-full rounded-xl border border-[#2C2C2C] bg-[#161616] overflow-hidden text-left"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMembersOpen((prev) => !prev);
                              }}
                              aria-expanded={membersOpen}
                              className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-[#F5F5F5] hover:bg-[#1E1E1E] transition-colors"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Users className="w-3.5 h-3.5 text-[#F5B800]" />
                                <span>
                                  {allMembers.length === 1
                                    ? 'Participant Details'
                                    : `View Team Members (${allMembers.length})`}
                                </span>
                              </span>
                              <ChevronDown
                                className={`w-4 h-4 text-[#A8A8A8] transition-transform duration-200 ${
                                  membersOpen ? 'rotate-180 text-[#F5B800]' : ''
                                }`}
                              />
                            </button>

                            <AnimatePresence initial={false}>
                              {membersOpen && (
                                <motion.div
                                  key="expanded-members-dropdown"
                                  initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                  className="overflow-hidden"
                                >
                                  <ul className="border-t border-[#2C2C2C] divide-y divide-[#2C2C2C]/60">
                                    {allMembers.map((member, idx) => {
                                      const meta = [
                                        member.phone,
                                        member.department,
                                        member.yearOfStudy === 'PG'
                                          ? 'Postgraduate'
                                          : member.yearOfStudy,
                                        member.college,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ');
                                      return (
                                        <li
                                          key={`${member.name}-${idx}`}
                                          className="px-3.5 py-2 bg-[#0A0A0A]/60 space-y-0.5"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#F5B800] shrink-0">
                                                #{idx + 1}
                                                {member.isLead ? ' Lead' : ''}
                                              </span>
                                              <p className="text-xs font-semibold text-[#F5F5F5] truncate">
                                                {member.name}
                                              </p>
                                            </div>
                                            {member.gender && (
                                              <span className="font-mono-tech text-[9px] px-1.5 py-0.5 rounded border border-[#2C2C2C] bg-[#161616] text-[#A8A8A8] shrink-0">
                                                {member.gender}
                                              </span>
                                            )}
                                          </div>
                                          {meta && (
                                            <p className="text-[11px] text-[#A8A8A8] leading-snug">
                                              {meta}
                                            </p>
                                          )}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Action Bar below Expanded Card */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: 4 }}
              transition={{ duration: 0.22, delay: prefersReduced ? 0 : 0.22 }}
              className="flex flex-wrap items-center justify-center gap-2.5"
            >
              {canEdit && onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#F5B800]/50 bg-[#F5B800]/10 text-xs font-semibold text-[#FFD54A] hover:bg-[#F5B800]/20 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Team</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowBack((prev) => !prev)}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#FFD54A] transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{showBack ? 'Flip to Front' : 'Show QR Code'}</span>
              </button>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close pass"
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
