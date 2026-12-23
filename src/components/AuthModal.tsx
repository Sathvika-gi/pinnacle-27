import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UserCircle2,
  GraduationCap,
  Phone,
  Mail,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ParticipantProfile } from '../types';

export type AuthModalMode = 'login' | 'register' | 'edit-profile';

interface AuthModalProps {
  open: boolean;
  mode: AuthModalMode;
  pendingEventName?: string | null;
  onClose: () => void;
  onComplete: (profile: ParticipantProfile) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/configuration-not-found' || code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled yet in Firebase Authentication. Enable the Google provider in Firebase Console.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Authentication settings yet.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Could not sign in with Google. Please try again.';
}

export function AuthModal({
  open,
  mode,
  pendingEventName,
  onClose,
  onComplete,
  onToast,
}: AuthModalProps) {
  const prefersReduced = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const { user, profile, signInGoogle, saveProfile } = useAuth();

  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [college, setCollege] = useState('');
  const [phone, setPhone] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('III Year');

  const showProfileForm = Boolean(user);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSigningIn(false);
    setSaving(false);

    if (user) {
      setDisplayName(profile?.displayName || user.displayName || '');
      setCollege(profile?.college || '');
      setPhone(profile?.phone || '');
      setYearOfStudy(profile?.yearOfStudy || 'III Year');
    }

    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, user, profile, onClose]);

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setErrorMsg(null);
    setSigningIn(true);
    try {
      const { user: signedInUser, profile: loadedProfile } = await signInGoogle();
      setSigningIn(false);

      if (loadedProfile?.profileComplete && mode !== 'edit-profile') {
        onToast(
          'success',
          `Welcome back, ${loadedProfile.displayName || signedInUser.displayName || 'Participant'}!`,
          pendingEventName
            ? `Continue registering for ${pendingEventName}.`
            : 'Use "Go to Dashboard" in the hero section to view your events.'
        );
        onComplete(loadedProfile);
        return;
      }

      // Pre-fill profile form with Google account details
      setDisplayName(loadedProfile?.displayName || signedInUser.displayName || '');
      setCollege(loadedProfile?.college || '');
      setPhone(loadedProfile?.phone || '');
      setYearOfStudy(loadedProfile?.yearOfStudy || 'III Year');
      onToast(
        'info',
        'Signed in with Google',
        'Please complete your participant details to continue.'
      );
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
      setSigningIn(false);
    }
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;

    if (displayName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (college.trim().length < 2) {
      setErrorMsg('Please enter your college name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setErrorMsg('Please enter a valid phone number.');
      return;
    }
    if (!yearOfStudy) {
      setErrorMsg('Please select your year of study.');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const saved = await saveProfile({
        displayName: displayName.trim(),
        college: college.trim(),
        phone: phone.trim(),
        yearOfStudy,
        department: profile?.department ?? '',
      });
      setSaving(false);
      onToast(
        'success',
        mode === 'edit-profile' ? 'Profile Updated' : 'Account Ready!',
        pendingEventName
          ? `Continue registering for ${pendingEventName}.`
          : 'You can now register for events or open your dashboard.'
      );
      onComplete(saved);
    } catch (err) {
      console.error('[AuthModal] Profile save failed:', err);
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'permission-denied') {
        setErrorMsg(
          'Permission denied when saving your profile. Please check Firestore Security Rules for the "participants" collection.'
        );
      } else {
        setErrorMsg(
          err instanceof Error && err.message
            ? err.message
            : 'Unable to save your profile. Please try again.'
        );
      }
      setSaving(false);
    }
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:outline-none transition-colors';

  const heading = showProfileForm
    ? mode === 'edit-profile'
      ? 'Edit Profile Details'
      : 'Complete Your Profile'
    : mode === 'register'
      ? 'Create Your Account'
      : 'Participant Login';

  const subheading = showProfileForm
    ? 'Add your college, phone number, and year of study to register for events.'
    : pendingEventName
      ? `Sign in with Google before registering for ${pendingEventName}.`
      : 'Sign in with Google to create your participant account and access your dashboard.';

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 28 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-[#2C2C2C] bg-[#161616] shadow-[0_28px_80px_rgba(0,0,0,0.92)] overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[#2C2C2C]" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-3 sm:pt-6 pb-4 border-b border-[#2C2C2C] shrink-0">
              <div>
                <p className="font-mono-tech text-[11px] tracking-[0.18em] uppercase text-[#F5B800]">
                  {showProfileForm ? 'Step 2 of 2 · Profile' : 'PINNACLE’27 · Account'}
                </p>
                <h2
                  id="auth-modal-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#F5F5F5] mt-1"
                >
                  {heading}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#A8A8A8] leading-relaxed">
                  {subheading}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close login modal"
                onClick={onClose}
                className="w-10 h-10 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] flex items-center justify-center text-[#A8A8A8] hover:text-[#F5B800] hover:border-[#F5B800] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-5 sm:px-7 py-6 space-y-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/50 bg-red-950/30 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {!showProfileForm ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 space-y-2.5 text-xs sm:text-sm text-[#A8A8A8]">
                    <div className="flex items-center gap-2.5 text-[#F5F5F5] font-medium">
                      <CheckCircle2 className="w-4 h-4 text-[#F5B800] shrink-0" />
                      <span>Quick one-tap account via Google</span>
                    </div>
                    <p className="leading-relaxed pl-6">
                      Your email ID is fetched automatically from Google. Next, you&apos;ll
                      enter your college, phone number, and year of study.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={signingIn}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#F5F5F5] text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-3 hover:bg-white hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.4)]"
                  >
                    {signingIn ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Connecting to Google...</span>
                      </>
                    ) : (
                      <>
                        <GoogleIcon />
                        <span>Login with Google</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
                  {/* Google Account Summary */}
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C]">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Participant avatar'}
                        className="w-10 h-10 rounded-full object-cover border border-[#F5B800]/40 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#F5B800]/15 border border-[#F5B800]/40 flex items-center justify-center text-[#F5B800] shrink-0">
                        <UserCircle2 className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-mono-tech uppercase tracking-wider text-[#F5B800]">
                        Google Email Verified
                      </p>
                      <p className="text-sm text-[#F5F5F5] truncate flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#A8A8A8] shrink-0" />
                        <span className="truncate">{user?.email}</span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-name"
                      className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-college"
                      className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-[#F5B800]" />
                        College *
                      </span>
                    </label>
                    <input
                      id="profile-college"
                      type="text"
                      required
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="e.g., Easwari Engineering College"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-phone"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#F5B800]" />
                          Phone Number *
                        </span>
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile"
                        className={inputClass}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-year"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Year of Study *
                      </label>
                      <select
                        id="profile-year"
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
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full min-h-[48px] mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] disabled:opacity-60 transition-all"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving Details...</span>
                      </>
                    ) : (
                      <span>
                        {mode === 'edit-profile'
                          ? 'Save Changes'
                          : pendingEventName
                            ? `Save & Continue to ${pendingEventName}`
                            : 'Save Profile Details'}
                      </span>
                    )}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
