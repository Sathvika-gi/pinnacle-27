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
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ALLOWED_GENDERS,
  ALLOWED_YEARS_OF_STUDY,
  sanitizePhoneInput,
  validateCollegeName,
  validateDepartment,
  validateGender,
  validatePersonName,
  validatePhone,
  validateYearOfStudy,
} from '../utils/validation';
import type { Gender, ParticipantProfile } from '../types';
import {
  CollegeSelect,
  OTHER_COLLEGE_OPTION,
  isListedCollege,
} from './CollegeSelect';
import {
  DepartmentSelect,
  OTHER_DEPARTMENT_OPTION,
  isListedDepartment,
} from './DepartmentSelect';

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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [displayName, setDisplayName] = useState('');
  const [college, setCollege] = useState('');
  const [customCollege, setCustomCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [customDepartment, setCustomDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [gender, setGender] = useState('');

  const showProfileForm = Boolean(user);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setFieldErrors({});
    setTouched({});
    setSigningIn(false);
    setSaving(false);

    if (user) {
      setDisplayName(profile?.displayName || user.displayName || '');
      const initialCollege = profile?.college || '';
      if (initialCollege && !isListedCollege(initialCollege)) {
        setCollege(OTHER_COLLEGE_OPTION);
        setCustomCollege(initialCollege);
      } else {
        setCollege(initialCollege);
        setCustomCollege('');
      }
      const initialDepartment = profile?.department || '';
      if (initialDepartment && !isListedDepartment(initialDepartment)) {
        setDepartment(OTHER_DEPARTMENT_OPTION);
        setCustomDepartment(initialDepartment);
      } else {
        setDepartment(initialDepartment);
        setCustomDepartment('');
      }
      setPhone(profile?.phone || '');
      setYearOfStudy(profile?.yearOfStudy || '');
      setGender(profile?.gender || '');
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
      const loadedCollege = loadedProfile?.college || '';
      if (loadedCollege && !isListedCollege(loadedCollege)) {
        setCollege(OTHER_COLLEGE_OPTION);
        setCustomCollege(loadedCollege);
      } else {
        setCollege(loadedCollege);
        setCustomCollege('');
      }
      const loadedDepartment = loadedProfile?.department || '';
      if (loadedDepartment && !isListedDepartment(loadedDepartment)) {
        setDepartment(OTHER_DEPARTMENT_OPTION);
        setCustomDepartment(loadedDepartment);
      } else {
        setDepartment(loadedDepartment);
        setCustomDepartment('');
      }
      setPhone(loadedProfile?.phone || '');
      setYearOfStudy(loadedProfile?.yearOfStudy || '');
      setGender(loadedProfile?.gender || '');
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

  const validateProfileField = (key: string, value: string): string | null => {
    if (key === 'displayName') return validatePersonName(value, 'Full name');
    if (key === 'college') {
      return value === OTHER_COLLEGE_OPTION ? null : validateCollegeName(value);
    }
    if (key === 'customCollege') {
      return college === OTHER_COLLEGE_OPTION ? validateCollegeName(value) : null;
    }
    if (key === 'department') {
      return value === OTHER_DEPARTMENT_OPTION ? null : validateDepartment(value);
    }
    if (key === 'customDepartment') {
      return department === OTHER_DEPARTMENT_OPTION ? validateDepartment(value) : null;
    }
    if (key === 'phone') return validatePhone(value);
    if (key === 'yearOfStudy') return validateYearOfStudy(value);
    if (key === 'gender') return validateGender(value);
    return null;
  };

  const updateFieldError = (key: string, value: string, forceTouch = false) => {
    const isTouched = forceTouch || Boolean(touched[key]);
    if (forceTouch && !touched[key]) {
      setTouched((prev) => ({ ...prev, [key]: true }));
    }
    if (!isTouched) return;
    const err = validateProfileField(key, value);
    setFieldErrors((prev) => {
      if (!err) {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: err };
    });
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;

    const errors: Record<string, string> = {};
    const check = (key: string, value: string) => {
      const err = validateProfileField(key, value);
      if (err) errors[key] = err;
    };
    check('displayName', displayName);
    if (college === OTHER_COLLEGE_OPTION) {
      check('customCollege', customCollege);
    } else {
      check('college', college);
    }
    if (department === OTHER_DEPARTMENT_OPTION) {
      check('customDepartment', customDepartment);
    } else {
      check('department', department);
    }
    check('phone', phone);
    check('yearOfStudy', yearOfStudy);
    check('gender', gender);

    if (Object.keys(errors).length > 0) {
      setTouched({
        displayName: true,
        college: true,
        customCollege: true,
        department: true,
        customDepartment: true,
        phone: true,
        yearOfStudy: true,
        gender: true,
      });
      setFieldErrors(errors);
      setErrorMsg(Object.values(errors)[0]);
      return;
    }

    setFieldErrors({});
    setErrorMsg(null);
    setSaving(true);
    try {
      const saved = await saveProfile({
        displayName: displayName.trim(),
        college:
          college === OTHER_COLLEGE_OPTION ? customCollege.trim() : college.trim(),
        phone: phone.trim(),
        yearOfStudy,
        gender: gender as Gender,
        department:
          department === OTHER_DEPARTMENT_OPTION
            ? customDepartment.trim()
            : department.trim(),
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

  const baseInputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:outline-none transition-colors';
  const getInputClass = (fieldKey: string) =>
    `${baseInputClass} ${
      fieldErrors[fieldKey]
        ? 'border-red-500/80 focus:border-red-400'
        : 'border-[#2C2C2C] focus:border-[#F5B800]'
    }`;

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
                      maxLength={80}
                      autoComplete="off"
                      value={displayName}
                      onChange={(e) => {
                        setDisplayName(e.target.value);
                        updateFieldError('displayName', e.target.value);
                      }}
                      onBlur={() => updateFieldError('displayName', displayName, true)}
                      aria-invalid={Boolean(fieldErrors.displayName)}
                      aria-describedby={fieldErrors.displayName ? 'profile-name-error' : undefined}
                      placeholder="Your full name"
                      className={getInputClass('displayName')}
                    />
                    {fieldErrors.displayName && (
                      <p id="profile-name-error" className="text-[11px] text-red-400">
                        {fieldErrors.displayName}
                      </p>
                    )}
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
                    <CollegeSelect
                      id="profile-college"
                      value={college}
                      onChange={(val) => {
                        setCollege(val);
                        if (val === OTHER_COLLEGE_OPTION) {
                          setFieldErrors((prev) => {
                            if (!('college' in prev)) return prev;
                            const next = { ...prev };
                            delete next.college;
                            return next;
                          });
                        } else {
                          setCustomCollege('');
                          setFieldErrors((prev) => {
                            if (!('customCollege' in prev)) return prev;
                            const next = { ...prev };
                            delete next.customCollege;
                            return next;
                          });
                          updateFieldError('college', val);
                        }
                      }}
                      onBlur={() => {
                        if (college !== OTHER_COLLEGE_OPTION) {
                          updateFieldError('college', college, true);
                        }
                      }}
                      hasError={Boolean(fieldErrors.college)}
                      ariaDescribedBy={fieldErrors.college ? 'profile-college-error' : undefined}
                      placeholder="Search or type college name"
                      className={getInputClass('college')}
                    />
                    {fieldErrors.college && (
                      <p id="profile-college-error" className="text-[11px] text-red-400">
                        {fieldErrors.college}
                      </p>
                    )}
                  </div>

                  <AnimatePresence initial={false}>
                    {college === OTHER_COLLEGE_OPTION && (
                      <motion.div
                        key="profile-custom-college-field"
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-1.5 pt-0.5 pb-1">
                          <label
                            htmlFor="profile-custom-college"
                            className="block font-mono-tech text-xs uppercase tracking-wider text-[#F5B800]"
                          >
                            Enter Your College Name *
                          </label>
                          <input
                            id="profile-custom-college"
                            type="text"
                            required
                            maxLength={120}
                            autoComplete="off"
                            value={customCollege}
                            onChange={(e) => {
                              setCustomCollege(e.target.value);
                              updateFieldError('customCollege', e.target.value);
                            }}
                            onBlur={() =>
                              updateFieldError('customCollege', customCollege, true)
                            }
                            aria-invalid={Boolean(fieldErrors.customCollege)}
                            aria-describedby={
                              fieldErrors.customCollege
                                ? 'profile-custom-college-error'
                                : undefined
                            }
                            placeholder="Type your institution name"
                            className={getInputClass('customCollege')}
                          />
                          {fieldErrors.customCollege && (
                            <p
                              id="profile-custom-college-error"
                              className="text-[11px] text-red-400"
                            >
                              {fieldErrors.customCollege}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-department"
                      className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#F5B800]" />
                        Department *
                      </span>
                    </label>
                    <DepartmentSelect
                      id="profile-department"
                      value={department}
                      onChange={(val) => {
                        setDepartment(val);
                        if (val === OTHER_DEPARTMENT_OPTION) {
                          setFieldErrors((prev) => {
                            if (!('department' in prev)) return prev;
                            const next = { ...prev };
                            delete next.department;
                            return next;
                          });
                        } else {
                          setCustomDepartment('');
                          setFieldErrors((prev) => {
                            if (!('customDepartment' in prev)) return prev;
                            const next = { ...prev };
                            delete next.customDepartment;
                            return next;
                          });
                          updateFieldError('department', val);
                        }
                      }}
                      onBlur={() => {
                        if (department !== OTHER_DEPARTMENT_OPTION) {
                          updateFieldError('department', department, true);
                        }
                      }}
                      hasError={Boolean(fieldErrors.department)}
                      ariaDescribedBy={
                        fieldErrors.department ? 'profile-department-error' : undefined
                      }
                      placeholder="Search or select department"
                      className={getInputClass('department')}
                    />
                    {fieldErrors.department && (
                      <p id="profile-department-error" className="text-[11px] text-red-400">
                        {fieldErrors.department}
                      </p>
                    )}
                  </div>

                  <AnimatePresence initial={false}>
                    {department === OTHER_DEPARTMENT_OPTION && (
                      <motion.div
                        key="profile-custom-department-field"
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-1.5 pt-0.5 pb-1">
                          <label
                            htmlFor="profile-custom-department"
                            className="block font-mono-tech text-xs uppercase tracking-wider text-[#F5B800]"
                          >
                            Enter Your Department *
                          </label>
                          <input
                            id="profile-custom-department"
                            type="text"
                            required
                            maxLength={80}
                            autoComplete="off"
                            value={customDepartment}
                            onChange={(e) => {
                              setCustomDepartment(e.target.value);
                              updateFieldError('customDepartment', e.target.value);
                            }}
                            onBlur={() =>
                              updateFieldError('customDepartment', customDepartment, true)
                            }
                            aria-invalid={Boolean(fieldErrors.customDepartment)}
                            aria-describedby={
                              fieldErrors.customDepartment
                                ? 'profile-custom-department-error'
                                : undefined
                            }
                            placeholder="Type your department name"
                            className={getInputClass('customDepartment')}
                          />
                          {fieldErrors.customDepartment && (
                            <p
                              id="profile-custom-department-error"
                              className="text-[11px] text-red-400"
                            >
                              {fieldErrors.customDepartment}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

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
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        maxLength={10}
                        autoComplete="off"
                        required
                        value={phone}
                        onChange={(e) => {
                          const digits = sanitizePhoneInput(e.target.value);
                          setPhone(digits);
                          updateFieldError('phone', digits);
                        }}
                        onBlur={() => updateFieldError('phone', phone, true)}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={fieldErrors.phone ? 'profile-phone-error' : undefined}
                        placeholder="10-digit mobile"
                        className={getInputClass('phone')}
                      />
                      {fieldErrors.phone && (
                        <p id="profile-phone-error" className="text-[11px] text-red-400">
                          {fieldErrors.phone}
                        </p>
                      )}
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
                        onChange={(e) => {
                          setYearOfStudy(e.target.value);
                          updateFieldError('yearOfStudy', e.target.value);
                        }}
                        onBlur={() => updateFieldError('yearOfStudy', yearOfStudy, true)}
                        aria-invalid={Boolean(fieldErrors.yearOfStudy)}
                        aria-describedby={fieldErrors.yearOfStudy ? 'profile-year-error' : undefined}
                        className={`${getInputClass('yearOfStudy')} ${
                          !yearOfStudy ? 'text-[#A8A8A8]/70' : ''
                        }`}
                      >
                        <option value="" disabled>
                          Select year
                        </option>
                        {ALLOWED_YEARS_OF_STUDY.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr === 'PG' ? 'Postgraduate' : yr}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.yearOfStudy && (
                        <p id="profile-year-error" className="text-[11px] text-red-400">
                          {fieldErrors.yearOfStudy}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-gender"
                      className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                    >
                      Gender *
                    </label>
                    <select
                      id="profile-gender"
                      required
                      value={gender}
                      onChange={(e) => {
                        setGender(e.target.value);
                        updateFieldError('gender', e.target.value);
                      }}
                      onBlur={() => updateFieldError('gender', gender, true)}
                      aria-invalid={Boolean(fieldErrors.gender)}
                      aria-describedby={fieldErrors.gender ? 'profile-gender-error' : undefined}
                      className={`${getInputClass('gender')} ${
                        !gender ? 'text-[#A8A8A8]/70' : ''
                      }`}
                    >
                      <option value="" disabled>
                        Select gender
                      </option>
                      {ALLOWED_GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.gender && (
                      <p id="profile-gender-error" className="text-[11px] text-red-400">
                        {fieldErrors.gender}
                      </p>
                    )}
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
