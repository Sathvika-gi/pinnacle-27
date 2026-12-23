import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  UserCircle2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getEventScheduleOverrides,
  getParticipantRegistrations,
} from '../services/participants';
import { ALL_EVENTS } from '../data/events';
import { MagneticButton } from './MagneticButton';
import type { EventScheduleOverride, ParticipantRegistration } from '../types';

interface DashboardPageProps {
  onExploreEvents: () => void;
  onGoHome: () => void;
  onOpenLogin: () => void;
  onEditProfile: () => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function DashboardPage({
  onExploreEvents,
  onGoHome,
  onOpenLogin,
  onEditProfile,
  onToast,
}: DashboardPageProps) {
  const prefersReduced = useReducedMotion();
  const { user, profile, loading: authLoading, profileComplete, logout } = useAuth();

  const [registrations, setRegistrations] = useState<ParticipantRegistration[]>([]);
  const [schedules, setSchedules] = useState<Record<string, EventScheduleOverride>>({});
  const [loadingData, setLoadingData] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboardData = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      setErrorMsg(null);
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoadingData(true);
      }
      try {
        const [regs, scheds] = await Promise.all([
          getParticipantRegistrations(user.uid, user.email),
          getEventScheduleOverrides(),
        ]);
        setRegistrations(regs);
        setSchedules(scheds);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Could not load your registered events.'
        );
      } finally {
        setLoadingData(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (user) {
      void loadDashboardData(false);
    } else {
      setRegistrations([]);
    }
  }, [user, loadDashboardData]);

  const handleLogout = async () => {
    try {
      await logout();
      onToast('info', 'Signed out', 'You have been logged out of your account.');
      onGoHome();
    } catch {
      onToast('error', 'Logout failed', 'Please try again.');
    }
  };

  // Unauthenticated state — styled like the homepage hero
  if (!authLoading && !user) {
    return (
      <section className="relative min-h-[100dvh] flex items-center justify-center pt-24 pb-24 overflow-hidden bg-[#0A0A0A]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-tech-grid opacity-55 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 right-[-10%] w-[520px] h-[520px] rounded-full pointer-events-none animate-ambient-drift"
          style={{
            background:
              'radial-gradient(circle, rgba(245,184,0,0.2) 0%, rgba(255,213,74,0.05) 45%, transparent 72%)',
          }}
        />
        <div className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <p className="font-mono-tech text-xs tracking-[0.22em] uppercase text-[#F5B800]">
            Participant Dashboard
          </p>
          <h1 className="font-tech text-3xl sm:text-5xl font-extrabold tracking-[0.06em] text-[#F5F5F5]">
            MY <span className="text-gold-gradient">PINNACLE&apos;27</span>
          </h1>
          <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
            Sign in with your Google account to view the events you have registered for,
            along with live venue and timing updates.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <MagneticButton
              variant="primary"
              onClick={onOpenLogin}
              className="w-full sm:w-auto min-h-[48px] px-7 text-xs sm:text-sm"
            >
              <span>Login with Google</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
            <MagneticButton
              variant="secondary"
              onClick={onGoHome}
              className="w-full sm:w-auto min-h-[48px] px-7 text-xs sm:text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </MagneticButton>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#0A0A0A] overflow-hidden pb-24">
      {/* Homepage-matching Technical Grid & Ambient Stage Beams */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-tech-grid opacity-50 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-24 right-[-12%] w-[420px] h-[420px] sm:w-[640px] sm:h-[640px] rounded-full pointer-events-none animate-ambient-drift"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,0,0.2) 0%, rgba(255,213,74,0.05) 45%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute top-[420px] -left-24 w-[360px] h-[360px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,0,0.1) 0%, transparent 68%)',
        }}
      />

      {/* Dashboard Hero Header */}
      <section className="relative z-10 pt-24 sm:pt-32 pb-10 sm:pb-14 border-b border-[#2C2C2C]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              <p className="font-mono-tech text-xs tracking-[0.22em] uppercase text-[#F5B800]">
                Participant Dashboard · PINNACLE&apos;27
              </p>

              <div className="flex items-center gap-4">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile?.displayName || user.displayName || 'Participant'}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-[#F5B800]/60 shadow-[0_0_24px_rgba(245,184,0,0.22)] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#161616] border border-[#F5B800]/50 flex items-center justify-center text-[#F5B800] shrink-0">
                    <UserCircle2 className="w-8 h-8" />
                  </div>
                )}
                <div>
                  <h1
                    className="font-tech font-extrabold tracking-[0.04em] text-[#F5F5F5] leading-tight"
                    style={{ fontSize: 'clamp(1.6rem, 4.2vw, 3rem)' }}
                  >
                    WELCOME,{' '}
                    <span className="text-gold-gradient uppercase">
                      {(profile?.displayName || user?.displayName || 'PARTICIPANT').split(' ')[0]}
                    </span>
                  </h1>
                  <p className="text-xs sm:text-sm text-[#A8A8A8] mt-1">
                    Track your registered events, venues, and timings all in one place.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Hero Actions */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex flex-wrap items-center gap-3"
            >
              <MagneticButton
                variant="primary"
                onClick={onExploreEvents}
                className="min-h-[44px] px-5 text-xs sm:text-sm"
              >
                <span>Register Events</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
              <button
                type="button"
                onClick={onEditProfile}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2C2C2C] bg-[#161616]/90 text-[#F5F5F5] text-xs font-semibold tracking-wider uppercase hover:border-[#F5B800] hover:text-[#F5B800] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8] text-xs font-semibold tracking-wider uppercase hover:border-red-500/60 hover:text-red-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </motion.div>
          </div>

          {/* Profile Info Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
            <div className="rounded-xl border border-[#2C2C2C] bg-[#161616]/85 backdrop-blur-sm p-4 flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#F5B800] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#A8A8A8]">
                  Email ID
                </p>
                <p className="text-sm text-[#F5F5F5] truncate mt-0.5">
                  {profile?.email || user?.email || '—'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#2C2C2C] bg-[#161616]/85 backdrop-blur-sm p-4 flex items-start gap-3">
              <GraduationCap className="w-4 h-4 text-[#F5B800] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#A8A8A8]">
                  College
                </p>
                <p className="text-sm text-[#F5F5F5] truncate mt-0.5">
                  {profile?.college || 'Not added yet'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#2C2C2C] bg-[#161616]/85 backdrop-blur-sm p-4 flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#F5B800] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#A8A8A8]">
                  Phone Number
                </p>
                <p className="text-sm text-[#F5F5F5] truncate mt-0.5 tabular-nums">
                  {profile?.phone || 'Not added yet'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#2C2C2C] bg-[#161616]/85 backdrop-blur-sm p-4 flex items-start gap-3">
              <CalendarClock className="w-4 h-4 text-[#F5B800] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#A8A8A8]">
                  Year of Study
                </p>
                <p className="text-sm text-[#F5F5F5] truncate mt-0.5">
                  {profile?.yearOfStudy || 'Not added yet'}
                </p>
              </div>
            </div>
          </div>

          {!profileComplete && (
            <div className="rounded-xl border border-[#F5B800]/50 bg-[#F5B800]/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#F5F5F5]">
                Complete your college, phone number, and year of study before registering for events.
              </p>
              <button
                type="button"
                onClick={onEditProfile}
                className="shrink-0 min-h-[40px] px-4 py-2 rounded-lg bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
              >
                Complete Profile
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Registered Events Section */}
      <section className="relative z-10 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]">
                Your Events
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F5F5] mt-1">
                Registered Events{' '}
                <span className="font-mono-tech text-base sm:text-lg font-medium text-[#A8A8A8]">
                  ({registrations.length})
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void loadDashboardData(true)}
                disabled={refreshing || loadingData}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2C2C2C] bg-[#161616] text-[#F5F5F5] text-xs font-mono-tech uppercase tracking-wider hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2C2C2C] bg-[#0A0A0A] text-[#A8A8A8] text-xs font-mono-tech uppercase tracking-wider hover:border-[#F5B800] hover:text-[#F5F5F5] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-300">
              {errorMsg}
            </div>
          )}

          {loadingData || authLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#A8A8A8]">
              <Loader2 className="w-7 h-7 animate-spin text-[#F5B800]" />
              <p className="font-mono-tech text-xs uppercase tracking-widest">
                Loading your events...
              </p>
            </div>
          ) : registrations.length === 0 ? (
            <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616]/85 p-8 sm:p-14 text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#F5B800]/12 border border-[#F5B800]/40 flex items-center justify-center text-[#F5B800]">
                <CalendarClock className="w-7 h-7" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F5F5F5]">
                  No Events Registered Yet
                </h3>
                <p className="text-sm text-[#A8A8A8] leading-relaxed">
                  Explore our technical, fiesta, title, and online events to register.
                  Once you register, every event along with its venue and time will appear
                  right here.
                </p>
              </div>
              <MagneticButton
                variant="primary"
                onClick={onExploreEvents}
                className="min-h-[48px] px-7 text-xs sm:text-sm"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {registrations.map((reg, idx) => {
                const eventMeta = ALL_EVENTS.find((e) => e.id === reg.eventId);
                const override = schedules[reg.eventId];
                const venue = override?.venue || 'To be announced';
                const time = override?.time || 'To be announced';
                const isUpdated = Boolean(override?.venue || override?.time);

                return (
                  <motion.article
                    key={reg.id}
                    initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: Math.min(idx * 0.05, 0.3),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group relative rounded-2xl border border-[#2C2C2C] bg-[#161616]/90 p-5 sm:p-6 flex flex-col gap-5 hover:border-[#F5B800]/60 transition-colors shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-block font-mono-tech text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-full bg-[#F5B800]/12 border border-[#F5B800]/30 text-[#F5B800]">
                          {reg.category}
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#F5F5F5] pt-1">
                          {reg.eventName}
                        </h3>
                        <p className="font-mono-tech text-[11px] text-[#A8A8A8]">
                          Ref: <span className="text-[#F5F5F5]">{reg.id}</span>
                        </p>
                      </div>

                      {reg.verified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono-tech uppercase tracking-wider shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A0A0A] border border-[#2C2C2C] text-[#A8A8A8] text-[11px] font-mono-tech uppercase tracking-wider shrink-0">
                          <span>Registered</span>
                        </span>
                      )}
                    </div>

                    {/* Venue & Time Block */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A]/90 p-3.5">
                      <div className="flex items-start gap-2.5">
                        <MapPin
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            override?.venue ? 'text-[#F5B800]' : 'text-[#A8A8A8]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                            Venue
                          </p>
                          <p
                            className={`text-sm mt-0.5 ${
                              override?.venue
                                ? 'text-[#F5F5F5] font-medium'
                                : 'text-[#A8A8A8] italic'
                            }`}
                          >
                            {venue}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Clock
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            override?.time ? 'text-[#F5B800]' : 'text-[#A8A8A8]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                            Time
                          </p>
                          <p
                            className={`text-sm mt-0.5 ${
                              override?.time
                                ? 'text-[#F5F5F5] font-medium'
                                : 'text-[#A8A8A8] italic'
                            }`}
                          >
                            {override?.date ? `${override.date} · ` : ''}
                            {time}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Team / Registration Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A8A8] border-t border-[#2C2C2C]/80 pt-3.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="w-3.5 h-3.5 text-[#F5B800] shrink-0" />
                        <span className="truncate">
                          {reg.teamName
                            ? `Team: ${reg.teamName}`
                            : `Participant: ${reg.leadName}`}
                        </span>
                      </div>
                      {eventMeta && (
                        <span className="font-mono-tech text-[11px] text-[#A8A8A8] shrink-0">
                          {eventMeta.feeLabel}
                        </span>
                      )}
                    </div>

                    {reg.members && reg.members.length > 0 && (
                      <p className="text-xs text-[#A8A8A8] -mt-2">
                        Members: {[reg.leadName, ...reg.members].join(', ')}
                      </p>
                    )}

                    {!isUpdated && (
                      <p className="font-mono-tech text-[10px] text-[#A8A8A8]/80 uppercase tracking-wider">
                        Venue and time will update automatically once finalized
                      </p>
                    )}
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
