export type PageRoute = 'home' | 'about' | 'hackathon' | 'events' | 'contact';

export type EventCategoryId = 'technical' | 'playground' | 'fiesta' | 'title' | 'online';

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
