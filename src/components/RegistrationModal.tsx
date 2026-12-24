import { useEffect, useRef, useState, FormEvent, ChangeEvent, DragEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  X,
  CheckCircle2,
  Loader2,
  ExternalLink,
  AlertCircle,
  Upload,
  Trash2,
  Plus,
  Copy,
  Pencil,
  Check,
  User,
  Image as ImageIcon,
} from 'lucide-react';
import { BRAND_ASSETS, SYMPOSIUM_CONFIG } from '../config/symposium';
import { useAuth } from '../context/AuthContext';
import {
  getRegistrationSettings,
  submitRegistration,
  updateRegistrationMembers,
  type RegistrationGateStatus,
} from '../services/registrations';
import {
  compressPaymentProofImage,
  formatFileSize,
  type CompressedPaymentProof,
} from '../utils/imageCompression';
import {
  ALLOWED_GENDERS,
  ALLOWED_YEARS_OF_STUDY,
  sanitizePhoneInput,
  validateCollegeName,
  validateDepartment,
  validateEmail,
  validateGender,
  validateInGameId,
  validatePersonName,
  validatePhone,
  validateTeamName,
  validateYearOfStudy,
} from '../utils/validation';
import type {
  Gender,
  ParticipantRegistration,
  SymposiumEvent,
  TeamMemberDetail,
} from '../types';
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

interface TeamMemberDraft {
  id: string;
  name: string;
  phone: string;
  college: string;
  customCollege: string;
  department: string;
  customDepartment: string;
  yearOfStudy: string;
  gender: string;
}

interface SubmittedRegistrationSummary {
  registrationId: string;
  eventName: string;
  categoryLabel: string;
  feeLabel: string;
  teamName?: string;
  leadName: string;
  email: string;
  phone: string;
  college: string;
  department: string;
  yearOfStudy: string;
  badmintonFormat?: 'Singles' | 'Doubles';
  inGameId?: string;
  totalParticipants: number;
  memberNames: string[];
}

interface RegistrationModalProps {
  event: SymposiumEvent | null;
  onClose: () => void;
  onSuccessToast: (title: string, description: string) => void;
  onRegistered?: (eventId: string) => void;
  onGoToDashboard?: () => void;
  editingRegistration?: ParticipantRegistration | null;
  onUpdated?: (updated: ParticipantRegistration) => void;
}

export function RegistrationModal({
  event,
  onClose,
  onSuccessToast,
  onRegistered,
  onGoToDashboard,
  editingRegistration = null,
  onUpdated,
}: RegistrationModalProps) {
  const isEditMode = Boolean(editingRegistration);
  const prefersReduced = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const memberSeqRef = useRef(0);
  const { user, profile } = useAuth();

  onCloseRef.current = onClose;

  const [leadName, setLeadName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [badmintonFormat, setBadmintonFormat] = useState<'Singles' | 'Doubles'>('Singles');
  const [teamMembers, setTeamMembers] = useState<TeamMemberDraft[]>([]);
  const [leaderExpanded, setLeaderExpanded] = useState(false);
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [college, setCollege] = useState('');
  const [customCollege, setCustomCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [customDepartment, setCustomDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inGameId, setInGameId] = useState('');
  const [paymentProof, setPaymentProof] = useState<CompressedPaymentProof | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [compressingProof, setCompressingProof] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] =
    useState<SubmittedRegistrationSummary | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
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
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  useEffect(() => {
    if (!event) return;
    const srcLeadName =
      editingRegistration?.leadName || profile?.displayName || user?.displayName || '';
    const srcCollege = editingRegistration?.college || profile?.college || '';
    const srcDepartment = editingRegistration?.department || profile?.department || '';
    const srcYearOfStudy = editingRegistration?.yearOfStudy || profile?.yearOfStudy || '';
    const srcGender = editingRegistration?.gender || profile?.gender || '';
    const srcEmail = editingRegistration?.email || profile?.email || user?.email || '';
    const srcPhone = editingRegistration?.phone || profile?.phone || '';

    setLeadName(srcLeadName);
    setTeamName(editingRegistration?.teamName || '');
    setBadmintonFormat(
      editingRegistration?.badmintonFormat === 'Doubles' ? 'Doubles' : 'Singles'
    );
    if (srcCollege && !isListedCollege(srcCollege)) {
      setCollege(OTHER_COLLEGE_OPTION);
      setCustomCollege(srcCollege);
    } else {
      setCollege(srcCollege);
      setCustomCollege('');
    }
    if (srcDepartment && !isListedDepartment(srcDepartment)) {
      setDepartment(OTHER_DEPARTMENT_OPTION);
      setCustomDepartment(srcDepartment);
    } else {
      setDepartment(srcDepartment);
      setCustomDepartment('');
    }
    setYearOfStudy(srcYearOfStudy);
    setGender(srcGender);
    setEmail(srcEmail);
    setPhone(srcPhone);
    setLeaderExpanded(false);
    setExpandedMemberId(null);
    setInGameId(editingRegistration?.inGameId || '');
    setPaymentProof(null);
    setProofPreviewUrl(null);
    setCompressingProof(false);
    setDragActive(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setErrorMsg(null);
    setFieldErrors({});
    setTouched({});
    setSubmittedRef(null);
    setSubmittedSummary(null);
    setCopiedRef(false);
    setSubmitting(false);
    setGateStatus({ open: true, pauseMessage: '' });

    let cancelled = false;
    void getRegistrationSettings().then((status) => {
      if (!cancelled) setGateStatus(status);
    });

    if (editingRegistration) {
      let seq = 0;
      const existingMembers: TeamMemberDraft[] =
        editingRegistration.memberDetails && editingRegistration.memberDetails.length > 0
          ? editingRegistration.memberDetails.map((m) => {
              seq += 1;
              const hasListedCollege = !m.college || isListedCollege(m.college);
              const hasListedDept = !m.department || isListedDepartment(m.department);
              return {
                id: String(seq),
                name: m.name || '',
                phone: m.phone || '',
                college: hasListedCollege ? m.college || '' : OTHER_COLLEGE_OPTION,
                customCollege: hasListedCollege ? '' : m.college || '',
                department: hasListedDept ? m.department || '' : OTHER_DEPARTMENT_OPTION,
                customDepartment: hasListedDept ? '' : m.department || '',
                yearOfStudy: m.yearOfStudy || '',
                gender: m.gender || '',
              };
            })
          : (editingRegistration.members ?? []).map((name) => {
              seq += 1;
              return {
                id: String(seq),
                name,
                phone: '',
                college: '',
                customCollege: '',
                department: '',
                customDepartment: '',
                yearOfStudy: '',
                gender: '',
              };
            });
      memberSeqRef.current = seq;
      setTeamMembers(existingMembers);
    } else {
      setTeamMembers([]);
      memberSeqRef.current = 0;
    }

    return () => {
      cancelled = true;
    };
    // Only re-initialize when opening a different event or registration record.
    // Depending on `onClose`, `user`, or `profile` references caused state resets
    // (including wiping `submittedRef`) whenever the parent re-rendered on toast.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.id, editingRegistration?.id]);

  useEffect(() => {
    if (!event) return;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event?.id]);

  const triggerShake = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  };

  const getMemberFieldKey = (
    memberId: string,
    field:
      | 'name'
      | 'phone'
      | 'college'
      | 'customCollege'
      | 'department'
      | 'customDepartment'
      | 'yearOfStudy'
      | 'gender'
  ) => `member_${memberId}_${field}`;

  const clearKeysFromMap = (prev: Record<string, any>, keys: string[]) => {
    let changed = false;
    const next = { ...prev };
    for (const k of keys) {
      if (k in next) {
        delete next[k];
        changed = true;
      }
    }
    return changed ? next : prev;
  };

  const handleAddMember = () => {
    const maxExtra = Math.max(0, effectiveTeamMax - 1);
    if (teamMembers.length >= maxExtra) return;
    memberSeqRef.current += 1;
    const newId = String(memberSeqRef.current);
    setTeamMembers((prev) => [
      ...prev,
      {
        id: newId,
        name: '',
        phone: '',
        college: '',
        customCollege: '',
        department: '',
        customDepartment: '',
        yearOfStudy: '',
        gender: '',
      },
    ]);
    setLeaderExpanded(false);
    setExpandedMemberId(newId);
  };

  const handleRemoveMember = (memberId: string) => {
    setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
    setExpandedMemberId((prev) => (prev === memberId ? null : prev));
    const keysToClear = (
      [
        'name',
        'phone',
        'college',
        'customCollege',
        'department',
        'customDepartment',
        'yearOfStudy',
        'gender',
      ] as const
    ).map((f) => getMemberFieldKey(memberId, f));
    setFieldErrors((prev) => clearKeysFromMap(prev, keysToClear));
    setTouched((prev) => clearKeysFromMap(prev, keysToClear));
  };

  const handleUpdateMember = (
    memberId: string,
    patch: Partial<Omit<TeamMemberDraft, 'id'>>
  ) => {
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, ...patch } : m))
    );
  };

  const handleCopyFromLeader = (memberId: string) => {
    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              college,
              customCollege: college === OTHER_COLLEGE_OPTION ? customCollege : '',
              department,
              customDepartment:
                department === OTHER_DEPARTMENT_OPTION ? customDepartment : '',
              yearOfStudy,
            }
          : m
      )
    );
    const keysToClear = (
      ['college', 'customCollege', 'department', 'customDepartment', 'yearOfStudy'] as const
    ).map((f) => getMemberFieldKey(memberId, f));
    setFieldErrors((prev) => clearKeysFromMap(prev, keysToClear));
  };

  const handleBadmintonFormatChange = (fmt: 'Singles' | 'Doubles') => {
    setBadmintonFormat(fmt);
    const nextMaxExtra = fmt === 'Doubles' ? 1 : 0;
    if (teamMembers.length > nextMaxExtra) {
      const removed = teamMembers.slice(nextMaxExtra);
      setTeamMembers(teamMembers.slice(0, nextMaxExtra));
      const keysToClear = removed.flatMap((m) =>
        (
          [
            'name',
            'phone',
            'college',
            'customCollege',
            'department',
            'customDepartment',
            'yearOfStudy',
            'gender',
          ] as const
        ).map((f) => getMemberFieldKey(m.id, f)
        )
      );
      setFieldErrors((prev) => clearKeysFromMap(prev, keysToClear));
      setTouched((prev) => clearKeysFromMap(prev, keysToClear));
    }
  };

  const validateMemberField = (
    member: TeamMemberDraft,
    field:
      | 'name'
      | 'phone'
      | 'college'
      | 'customCollege'
      | 'department'
      | 'customDepartment'
      | 'yearOfStudy'
      | 'gender',
    value: string,
    index: number
  ): string | null => {
    const label = `Participant ${index + 2}`;
    if (field === 'name') return validatePersonName(value, `${label} name`);
    if (field === 'phone') return validatePhone(value);
    if (field === 'college') {
      return value === OTHER_COLLEGE_OPTION ? null : validateCollegeName(value);
    }
    if (field === 'customCollege') {
      return member.college === OTHER_COLLEGE_OPTION ? validateCollegeName(value) : null;
    }
    if (field === 'department') {
      return value === OTHER_DEPARTMENT_OPTION ? null : validateDepartment(value);
    }
    if (field === 'customDepartment') {
      return member.department === OTHER_DEPARTMENT_OPTION
        ? validateDepartment(value)
        : null;
    }
    if (field === 'yearOfStudy') return validateYearOfStudy(value);
    if (field === 'gender') return validateGender(value);
    return null;
  };

  const updateMemberFieldError = (
    memberId: string,
    field:
      | 'name'
      | 'phone'
      | 'college'
      | 'customCollege'
      | 'department'
      | 'customDepartment'
      | 'yearOfStudy'
      | 'gender',
    value: string,
    forceTouch = false,
    collegeOverride?: string,
    departmentOverride?: string
  ) => {
    const key = getMemberFieldKey(memberId, field);
    const isTouched = forceTouch || Boolean(touched[key]);
    if (forceTouch && !touched[key]) {
      setTouched((prev) => ({ ...prev, [key]: true }));
    }
    if (!isTouched) return;
    const idx = teamMembers.findIndex((m) => m.id === memberId);
    if (idx === -1) return;
    const member = {
      ...teamMembers[idx],
      ...(collegeOverride !== undefined ? { college: collegeOverride } : {}),
      ...(departmentOverride !== undefined ? { department: departmentOverride } : {}),
    };
    const err = validateMemberField(member, field, value, idx);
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

  const validateSingleField = (
    key: string,
    value: string,
    overrideEvent = event,
    overrideTeamMax = effectiveTeamMax
  ): string | null => {
    if (!overrideEvent) return null;
    if (key === 'leadName') {
      return validatePersonName(
        value,
        overrideTeamMax > 1 ? 'Team lead name' : 'Participant name'
      );
    }
    if (key === 'teamName') {
      return overrideTeamMax > 1 ? validateTeamName(value) : null;
    }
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
    if (key === 'yearOfStudy') return validateYearOfStudy(value);
    if (key === 'gender') return validateGender(value);
    if (key === 'email') return validateEmail(value);
    if (key === 'phone') return validatePhone(value);
    if (key === 'inGameId') {
      return overrideEvent.requiresInGameId ? validateInGameId(value) : null;
    }
    return null;
  };

  const updateFieldError = (key: string, value: string, forceTouch = false) => {
    const isTouched = forceTouch || Boolean(touched[key]);
    if (forceTouch && !touched[key]) {
      setTouched((prev) => ({ ...prev, [key]: true }));
    }
    if (!isTouched) return;
    const err = validateSingleField(key, value);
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

  const clearPaymentProof = () => {
    setPaymentProof(null);
    setProofPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setTouched((prev) => ({ ...prev, paymentProof: true }));
    setFieldErrors((prev) => ({
      ...prev,
      paymentProof: 'Please attach a proof of payment screenshot (e.g., UPI screenshot).',
    }));
  };

  const handlePaymentProofFile = async (file: File | null | undefined) => {
    if (!file) return;
    setTouched((prev) => ({ ...prev, paymentProof: true }));
    setCompressingProof(true);
    setFieldErrors((prev) => {
      if (!('paymentProof' in prev)) return prev;
      const next = { ...prev };
      delete next.paymentProof;
      return next;
    });
    setErrorMsg(null);

    try {
      const compressed = await compressPaymentProofImage(file);
      const previewUrl = URL.createObjectURL(compressed.blob);
      setPaymentProof(compressed);
      setProofPreviewUrl(previewUrl);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not process the payment screenshot.';
      setPaymentProof(null);
      setProofPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFieldErrors((prev) => ({ ...prev, paymentProof: message }));
      triggerShake(message);
    } finally {
      setCompressingProof(false);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handlePaymentProofFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    void handlePaymentProofFile(file);
  };

  const validateAllFields = (): Record<string, string> => {
    if (!event) return {};
    const errors: Record<string, string> = {};

    const add = (key: string, value: string) => {
      const err = validateSingleField(key, value);
      if (err) errors[key] = err;
    };

    add('leadName', leadName);
    if (effectiveTeamMax > 1) {
      add('teamName', teamName);
      const maxExtra = Math.max(0, effectiveTeamMax - 1);
      teamMembers.slice(0, maxExtra).forEach((member, idx) => {
        const checkMember = (
          field:
            | 'name'
            | 'phone'
            | 'college'
            | 'customCollege'
            | 'department'
            | 'customDepartment'
            | 'yearOfStudy'
            | 'gender',
          val: string
        ) => {
          const err = validateMemberField(member, field, val, idx);
          if (err) errors[getMemberFieldKey(member.id, field)] = err;
        };
        checkMember('name', member.name);
        checkMember('phone', member.phone);
        if (member.college === OTHER_COLLEGE_OPTION) {
          checkMember('customCollege', member.customCollege);
        } else {
          checkMember('college', member.college);
        }
        if (member.department === OTHER_DEPARTMENT_OPTION) {
          checkMember('customDepartment', member.customDepartment);
        } else {
          checkMember('department', member.department);
        }
        checkMember('yearOfStudy', member.yearOfStudy);
        checkMember('gender', member.gender);
      });
    }
    if (college === OTHER_COLLEGE_OPTION) {
      add('customCollege', customCollege);
    } else {
      add('college', college);
    }
    if (department === OTHER_DEPARTMENT_OPTION) {
      add('customDepartment', customDepartment);
    } else {
      add('department', department);
    }
    add('yearOfStudy', yearOfStudy);
    add('gender', gender);
    add('email', email);
    add('phone', phone);
    if (event.requiresInGameId) {
      add('inGameId', inGameId);
    }
    if (!isEditMode && !paymentProof) {
      errors.paymentProof =
        'Please attach a proof of payment screenshot (e.g., UPI screenshot).';
    }

    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || submitting) return;
    if (!isEditMode && compressingProof) {
      triggerShake('Please wait for your payment screenshot to finish compressing.');
      return;
    }

    const errors = validateAllFields();
    if (isEditMode) {
      // Leader details are immutable during team-member edits
      for (const k of [
        'leadName',
        'college',
        'customCollege',
        'department',
        'customDepartment',
        'yearOfStudy',
        'gender',
        'email',
        'phone',
        'inGameId',
        'paymentProof',
      ]) {
        delete errors[k];
      }
    }
    const maxExtra = Math.max(0, effectiveTeamMax - 1);
    const activeMemberDetails: TeamMemberDetail[] = teamMembers
      .slice(0, maxExtra)
      .map((member) => ({
        name: member.name.trim(),
        phone: member.phone.trim(),
        college:
          member.college === OTHER_COLLEGE_OPTION
            ? member.customCollege.trim()
            : member.college.trim(),
        department:
          member.department === OTHER_DEPARTMENT_OPTION
            ? member.customDepartment.trim()
            : member.department.trim(),
        yearOfStudy: member.yearOfStudy,
        gender: member.gender as Gender,
      }));

    if (Object.keys(errors).length > 0 || (!isEditMode && !paymentProof)) {
      const allTouched: Record<string, boolean> = {};
      for (const k of Object.keys(errors)) allTouched[k] = true;
      setTouched((prev) => ({ ...prev, ...allTouched }));
      setFieldErrors(errors);
      const leaderErrorKeys = [
        'leadName',
        'college',
        'customCollege',
        'department',
        'customDepartment',
        'yearOfStudy',
        'gender',
        'email',
        'phone',
      ];
      if (!isEditMode && leaderErrorKeys.some((k) => k in errors)) {
        setLeaderExpanded(true);
      } else {
        const firstBadMember = teamMembers.find((m) =>
          (
            [
              'name',
              'phone',
              'college',
              'customCollege',
              'department',
              'customDepartment',
              'yearOfStudy',
              'gender',
            ] as const
          ).some((f) => getMemberFieldKey(m.id, f) in errors)
        );
        if (firstBadMember) setExpandedMemberId(firstBadMember.id);
      }
      const firstError = Object.values(errors)[0];
      triggerShake(firstError);
      return;
    }

    setFieldErrors({});
    setErrorMsg(null);
    setSubmitting(true);

    if (isEditMode && editingRegistration) {
      try {
        const res = await updateRegistrationMembers({
          registrationId: editingRegistration.id,
          teamName: effectiveTeamMax > 1 ? teamName.trim() : undefined,
          memberDetails: activeMemberDetails,
          maxMembers: effectiveTeamMax,
        });
        const updatedRecord: ParticipantRegistration = {
          ...editingRegistration,
          teamName: res.teamName,
          memberDetails: res.memberDetails,
          members: res.members,
        };
        setSubmitting(false);
        onSuccessToast(
          `Team Updated · ${event.name}`,
          `Saved changes for ${editingRegistration.id}`
        );
        onUpdated?.(updatedRecord);
        onClose();
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Could not update team members. Please try again.';
        triggerShake(message);
        setSubmitting(false);
      }
      return;
    }

    try {
      const resolvedCollege =
        college === OTHER_COLLEGE_OPTION ? customCollege.trim() : college.trim();
      const resolvedDepartment =
        department === OTHER_DEPARTMENT_OPTION
          ? customDepartment.trim()
          : department.trim();
      const resolvedFeeLabel = event.hasFormatChoice
        ? badmintonFormat === 'Singles'
          ? '₹100'
          : '₹50 / person'
        : event.feeLabel;

      const data = await submitRegistration({
        eventId: event.id,
        eventName: event.name,
        category: event.categoryLabel,
        leadName: leadName.trim(),
        teamName: effectiveTeamMax > 1 ? teamName.trim() : undefined,
        memberDetails: activeMemberDetails,
        maxMembers: effectiveTeamMax,
        college: resolvedCollege,
        department: resolvedDepartment,
        yearOfStudy,
        gender: gender as Gender,
        email: email.trim(),
        phone: phone.trim(),
        inGameId: event.requiresInGameId ? inGameId.trim() : undefined,
        badmintonFormat: event.hasFormatChoice ? badmintonFormat : undefined,
        participantUid: user?.uid,
        paymentProof: paymentProof!,
      });

      setSubmittedRef(data.registrationId);
      setSubmittedSummary({
        registrationId: data.registrationId,
        eventName: event.name,
        categoryLabel: event.categoryLabel,
        feeLabel: resolvedFeeLabel,
        teamName: effectiveTeamMax > 1 ? teamName.trim() : undefined,
        leadName: leadName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        college: resolvedCollege,
        department: resolvedDepartment,
        yearOfStudy,
        badmintonFormat: event.hasFormatChoice ? badmintonFormat : undefined,
        inGameId: event.requiresInGameId ? inGameId.trim() : undefined,
        totalParticipants: 1 + activeMemberDetails.length,
        memberNames: activeMemberDetails.map((m) => m.name),
      });
      setSubmitting(false);
      onRegistered?.(event.id);
      onSuccessToast(
        `Registration Confirmed · ${event.name}`,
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
  const baseInputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:outline-none transition-colors';
  const getInputClass = (fieldKey: string) =>
    `${baseInputClass} ${
      fieldErrors[fieldKey]
        ? 'border-red-500/80 focus:border-red-400'
        : 'border-[#2C2C2C] focus:border-[#F5B800]'
    }`;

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
                  {isEditMode
                    ? `Edit Team · ${event.categoryLabel}`
                    : `Event Registration · ${event.categoryLabel}`}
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
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="px-5 sm:px-8 pt-6 pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] sm:pb-7 space-y-5 overflow-y-auto"
              >
                {/* Animated Emerald Success Badge */}
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    {!prefersReduced && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0.75, opacity: 0.7 }}
                        animate={{ scale: 1.45, opacity: 0 }}
                        transition={{ duration: 0.9, ease: 'easeOut' }}
                        className="absolute inset-0 rounded-full border-2 border-emerald-400"
                      />
                    )}
                    <motion.div
                      initial={prefersReduced ? false : { scale: 0.5, rotate: -12 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                      className="w-16 h-16 rounded-full bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center text-emerald-300 shadow-[0_0_32px_rgba(16,185,129,0.3)]"
                    >
                      <CheckCircle2 className="w-8 h-8" />
                    </motion.div>
                  </div>

                  <div className="space-y-1">
                    <span className="inline-block font-mono-tech text-[10px] uppercase tracking-[0.2em] px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                      Success
                    </span>
                    <h3 className="font-display text-2xl font-extrabold text-[#F5F5F5]">
                      Registration Confirmed!
                    </h3>
                    <p className="text-xs sm:text-sm text-[#A8A8A8]">
                      Your entry for{' '}
                      <strong className="text-[#F5F5F5]">
                        {submittedSummary?.eventName ?? event.name}
                      </strong>{' '}
                      has been recorded.
                    </p>
                  </div>
                </div>

                {/* Highlighted Reference ID */}
                <div className="rounded-xl border border-emerald-400/40 bg-[#0B2418]/60 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-emerald-300/90">
                      Reference ID
                    </p>
                    <p className="font-mono-tech text-base sm:text-lg font-bold text-emerald-100 truncate">
                      {submittedRef}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(submittedRef).then(() => {
                        setCopiedRef(true);
                        window.setTimeout(() => setCopiedRef(false), 2000);
                      });
                    }}
                    className="h-9 px-3 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    {copiedRef ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Registration Details Summary */}
                {submittedSummary && (
                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 space-y-3 text-left">
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#F5B800]">
                      Registration Details
                    </p>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div>
                        <dt className="text-[#A8A8A8]">Event</dt>
                        <dd className="text-[#F5F5F5] font-medium mt-0.5">
                          {submittedSummary.eventName} · {submittedSummary.categoryLabel}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#A8A8A8]">Fee / Format</dt>
                        <dd className="text-[#FFD54A] font-medium mt-0.5 tabular-nums">
                          {submittedSummary.badmintonFormat
                            ? `${submittedSummary.badmintonFormat} · ${submittedSummary.feeLabel}`
                            : submittedSummary.feeLabel}
                        </dd>
                      </div>
                      {submittedSummary.teamName && (
                        <div>
                          <dt className="text-[#A8A8A8]">Team Name</dt>
                          <dd className="text-[#F5F5F5] font-medium mt-0.5">
                            {submittedSummary.teamName}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-[#A8A8A8]">
                          {submittedSummary.totalParticipants > 1
                            ? `Participants (${submittedSummary.totalParticipants})`
                            : 'Participant'}
                        </dt>
                        <dd className="text-[#F5F5F5] font-medium mt-0.5">
                          {submittedSummary.leadName}
                          {submittedSummary.memberNames.length > 0
                            ? `, ${submittedSummary.memberNames.join(', ')}`
                            : ''}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#A8A8A8]">Contact</dt>
                        <dd className="text-[#F5F5F5] font-medium mt-0.5 break-all">
                          {submittedSummary.phone} · {submittedSummary.email}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#A8A8A8]">College &amp; Department</dt>
                        <dd className="text-[#F5F5F5] font-medium mt-0.5">
                          {submittedSummary.college}
                          <br />
                          <span className="text-[#A8A8A8] font-normal">
                            {submittedSummary.department} ·{' '}
                            {submittedSummary.yearOfStudy === 'PG'
                              ? 'Postgraduate'
                              : submittedSummary.yearOfStudy}
                          </span>
                        </dd>
                      </div>
                      {submittedSummary.inGameId && (
                        <div className="sm:col-span-2">
                          <dt className="text-[#A8A8A8]">In-Game ID(s)</dt>
                          <dd className="text-[#F5F5F5] font-mono-tech mt-0.5">
                            {submittedSummary.inGameId}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}

                <p className="text-[11px] sm:text-xs text-[#A8A8A8] text-center leading-relaxed">
                  {SYMPOSIUM_CONFIG.registrationFeePaymentNote}
                </p>

                <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className={`min-h-[46px] w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                      onGoToDashboard
                        ? 'border border-[#2C2C2C] bg-[#0A0A0A] text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800]'
                        : 'bg-[#F5B800] text-[#0A0A0A] hover:bg-[#FFD54A]'
                    }`}
                  >
                    Close
                  </button>
                  {onGoToDashboard && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToDashboard();
                      }}
                      className="min-h-[46px] w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors"
                    >
                      Go to Dashboard
                    </button>
                  )}
                </div>
              </motion.div>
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
                autoComplete="off"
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
                            onClick={() => handleBadmintonFormatChange(fmt)}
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

                  {/* Team Name (Team Events) */}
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
                        maxLength={60}
                        autoComplete="off"
                        value={teamName}
                        onChange={(e) => {
                          setTeamName(e.target.value);
                          updateFieldError('teamName', e.target.value);
                        }}
                        onBlur={() => updateFieldError('teamName', teamName, true)}
                        aria-invalid={Boolean(fieldErrors.teamName)}
                        aria-describedby={fieldErrors.teamName ? 'reg-team-name-error' : undefined}
                        placeholder="Your team name"
                        className={getInputClass('teamName')}
                      />
                      {fieldErrors.teamName && (
                        <p id="reg-team-name-error" className="text-[11px] text-red-400">
                          {fieldErrors.teamName}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Compact Leader Profile Card (Collapsed by default; expandable via Edit) */}
                  {(() => {
                    const resolvedLeaderCollege =
                      college === OTHER_COLLEGE_OPTION ? customCollege.trim() : college.trim();
                    const resolvedLeaderDepartment =
                      department === OTHER_DEPARTMENT_OPTION
                        ? customDepartment.trim()
                        : department.trim();
                    const leaderHasError = [
                      'leadName',
                      'college',
                      'customCollege',
                      'department',
                      'customDepartment',
                      'yearOfStudy',
                      'gender',
                      'email',
                      'phone',
                    ].some((k) => Boolean(fieldErrors[k]));
                    const summaryParts = [
                      phone.trim(),
                      resolvedLeaderCollege,
                      resolvedLeaderDepartment,
                      yearOfStudy === 'PG' ? 'Postgraduate' : yearOfStudy.trim(),
                      gender.trim(),
                    ].filter(Boolean);
                    const needsAttention =
                      !leadName.trim() ||
                      !resolvedLeaderCollege ||
                      !resolvedLeaderDepartment ||
                      !yearOfStudy.trim() ||
                      !gender.trim() ||
                      !email.trim() ||
                      !phone.trim();

                    return (
                      <div
                        className={`rounded-xl border transition-colors ${
                          leaderHasError
                            ? 'border-red-500/60 bg-red-950/10'
                            : leaderExpanded
                              ? 'border-[#F5B800]/50 bg-[#0A0A0A]/80'
                              : 'border-[#2C2C2C] bg-[#0A0A0A]/70'
                        }`}
                      >
                        <div className="px-3.5 py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg border border-[#F5B800]/35 bg-[#F5B800]/10 text-[#F5B800] flex items-center justify-center shrink-0">
                              <User className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-tech text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F5B800]/15 border border-[#F5B800]/35 text-[#FFD54A]">
                                  {effectiveTeamMax > 1 ? 'Team Lead · #1' : 'Participant #1'}
                                </span>
                                <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                                  {leadName.trim() || 'Your Profile'}
                                </p>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#A8A8A8] truncate">
                                {summaryParts.length > 0
                                  ? summaryParts.join(' · ')
                                  : email.trim() || 'Details loaded from your profile'}
                              </p>
                              {needsAttention && !leaderExpanded && (
                                <p className="mt-0.5 text-[10px] font-mono-tech text-amber-400">
                                  Click Edit to complete missing profile details
                                </p>
                              )}
                            </div>
                          </div>
                          {!isEditMode && (
                            <button
                              type="button"
                              onClick={() => setLeaderExpanded((prev) => !prev)}
                              aria-expanded={leaderExpanded}
                              className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                                leaderExpanded
                                  ? 'border-[#F5B800] bg-[#F5B800]/15 text-[#FFD54A]'
                                  : 'border-[#2C2C2C] bg-[#161616] text-[#F5F5F5] hover:border-[#F5B800]/60 hover:text-[#FFD54A]'
                              }`}
                            >
                              {leaderExpanded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Done</span>
                                </>
                              ) : (
                                <>
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <AnimatePresence initial={false}>
                          {leaderExpanded && (
                            <motion.div
                              key="leader-details-editor"
                              initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="px-3.5 pb-4 pt-3 border-t border-[#2C2C2C]/80 space-y-4">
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
                                    maxLength={80}
                                    autoComplete="off"
                                    value={leadName}
                                    onChange={(e) => {
                                      setLeadName(e.target.value);
                                      updateFieldError('leadName', e.target.value);
                                    }}
                                    onBlur={() => updateFieldError('leadName', leadName, true)}
                                    aria-invalid={Boolean(fieldErrors.leadName)}
                                    aria-describedby={fieldErrors.leadName ? 'reg-lead-name-error' : undefined}
                                    placeholder="Full name"
                                    className={getInputClass('leadName')}
                                  />
                                  {fieldErrors.leadName && (
                                    <p id="reg-lead-name-error" className="text-[11px] text-red-400">
                                      {fieldErrors.leadName}
                                    </p>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-college"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        College *
                      </label>
                      <CollegeSelect
                        id="reg-college"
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
                        ariaDescribedBy={fieldErrors.college ? 'reg-college-error' : undefined}
                        placeholder="Search or type college name"
                        className={getInputClass('college')}
                      />
                      {fieldErrors.college && (
                        <p id="reg-college-error" className="text-[11px] text-red-400">
                          {fieldErrors.college}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-dept"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Department *
                      </label>
                      <DepartmentSelect
                        id="reg-dept"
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
                        ariaDescribedBy={fieldErrors.department ? 'reg-dept-error' : undefined}
                        placeholder="Search or select department"
                        className={getInputClass('department')}
                      />
                      {fieldErrors.department && (
                        <p id="reg-dept-error" className="text-[11px] text-red-400">
                          {fieldErrors.department}
                        </p>
                      )}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {department === OTHER_DEPARTMENT_OPTION && (
                      <motion.div
                        key="custom-department-field"
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-1.5 pt-0.5 pb-1">
                          <label
                            htmlFor="reg-custom-dept"
                            className="block font-mono-tech text-xs uppercase tracking-wider text-[#F5B800]"
                          >
                            Enter Your Department *
                          </label>
                          <input
                            id="reg-custom-dept"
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
                                ? 'reg-custom-dept-error'
                                : undefined
                            }
                            placeholder="Type your department name"
                            className={getInputClass('customDepartment')}
                          />
                          {fieldErrors.customDepartment && (
                            <p
                              id="reg-custom-dept-error"
                              className="text-[11px] text-red-400"
                            >
                              {fieldErrors.customDepartment}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence initial={false}>
                    {college === OTHER_COLLEGE_OPTION && (
                      <motion.div
                        key="custom-college-field"
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-1.5 pt-0.5 pb-1">
                          <label
                            htmlFor="reg-custom-college"
                            className="block font-mono-tech text-xs uppercase tracking-wider text-[#F5B800]"
                          >
                            Enter Your College Name *
                          </label>
                          <input
                            id="reg-custom-college"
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
                                ? 'reg-custom-college-error'
                                : undefined
                            }
                            placeholder="Type your institution name"
                            className={getInputClass('customCollege')}
                          />
                          {fieldErrors.customCollege && (
                            <p
                              id="reg-custom-college-error"
                              className="text-[11px] text-red-400"
                            >
                              {fieldErrors.customCollege}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-gender"
                        className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                      >
                        Gender *
                      </label>
                      <select
                        id="reg-gender"
                        required
                        value={gender}
                        onChange={(e) => {
                          setGender(e.target.value);
                          updateFieldError('gender', e.target.value);
                        }}
                        onBlur={() => updateFieldError('gender', gender, true)}
                        aria-invalid={Boolean(fieldErrors.gender)}
                        aria-describedby={fieldErrors.gender ? 'reg-gender-error' : undefined}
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
                        <p id="reg-gender-error" className="text-[11px] text-red-400">
                          {fieldErrors.gender}
                        </p>
                      )}
                    </div>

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
                        onChange={(e) => {
                          setYearOfStudy(e.target.value);
                          updateFieldError('yearOfStudy', e.target.value);
                        }}
                        onBlur={() => updateFieldError('yearOfStudy', yearOfStudy, true)}
                        aria-invalid={Boolean(fieldErrors.yearOfStudy)}
                        aria-describedby={fieldErrors.yearOfStudy ? 'reg-year-error' : undefined}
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
                        <p id="reg-year-error" className="text-[11px] text-red-400">
                          {fieldErrors.yearOfStudy}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        maxLength={254}
                        autoComplete="off"
                        readOnly={Boolean(user?.email)}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          updateFieldError('email', e.target.value);
                        }}
                        onBlur={() => updateFieldError('email', email, true)}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'reg-email-error' : undefined}
                        placeholder="you@college.edu"
                        className={`${getInputClass('email')} ${
                          user?.email ? 'opacity-80 cursor-not-allowed' : ''
                        }`}
                      />
                      {fieldErrors.email && (
                        <p id="reg-email-error" className="text-[11px] text-red-400">
                          {fieldErrors.email}
                        </p>
                      )}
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
                        aria-describedby={fieldErrors.phone ? 'reg-phone-error' : undefined}
                        placeholder="10-digit mobile"
                        className={getInputClass('phone')}
                      />
                      {fieldErrors.phone && (
                        <p id="reg-phone-error" className="text-[11px] text-red-400">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })()}

                  {extraMemberSlots > 0 && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                            Participants (1 + {teamMembers.length} / {effectiveTeamMax})
                          </p>
                          <p className="text-[11px] text-[#A8A8A8]/80 mt-0.5">
                            {teamMembers.length === 0
                              ? `You are Participant #1. Click + to add up to ${extraMemberSlots} more.`
                              : teamMembers.length >= extraMemberSlots
                                ? 'Maximum team size reached.'
                                : `${extraMemberSlots - teamMembers.length} slot${extraMemberSlots - teamMembers.length === 1 ? '' : 's'} remaining.`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddMember}
                          disabled={teamMembers.length >= extraMemberSlots}
                          aria-label="Add participant"
                          title={
                            teamMembers.length >= extraMemberSlots
                              ? 'Maximum team size reached'
                              : 'Add participant'
                          }
                          className="w-10 h-10 rounded-xl border border-[#F5B800]/60 bg-[#F5B800]/10 text-[#F5B800] flex items-center justify-center hover:bg-[#F5B800] hover:text-[#0A0A0A] disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-[#F5B800]/10 disabled:hover:text-[#F5B800] transition-colors shrink-0"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {teamMembers.map((member, idx) => {
                          const nameKey = getMemberFieldKey(member.id, 'name');
                          const phoneKey = getMemberFieldKey(member.id, 'phone');
                          const collegeKey = getMemberFieldKey(member.id, 'college');
                          const customCollegeKey = getMemberFieldKey(member.id, 'customCollege');
                          const deptKey = getMemberFieldKey(member.id, 'department');
                          const customDeptKey = getMemberFieldKey(member.id, 'customDepartment');
                          const yearKey = getMemberFieldKey(member.id, 'yearOfStudy');
                          const genderKey = getMemberFieldKey(member.id, 'gender');
                          const memberLabel = `Participant #${idx + 2}`;
                          const isExpanded = expandedMemberId === member.id;
                          const memberHasError = [
                            nameKey,
                            phoneKey,
                            collegeKey,
                            customCollegeKey,
                            deptKey,
                            customDeptKey,
                            yearKey,
                            genderKey,
                          ].some((k) => Boolean(fieldErrors[k]));
                          const resolvedMemberCollege =
                            member.college === OTHER_COLLEGE_OPTION
                              ? member.customCollege.trim()
                              : member.college.trim();
                          const resolvedMemberDepartment =
                            member.department === OTHER_DEPARTMENT_OPTION
                              ? member.customDepartment.trim()
                              : member.department.trim();
                          const memberSummaryParts = [
                            member.phone.trim(),
                            resolvedMemberCollege,
                            resolvedMemberDepartment,
                            member.yearOfStudy === 'PG'
                              ? 'Postgraduate'
                              : member.yearOfStudy.trim(),
                            member.gender.trim(),
                          ].filter(Boolean);

                          return (
                            <motion.div
                              key={member.id}
                              initial={prefersReduced ? false : { opacity: 0, y: -8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className={`rounded-xl border transition-colors ${
                                memberHasError
                                  ? 'border-red-500/60 bg-red-950/10'
                                  : isExpanded
                                    ? 'border-[#F5B800]/50 bg-[#0A0A0A]/85'
                                    : 'border-[#2C2C2C] bg-[#0A0A0A]/70'
                              }`}
                            >
                              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#F5B800] shrink-0">
                                      {memberLabel}
                                    </span>
                                    <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                                      {member.name.trim() || 'New participant'}
                                    </p>
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[#A8A8A8] truncate">
                                    {memberSummaryParts.length > 0
                                      ? memberSummaryParts.join(' · ')
                                      : 'Click Edit to enter participant details'}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedMemberId(isExpanded ? null : member.id)
                                    }
                                    aria-expanded={isExpanded}
                                    aria-label={
                                      isExpanded
                                        ? `Done editing participant ${idx + 2}`
                                        : `Edit participant ${idx + 2}`
                                    }
                                    className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                                      isExpanded
                                        ? 'border-[#F5B800] bg-[#F5B800]/15 text-[#FFD54A]'
                                        : 'border-[#2C2C2C] bg-[#161616] text-[#F5F5F5] hover:border-[#F5B800]/60 hover:text-[#FFD54A]'
                                    }`}
                                  >
                                    {isExpanded ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Done</span>
                                      </>
                                    ) : (
                                      <>
                                        <Pencil className="w-3 h-3" />
                                        <span>Edit</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveMember(member.id)}
                                    aria-label={`Remove participant ${idx + 2}`}
                                    title={`Remove ${memberLabel}`}
                                    className="w-8 h-8 rounded-lg border border-[#2C2C2C] bg-[#161616] flex items-center justify-center text-[#A8A8A8] hover:border-red-500/70 hover:text-red-400 transition-colors shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <AnimatePresence initial={false}>
                                {isExpanded && (
                                  <motion.div
                                    key={`member-editor-${member.id}`}
                                    initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                                    className="overflow-hidden"
                                  >
                                    <div className="px-3.5 pb-4 pt-3 border-t border-[#2C2C2C]/80 space-y-3">
                                      <div className="flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() => handleCopyFromLeader(member.id)}
                                          title="Copy college, year of study, and department from team leader"
                                          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#F5B800]/40 bg-[#F5B800]/10 font-mono-tech text-[10px] uppercase tracking-wider text-[#FFD54A] hover:bg-[#F5B800]/20 hover:border-[#F5B800] transition-colors"
                                        >
                                          <Copy className="w-3 h-3" />
                                          <span>Same as leader</span>
                                        </button>
                                      </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label
                                    htmlFor={`reg-${nameKey}`}
                                    className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]"
                                  >
                                    Full Name *
                                  </label>
                                  <input
                                    id={`reg-${nameKey}`}
                                    type="text"
                                    required
                                    maxLength={80}
                                    autoComplete="off"
                                    value={member.name}
                                    onChange={(e) => {
                                      handleUpdateMember(member.id, { name: e.target.value });
                                      updateMemberFieldError(member.id, 'name', e.target.value);
                                    }}
                                    onBlur={() =>
                                      updateMemberFieldError(member.id, 'name', member.name, true)
                                    }
                                    aria-invalid={Boolean(fieldErrors[nameKey])}
                                    aria-describedby={
                                      fieldErrors[nameKey] ? `reg-${nameKey}-error` : undefined
                                    }
                                    placeholder={`${memberLabel} full name`}
                                    className={getInputClass(nameKey)}
                                  />
                                  {fieldErrors[nameKey] && (
                                    <p
                                      id={`reg-${nameKey}-error`}
                                      className="text-[11px] text-red-400"
                                    >
                                      {fieldErrors[nameKey]}
                                    </p>
                                  )}
                                </div>

                                <div className="space-y-1">
                                  <label
                                    htmlFor={`reg-${phoneKey}`}
                                    className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]"
                                  >
                                    Phone Number *
                                  </label>
                                  <input
                                    id={`reg-${phoneKey}`}
                                    type="tel"
                                    inputMode="numeric"
                                    pattern="[0-9]{10}"
                                    maxLength={10}
                                    autoComplete="off"
                                    required
                                    value={member.phone}
                                    onChange={(e) => {
                                      const digits = sanitizePhoneInput(e.target.value);
                                      handleUpdateMember(member.id, { phone: digits });
                                      updateMemberFieldError(member.id, 'phone', digits);
                                    }}
                                    onBlur={() =>
                                      updateMemberFieldError(member.id, 'phone', member.phone, true)
                                    }
                                    aria-invalid={Boolean(fieldErrors[phoneKey])}
                                    aria-describedby={
                                      fieldErrors[phoneKey] ? `reg-${phoneKey}-error` : undefined
                                    }
                                    placeholder="10-digit mobile"
                                    className={getInputClass(phoneKey)}
                                  />
                                  {fieldErrors[phoneKey] && (
                                    <p
                                      id={`reg-${phoneKey}-error`}
                                      className="text-[11px] text-red-400"
                                    >
                                      {fieldErrors[phoneKey]}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label
                                    htmlFor={`reg-${collegeKey}`}
                                    className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]"
                                  >
                                    College *
                                  </label>
                                  <CollegeSelect
                                    id={`reg-${collegeKey}`}
                                    value={member.college}
                                    onChange={(val) => {
                                      if (val === OTHER_COLLEGE_OPTION) {
                                        handleUpdateMember(member.id, { college: val });
                                        setFieldErrors((prev) =>
                                          clearKeysFromMap(prev, [collegeKey])
                                        );
                                      } else {
                                        handleUpdateMember(member.id, {
                                          college: val,
                                          customCollege: '',
                                        });
                                        setFieldErrors((prev) =>
                                          clearKeysFromMap(prev, [customCollegeKey])
                                        );
                                        updateMemberFieldError(
                                          member.id,
                                          'college',
                                          val,
                                          false,
                                          val
                                        );
                                      }
                                    }}
                                    onBlur={() => {
                                      if (member.college !== OTHER_COLLEGE_OPTION) {
                                        updateMemberFieldError(
                                          member.id,
                                          'college',
                                          member.college,
                                          true
                                        );
                                      }
                                    }}
                                    hasError={Boolean(fieldErrors[collegeKey])}
                                    ariaDescribedBy={
                                      fieldErrors[collegeKey]
                                        ? `reg-${collegeKey}-error`
                                        : undefined
                                    }
                                    placeholder="Search or type college name"
                                    className={getInputClass(collegeKey)}
                                  />
                                  {fieldErrors[collegeKey] && (
                                    <p
                                      id={`reg-${collegeKey}-error`}
                                      className="text-[11px] text-red-400"
                                    >
                                      {fieldErrors[collegeKey]}
                                    </p>
                                  )}
                                </div>

                                <div className="space-y-1">
                                  <label
                                    htmlFor={`reg-${deptKey}`}
                                    className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]"
                                  >
                                    Department *
                                  </label>
                                  <DepartmentSelect
                                    id={`reg-${deptKey}`}
                                    value={member.department}
                                    onChange={(val) => {
                                      if (val === OTHER_DEPARTMENT_OPTION) {
                                        handleUpdateMember(member.id, { department: val });
                                        setFieldErrors((prev) =>
                                          clearKeysFromMap(prev, [deptKey])
                                        );
                                      } else {
                                        handleUpdateMember(member.id, {
                                          department: val,
                                          customDepartment: '',
                                        });
                                        setFieldErrors((prev) =>
                                          clearKeysFromMap(prev, [customDeptKey])
                                        );
                                        updateMemberFieldError(
                                          member.id,
                                          'department',
                                          val,
                                          false,
                                          undefined,
                                          val
                                        );
                                      }
                                    }}
                                    onBlur={() => {
                                      if (member.department !== OTHER_DEPARTMENT_OPTION) {
                                        updateMemberFieldError(
                                          member.id,
                                          'department',
                                          member.department,
                                          true
                                        );
                                      }
                                    }}
                                    hasError={Boolean(fieldErrors[deptKey])}
                                    ariaDescribedBy={
                                      fieldErrors[deptKey] ? `reg-${deptKey}-error` : undefined
                                    }
                                    placeholder="Search or select department"
                                    className={getInputClass(deptKey)}
                                  />
                                  {fieldErrors[deptKey] && (
                                    <p
                                      id={`reg-${deptKey}-error`}
                                      className="text-[11px] text-red-400"
                                    >
                                      {fieldErrors[deptKey]}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <AnimatePresence initial={false}>
                                {member.department === OTHER_DEPARTMENT_OPTION && (
                                  <motion.div
                                    key={`custom-dept-${member.id}`}
                                    initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                                    className="overflow-hidden"
                                  >
                                    <div className="space-y-1 pt-0.5 pb-1">
                                      <label
                                        htmlFor={`reg-${customDeptKey}`}
                                        className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#F5B800]"
                                      >
                                        Enter Department Name *
                                      </label>
                                      <input
                                        id={`reg-${customDeptKey}`}
                                        type="text"
                                        required
                                        maxLength={80}
                                        autoComplete="off"
                                        value={member.customDepartment}
                                        onChange={(e) => {
                                          handleUpdateMember(member.id, {
                                            customDepartment: e.target.value,
                                          });
                                          updateMemberFieldError(
                                            member.id,
                                            'customDepartment',
                                            e.target.value
                                          );
                                        }}
                                        onBlur={() =>
                                          updateMemberFieldError(
                                            member.id,
                                            'customDepartment',
                                            member.customDepartment,
                                            true
                                          )
                                        }
                                        aria-invalid={Boolean(fieldErrors[customDeptKey])}
                                        aria-describedby={
                                          fieldErrors[customDeptKey]
                                            ? `reg-${customDeptKey}-error`
                                            : undefined
                                        }
                                        placeholder="Type department name"
                                        className={getInputClass(customDeptKey)}
                                      />
                                      {fieldErrors[customDeptKey] && (
                                        <p
                                          id={`reg-${customDeptKey}-error`}
                                          className="text-[11px] text-red-400"
                                        >
                                          {fieldErrors[customDeptKey]}
                                        </p>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              <AnimatePresence initial={false}>
                                {member.college === OTHER_COLLEGE_OPTION && (
                                  <motion.div
                                    key={`custom-college-${member.id}`}
                                    initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                                    className="overflow-hidden"
                                  >
                                    <div className="space-y-1 pt-0.5 pb-1">
                                      <label
                                        htmlFor={`reg-${customCollegeKey}`}
                                        className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#F5B800]"
                                      >
                                        Enter College Name *
                                      </label>
                                      <input
                                        id={`reg-${customCollegeKey}`}
                                        type="text"
                                        required
                                        maxLength={120}
                                        autoComplete="off"
                                        value={member.customCollege}
                                        onChange={(e) => {
                                          handleUpdateMember(member.id, {
                                            customCollege: e.target.value,
                                          });
                                          updateMemberFieldError(
                                            member.id,
                                            'customCollege',
                                            e.target.value
                                          );
                                        }}
                                        onBlur={() =>
                                          updateMemberFieldError(
                                            member.id,
                                            'customCollege',
                                            member.customCollege,
                                            true
                                          )
                                        }
                                        aria-invalid={Boolean(fieldErrors[customCollegeKey])}
                                        aria-describedby={
                                          fieldErrors[customCollegeKey]
                                            ? `reg-${customCollegeKey}-error`
                                            : undefined
                                        }
                                        placeholder="Type institution name"
                                        className={getInputClass(customCollegeKey)}
                                      />
                                      {fieldErrors[customCollegeKey] && (
                                        <p
                                          id={`reg-${customCollegeKey}-error`}
                                          className="text-[11px] text-red-400"
                                        >
                                          {fieldErrors[customCollegeKey]}
                                        </p>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label
                                    htmlFor={`reg-${yearKey}`}
                                    className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]"
                                  >
                                    Year of Study *
                                  </label>
                                  <select
                                    id={`reg-${yearKey}`}
                                    required
                                    value={member.yearOfStudy}
                                    onChange={(e) => {
                                      handleUpdateMember(member.id, {
                                        yearOfStudy: e.target.value,
                                      });
                                      updateMemberFieldError(
                                        member.id,
                                        'yearOfStudy',
                                        e.target.value
                                      );
                                    }}
                                    onBlur={() =>
                                      updateMemberFieldError(
                                        member.id,
                                        'yearOfStudy',
                                        member.yearOfStudy,
                                        true
                                      )
                                    }
                                    aria-invalid={Boolean(fieldErrors[yearKey])}
                                    aria-describedby={
                                      fieldErrors[yearKey] ? `reg-${yearKey}-error` : undefined
                                    }
                                    className={`${getInputClass(yearKey)} ${
                                      !member.yearOfStudy ? 'text-[#A8A8A8]/70' : ''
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
                                  {fieldErrors[yearKey] && (
                                    <p
                                      id={`reg-${yearKey}-error`}
                                      className="text-[11px] text-red-400"
                                    >
                                      {fieldErrors[yearKey]}
                                    </p>
                                  )}
                                </div>

                                <div className="space-y-1">
                                  <label
                                    htmlFor={`reg-${genderKey}`}
                                    className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]"
                                  >
                                    Gender *
                                  </label>
                                  <select
                                    id={`reg-${genderKey}`}
                                    required
                                    value={member.gender}
                                    onChange={(e) => {
                                      handleUpdateMember(member.id, { gender: e.target.value });
                                      updateMemberFieldError(member.id, 'gender', e.target.value);
                                    }}
                                    onBlur={() =>
                                      updateMemberFieldError(
                                        member.id,
                                        'gender',
                                        member.gender,
                                        true
                                      )
                                    }
                                    aria-invalid={Boolean(fieldErrors[genderKey])}
                                    aria-describedby={
                                      fieldErrors[genderKey] ? `reg-${genderKey}-error` : undefined
                                    }
                                    className={`${getInputClass(genderKey)} ${
                                      !member.gender ? 'text-[#A8A8A8]/70' : ''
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
                                  {fieldErrors[genderKey] && (
                                    <p
                                      id={`reg-${genderKey}-error`}
                                      className="text-[11px] text-red-400"
                                    >
                                      {fieldErrors[genderKey]}
                                    </p>
                                  )}
                                </div>
                              </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  )}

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
                        maxLength={200}
                        autoComplete="off"
                        value={inGameId}
                        onChange={(e) => {
                          setInGameId(e.target.value);
                          updateFieldError('inGameId', e.target.value);
                        }}
                        onBlur={() => updateFieldError('inGameId', inGameId, true)}
                        aria-invalid={Boolean(fieldErrors.inGameId)}
                        aria-describedby={fieldErrors.inGameId ? 'reg-ingame-id-error' : undefined}
                        placeholder="Enter lead / squad in-game IDs"
                        className={getInputClass('inGameId')}
                      />
                      {fieldErrors.inGameId && (
                        <p id="reg-ingame-id-error" className="text-[11px] text-red-400">
                          {fieldErrors.inGameId}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Payment QR Code (hidden in edit mode) */}
                  {!isEditMode && (
                  <>
                  <div className="space-y-1.5 pt-1">
                    <p className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                      Payment QR Code
                    </p>
                    <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-lg bg-white p-2 border border-[#2C2C2C] shrink-0 flex items-center justify-center">
                        <img
                          src={BRAND_ASSETS.paymentQrPlaceholder}
                          alt={`Payment QR code for ${event.name}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="text-center sm:text-left space-y-1.5 min-w-0">
                        <span className="inline-block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#F5B800] px-2 py-0.5 rounded bg-[#F5B800]/10 border border-[#F5B800]/30">
                          Placeholder QR
                        </span>
                        <p className="text-sm font-semibold text-[#F5F5F5]">
                          {event.name} ·{' '}
                          <span className="text-[#FFD54A] tabular-nums">
                            {event.hasFormatChoice
                              ? badmintonFormat === 'Singles'
                                ? '₹100'
                                : '₹50 / person'
                              : event.feeLabel}
                          </span>
                        </p>
                        <p className="text-xs text-[#A8A8A8] leading-relaxed">
                          Scan this QR code using any UPI app to complete your payment, then
                          upload the payment screenshot below.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Proof of Payment Upload */}
                  <div className="space-y-1.5 pt-1">
                    <label
                      htmlFor="reg-payment-proof"
                      className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                    >
                      Proof of Payment (UPI Screenshot) *
                    </label>
                    <input
                      ref={fileInputRef}
                      id="reg-payment-proof"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileInputChange}
                      aria-invalid={Boolean(fieldErrors.paymentProof)}
                      aria-describedby={
                        fieldErrors.paymentProof ? 'reg-payment-proof-error' : 'reg-payment-proof-hint'
                      }
                      className="sr-only"
                    />

                    {!paymentProof ? (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => !compressingProof && fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !compressingProof) {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragActive(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragActive(false);
                        }}
                        onDrop={handleDrop}
                        className={`rounded-xl border border-dashed px-4 py-5 text-center transition-colors cursor-pointer ${
                          fieldErrors.paymentProof
                            ? 'border-red-500/80 bg-red-950/15'
                            : dragActive
                              ? 'border-[#F5B800] bg-[#F5B800]/10'
                              : 'border-[#2C2C2C] bg-[#0A0A0A] hover:border-[#F5B800]/70 hover:bg-[#111111]'
                        }`}
                      >
                        {compressingProof ? (
                          <div className="flex flex-col items-center gap-2 py-1">
                            <Loader2 className="w-6 h-6 text-[#F5B800] animate-spin" />
                            <p className="text-xs sm:text-sm text-[#F5F5F5] font-medium">
                              Optimizing screenshot for sharp text...
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5">
                            <div className="w-10 h-10 rounded-xl bg-[#F5B800]/10 border border-[#F5B800]/30 flex items-center justify-center text-[#F5B800]">
                              <Upload className="w-5 h-5" />
                            </div>
                            <p className="text-xs sm:text-sm text-[#F5F5F5] font-medium">
                              Click to upload or drag &amp; drop screenshot
                            </p>
                            <p id="reg-payment-proof-hint" className="text-[11px] text-[#A8A8A8]">
                              JPG, PNG, or WebP · Compressed automatically while keeping text legible
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-3 flex items-center gap-3.5">
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#2C2C2C] bg-[#161616] shrink-0 flex items-center justify-center">
                          {proofPreviewUrl ? (
                            <img
                              src={proofPreviewUrl}
                              alt="Payment proof preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-[#A8A8A8]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs sm:text-sm font-medium text-[#F5F5F5] truncate">
                            {paymentProof.fileName}
                          </p>
                          <p className="font-mono-tech text-[11px] text-[#A8A8A8] tabular-nums">
                            {formatFileSize(paymentProof.originalSize)}
                            {paymentProof.savingsPercent > 0
                              ? ` → ${formatFileSize(paymentProof.compressedSize)} (${paymentProof.savingsPercent}% smaller)`
                              : ` (${formatFileSize(paymentProof.compressedSize)})`}
                          </p>
                          <p className="font-mono-tech text-[10px] text-[#F5B800] tabular-nums">
                            {paymentProof.width}×{paymentProof.height} · Ready to upload
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={compressingProof || submitting}
                            className="min-h-[36px] px-3 rounded-lg border border-[#2C2C2C] bg-[#161616] text-[11px] font-medium text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors disabled:opacity-50"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            aria-label="Remove payment proof"
                            onClick={clearPaymentProof}
                            disabled={compressingProof || submitting}
                            className="w-9 h-9 rounded-lg border border-[#2C2C2C] bg-[#161616] flex items-center justify-center text-[#A8A8A8] hover:border-red-500/70 hover:text-red-400 transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {fieldErrors.paymentProof && (
                      <p id="reg-payment-proof-error" className="text-[11px] text-red-400">
                        {fieldErrors.paymentProof}
                      </p>
                    )}
                  </div>
                  </>
                  )}
                </div>

                {/* Sticky Sheet Submit Footer */}
                <div className="px-5 sm:px-8 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[#2C2C2C] bg-[#161616] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                  <p className="text-[11px] sm:text-xs text-[#A8A8A8] leading-relaxed">
                    {isEditMode
                      ? 'Changes to team name and members are saved immediately while registrations are open.'
                      : SYMPOSIUM_CONFIG.registrationFeePaymentNote}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || (!isEditMode && compressingProof)}
                    className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] disabled:opacity-60 transition-all whitespace-nowrap shrink-0"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isEditMode ? 'Saving...' : 'Submitting...'}</span>
                      </>
                    ) : (
                      <span>{isEditMode ? 'Save Changes' : 'Submit Registration'}</span>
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
