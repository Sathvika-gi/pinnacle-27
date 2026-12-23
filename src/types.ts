import type { Gender } from './utils/validation';

export type { Gender };

export type PageRoute = 'home' | 'about' | 'hackathon' | 'events' | 'schedule' | 'contact' | 'dashboard' | 'super-admin' | 'admin' | 'attendance';

export interface TeamMemberDetail {
  name: string;
  phone: string;
  college: string;
  department: string;
  yearOfStudy?: string;
  gender: Gender;
}

export interface ParticipantProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  phone: string;
  college: string;
  yearOfStudy: string;
  department?: string;
  gender?: Gender;
  profileComplete: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface EventScheduleOverride {
  eventId: string;
  venue: string;
  time: string;
  date?: string;
  updatedAt?: string | null;
}

export interface ParticipantRegistration {
  id: string;
  eventId: string;
  eventName: string;
  category: string;
  leadName: string;
  teamName?: string;
  members?: string[];
  memberDetails?: TeamMemberDetail[];
  college: string;
  department: string;
  yearOfStudy: string;
  gender?: Gender;
  email: string;
  phone: string;
  inGameId?: string;
  badmintonFormat?: string;
  participantUid?: string;
  paymentProofId?: string;
  verified?: boolean;
  createdAt: string | null;
}

export type EventCategoryId = 'technical' | 'fiesta' | 'title' | 'online';

export interface SymposiumEvent {
  id: string;
  number?: number;
  name: string;
  subtitle?: string;
  category: EventCategoryId;
  categoryLabel: string;
  shortDescription: string;
  fullDescription: string;
  teamSizeLabel: string;
  minMembers: number;
  maxMembers: number;
  feeLabel: string;
  rules?: string[];
  evaluationCriteria?: string[];
  requiresInGameId?: boolean;
  hasFormatChoice?: boolean; // e.g., Badminton Singles / Doubles
  registrationUrl: string | null;
  statusNote?: string;
}

export interface CategoryInfo {
  id: EventCategoryId;
  label: string;
  count: number;
  summary: string;
  overview: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
