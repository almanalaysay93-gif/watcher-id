export type CardStatus = 'available' | 'assigned' | 'inactive' | 'lost';

export type LinkCategory =
  | 'general'
  | 'instructions'
  | 'contact'
  | 'forms'
  | 'emergency';

export type AuditAction =
  | 'create_card'
  | 'update_card'
  | 'reassign_card'
  | 'mark_lost'
  | 'update_links'
  | 'delete_card'
  | 'login_success'
  | 'login_failed';

export type BackendMode = 'apps-script' | 'demo';

export interface WatcherLink {
  id: string;
  card_id: string;
  label: string;
  url: string;
  category: LinkCategory;
  sort_order: number;
  is_enabled: boolean;
  updated_at: string;
}

export interface WatcherCard {
  id: string;
  slug: string;
  card_code: string;
  title: string;
  watcher_name: string;
  patient_label: string;
  patient_room: string;
  ward_unit: string;
  contact_number: string;
  status: CardStatus;
  valid_from: string;
  valid_until: string;
  notes: string;
  show_watcher_name: boolean;
  show_patient_label: boolean;
  show_patient_room: boolean;
  show_ward_unit: boolean;
  show_contact: boolean;
  show_valid_dates: boolean;
  updated_at: string;
  link_count?: number;
  enabled_link_count?: number;
}

export interface PublicWatcherCard {
  slug: string;
  card_code: string;
  title: string;
  status: CardStatus;
  watcher_name?: string;
  patient_label?: string;
  patient_room?: string;
  ward_unit?: string;
  contact_number?: string;
  valid_from?: string;
  valid_until?: string;
  links: Array<{
    id: string;
    label: string;
    url: string;
    category: LinkCategory;
    sort_order: number;
  }>;
  updated_at: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  card_id: string;
  action: AuditAction;
  summary: string;
  actor: string;
}

export interface SessionInfo {
  token: string;
  username: string;
  expiresAt: string;
  mode: BackendMode;
}

export type ApiErrorCode =
  | 'INVALID_REQUEST'
  | 'AUTH_REQUIRED'
  | 'AUTH_INVALID'
  | 'AUTH_EXPIRED'
  | 'AUTH_LOCKED'
  | 'NOT_FOUND'
  | 'DUPLICATE_SLUG'
  | 'DUPLICATE_CARD_CODE'
  | 'INVALID_URL_SCHEME'
  | 'VALIDATION_ERROR'
  | 'LOCK_BUSY'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR';

export type ApiEnvelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ApiErrorCode; message: string } };

export interface CardFormInput {
  slug: string;
  card_code: string;
  title: string;
  watcher_name: string;
  patient_label: string;
  patient_room: string;
  ward_unit: string;
  contact_number: string;
  status: CardStatus;
  valid_from: string;
  valid_until: string;
  notes: string;
  show_watcher_name: boolean;
  show_patient_label: boolean;
  show_patient_room: boolean;
  show_ward_unit: boolean;
  show_contact: boolean;
  show_valid_dates: boolean;
}

export interface LinkFormInput {
  id?: string;
  label: string;
  url: string;
  category: LinkCategory;
  sort_order: number;
  is_enabled: boolean;
}

export interface CardDetailPayload {
  card: WatcherCard;
  links: WatcherLink[];
}

export interface ReassignOptions {
  clearLinks: boolean;
  reason?: string;
}

export interface WatcherApi {
  readonly mode: BackendMode;
  ping(): Promise<ApiEnvelope<{ status: string; timestamp: string }>>;
  getPublicCard(slug: string): Promise<ApiEnvelope<PublicWatcherCard>>;
  login(username: string, password: string): Promise<ApiEnvelope<SessionInfo>>;
  logout(token: string): Promise<ApiEnvelope<{ loggedOut: true }>>;
  verifySession(token: string): Promise<ApiEnvelope<{ username: string; expiresAt: string }>>;
  listCards(token: string): Promise<ApiEnvelope<WatcherCard[]>>;
  getCardAdmin(token: string, id: string): Promise<ApiEnvelope<CardDetailPayload>>;
  createCard(token: string, input: CardFormInput): Promise<ApiEnvelope<WatcherCard>>;
  updateCard(
    token: string,
    id: string,
    input: Partial<Omit<CardFormInput, 'slug'>>
  ): Promise<ApiEnvelope<WatcherCard>>;
  reassignCard(
    token: string,
    id: string,
    options: ReassignOptions
  ): Promise<ApiEnvelope<CardDetailPayload>>;
  deleteCard(token: string, id: string): Promise<ApiEnvelope<{ deletedId: string }>>;
  saveLinks(
    token: string,
    cardId: string,
    links: LinkFormInput[]
  ): Promise<ApiEnvelope<WatcherLink[]>>;
  listAuditLog(token: string): Promise<ApiEnvelope<AuditLogEntry[]>>;
  resetDemoData?(): Promise<ApiEnvelope<{ reset: true }>>;
}
