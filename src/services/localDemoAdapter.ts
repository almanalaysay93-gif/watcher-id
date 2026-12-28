import { createSeedDatabase, type DemoDatabase } from '../lib/seedData';
import { storage } from '../lib/storage';
import { formulaSafe, isAllowedUrl, isValidSlug } from '../lib/validation';
import type {
  ApiEnvelope,
  AuditAction,
  AuditLogEntry,
  CardDetailPayload,
  CardFormInput,
  LinkFormInput,
  PublicWatcherCard,
  ReassignOptions,
  SessionInfo,
  WatcherApi,
  WatcherCard,
  WatcherLink,
} from '../types/watcher';

const DEMO_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function loadDb(): DemoDatabase {
  const saved = storage.getLocal<DemoDatabase>(storage.keys.demoDb);
  if (saved && Array.isArray(saved.cards) && Array.isArray(saved.links) && Array.isArray(saved.auditLog)) {
    return saved;
  }
  const seeded = createSeedDatabase();
  storage.setLocal(storage.keys.demoDb, seeded);
  return seeded;
}

function saveDb(db: DemoDatabase): void {
  storage.setLocal(storage.keys.demoDb, db);
}

function appendAudit(
  db: DemoDatabase,
  cardId: string,
  action: AuditAction,
  summary: string,
  actor = 'skti'
): void {
  const entry: AuditLogEntry = {
    id: makeId('demo-audit'),
    timestamp: new Date().toISOString(),
    card_id: cardId,
    action,
    summary: summary.slice(0, 160),
    actor,
  };
  db.auditLog.unshift(entry);
}

function projectPublicCard(card: WatcherCard, links: WatcherLink[]): PublicWatcherCard {
  const withheld = card.status === 'lost' || card.status === 'inactive';

  const publicLinks = withheld
    ? []
    : links
        .filter((link) => link.card_id === card.id && link.is_enabled && isAllowedUrl(link.url))
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((link) => ({
          id: link.id,
          label: link.label,
          url: link.url,
          category: link.category,
          sort_order: link.sort_order,
        }));

  const view: PublicWatcherCard = {
    slug: card.slug,
    card_code: card.card_code,
    title: withheld ? 'SPMC SKTI Watcher Pass' : card.title,
    status: card.status,
    links: publicLinks,
    updated_at: card.updated_at,
  };

  if (!withheld) {
    if (card.show_watcher_name) view.watcher_name = card.watcher_name;
    if (card.show_patient_label) view.patient_label = card.patient_label;
    if (card.show_patient_room) view.patient_room = card.patient_room;
    if (card.show_ward_unit) view.ward_unit = card.ward_unit;
    if (card.show_contact) view.contact_number = card.contact_number;
    if (card.show_valid_dates) {
      view.valid_from = card.valid_from;
      view.valid_until = card.valid_until;
    }
  }

  return view;
}

function assertDemoSession(token: string): ApiEnvelope<{ username: string; expiresAt: string }> {
  if (!token || !token.startsWith('demo-token-')) {
    return {
      ok: false,
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Local Demo session required. Enter Local Demo Admin to continue.',
      },
    };
  }
  const session = storage.getSession<SessionInfo>(storage.keys.session);
  if (session && session.token === token && session.mode === 'demo') {
    const expiresMs = Date.parse(session.expiresAt);
    if (!Number.isNaN(expiresMs) && expiresMs <= Date.now()) {
      return {
        ok: false,
        error: {
          code: 'AUTH_EXPIRED',
          message: 'Your Local Demo session expired. Please sign in again.',
        },
      };
    }
    return {
      ok: true,
      data: { username: session.username, expiresAt: session.expiresAt },
    };
  }
  return {
    ok: true,
    data: {
      username: 'skti',
      expiresAt: new Date(Date.now() + DEMO_SESSION_DURATION_MS).toISOString(),
    },
  };
}

function stripLeadingQuoteForDisplay(value: string): string {
  if (value.startsWith("'") && /^[=+\-@\t\r]/.test(value.slice(1))) {
    return value.slice(1);
  }
  return value;
}

function sanitizeText(value: string): string {
  return stripLeadingQuoteForDisplay(formulaSafe(value.trim()));
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
}

export function createLocalDemoAdapter(): WatcherApi {
  return {
    mode: 'demo',

    async ping() {
      return {
        ok: true,
        data: { status: 'demo-ok', timestamp: new Date().toISOString() },
      };
    },

    async getPublicCard(slug: string, signal?: AbortSignal) {
      throwIfAborted(signal);
      const normalized = slug.trim().toLowerCase();
      const db = loadDb();
      const card = db.cards.find((c) => c.slug.toLowerCase() === normalized);
      if (!card) {
        return {
          ok: false,
          error: { code: 'NOT_FOUND', message: 'No watcher card found for this NFC link.' },
        };
      }
      return { ok: true, data: projectPublicCard(card, db.links) };
    },

    /**
     * Local Demo authentication accepts username `skti` with any non-empty
     * demo passphrase (or one-click Demo Admin entry). Zero real credentials
     * or hashes are stored or checked in client code.
     */
    async login(username: string, password: string): Promise<ApiEnvelope<SessionInfo>> {
      const user = username.trim().toLowerCase() || 'skti';
      if (user !== 'skti' || password.trim().length === 0) {
        return {
          ok: false,
          error: {
            code: 'AUTH_INVALID',
            message: 'In Local Demo Mode, use username "skti" with any non-empty demo passphrase.',
          },
        };
      }

      const db = loadDb();
      appendAudit(db, '', 'login_success', 'Demo Data: Entered Local Demo Admin session.', 'skti');
      saveDb(db);

      const session: SessionInfo = {
        token: makeId('demo-token'),
        username: 'skti',
        expiresAt: new Date(Date.now() + DEMO_SESSION_DURATION_MS).toISOString(),
        mode: 'demo',
      };
      return { ok: true, data: session };
    },

    async logout(_token: string) {
      return { ok: true, data: { loggedOut: true } };
    },

    async verifySession(token: string) {
      return assertDemoSession(token);
    },

    async listCards(token: string, signal?: AbortSignal) {
      throwIfAborted(signal);
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      const cards = db.cards.map((card) => {
        const cardLinks = db.links.filter((l) => l.card_id === card.id);
        return {
          ...card,
          link_count: cardLinks.length,
          enabled_link_count: cardLinks.filter((l) => l.is_enabled).length,
        };
      });
      return { ok: true, data: cards };
    },

    async getCardAdmin(token: string, id: string, signal?: AbortSignal): Promise<ApiEnvelope<CardDetailPayload>> {
      throwIfAborted(signal);
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      const card = db.cards.find((c) => c.id === id);
      if (!card) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Card not found.' } };
      }
      const links = db.links
        .filter((l) => l.card_id === id)
        .sort((a, b) => a.sort_order - b.sort_order);

      return { ok: true, data: { card, links } };
    },

    async createCard(token: string, input: CardFormInput) {
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const slug = input.slug.trim().toLowerCase();
      if (!isValidSlug(slug)) {
        return {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Slug must be 3-48 lowercase letters, numbers, or hyphens.',
          },
        };
      }

      const db = loadDb();
      if (db.cards.some((c) => c.slug.toLowerCase() === slug)) {
        return {
          ok: false,
          error: { code: 'DUPLICATE_SLUG', message: 'A card with this slug already exists.' },
        };
      }
      const code = sanitizeText(input.card_code);
      if (db.cards.some((c) => c.card_code.toLowerCase() === code.toLowerCase())) {
        return {
          ok: false,
          error: {
            code: 'DUPLICATE_CARD_CODE',
            message: 'A card with this card code already exists.',
          },
        };
      }

      const now = new Date().toISOString();
      const created: WatcherCard = {
        id: makeId('demo-card'),
        slug,
        card_code: code,
        title: sanitizeText(input.title),
        watcher_name: sanitizeText(input.watcher_name),
        patient_label: sanitizeText(input.patient_label),
        patient_room: sanitizeText(input.patient_room),
        ward_unit: sanitizeText(input.ward_unit),
        contact_number: sanitizeText(input.contact_number),
        status: input.status,
        valid_from: input.valid_from.trim(),
        valid_until: input.valid_until.trim(),
        notes: sanitizeText(input.notes),
        show_watcher_name: input.show_watcher_name,
        show_patient_label: input.show_patient_label,
        show_patient_room: input.show_patient_room,
        show_ward_unit: input.show_ward_unit,
        show_contact: input.show_contact,
        show_valid_dates: input.show_valid_dates,
        updated_at: now,
        link_count: 0,
        enabled_link_count: 0,
      };

      db.cards.unshift(created);
      appendAudit(db, created.id, 'create_card', `Created card ${created.card_code}.`);
      saveDb(db);

      return { ok: true, data: created };
    },

    async updateCard(
      token: string,
      id: string,
      input: Partial<Omit<CardFormInput, 'slug'>>
    ) {
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      const idx = db.cards.findIndex((c) => c.id === id);
      if (idx === -1) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Card not found.' } };
      }

      const existing = db.cards[idx];
      const nextCode = input.card_code !== undefined ? sanitizeText(input.card_code) : existing.card_code;

      if (
        db.cards.some(
          (c) => c.id !== id && c.card_code.toLowerCase() === nextCode.toLowerCase()
        )
      ) {
        return {
          ok: false,
          error: {
            code: 'DUPLICATE_CARD_CODE',
            message: 'Another card already uses this card code.',
          },
        };
      }

      const nextStatus = input.status ?? existing.status;
      const updated: WatcherCard = {
        ...existing,
        id: existing.id,
        slug: existing.slug,
        card_code: nextCode,
        title: input.title !== undefined ? sanitizeText(input.title) : existing.title,
        watcher_name:
          input.watcher_name !== undefined ? sanitizeText(input.watcher_name) : existing.watcher_name,
        patient_label:
          input.patient_label !== undefined
            ? sanitizeText(input.patient_label)
            : existing.patient_label,
        patient_room:
          input.patient_room !== undefined ? sanitizeText(input.patient_room) : existing.patient_room,
        ward_unit:
          input.ward_unit !== undefined ? sanitizeText(input.ward_unit) : existing.ward_unit,
        contact_number:
          input.contact_number !== undefined
            ? sanitizeText(input.contact_number)
            : existing.contact_number,
        status: nextStatus,
        valid_from: input.valid_from !== undefined ? input.valid_from.trim() : existing.valid_from,
        valid_until: input.valid_until !== undefined ? input.valid_until.trim() : existing.valid_until,
        notes: input.notes !== undefined ? sanitizeText(input.notes) : existing.notes,
        show_watcher_name: input.show_watcher_name ?? existing.show_watcher_name,
        show_patient_label: input.show_patient_label ?? existing.show_patient_label,
        show_patient_room: input.show_patient_room ?? existing.show_patient_room,
        show_ward_unit: input.show_ward_unit ?? existing.show_ward_unit,
        show_contact: input.show_contact ?? existing.show_contact,
        show_valid_dates: input.show_valid_dates ?? existing.show_valid_dates,
        updated_at: new Date().toISOString(),
      };

      db.cards[idx] = updated;
      const auditAction: AuditAction =
        nextStatus === 'lost' && existing.status !== 'lost' ? 'mark_lost' : 'update_card';
      const summary =
        auditAction === 'mark_lost'
          ? `Marked ${updated.card_code} as lost. Public details withheld.`
          : `Updated card ${updated.card_code}.`;
      appendAudit(db, id, auditAction, summary);
      saveDb(db);

      return { ok: true, data: updated };
    },

    async reassignCard(
      token: string,
      id: string,
      options: ReassignOptions
    ): Promise<ApiEnvelope<CardDetailPayload>> {
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      const idx = db.cards.findIndex((c) => c.id === id);
      if (idx === -1) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Card not found.' } };
      }

      const existing = db.cards[idx];
      const reassigned: WatcherCard = {
        ...existing,
        id: existing.id,
        slug: existing.slug,
        card_code: existing.card_code,
        watcher_name: '',
        patient_label: '',
        patient_room: '',
        contact_number: '',
        status: 'available',
        valid_from: '',
        valid_until: '',
        notes: '',
        show_watcher_name: true,
        show_patient_label: false,
        show_patient_room: false,
        show_ward_unit: true,
        show_contact: false,
        show_valid_dates: true,
        updated_at: new Date().toISOString(),
      };
      db.cards[idx] = reassigned;

      if (options.clearLinks) {
        db.links = db.links.filter((l) => l.card_id !== id);
      }

      const remainingLinks = db.links
        .filter((l) => l.card_id === id)
        .sort((a, b) => a.sort_order - b.sort_order);

      const reassignedWithCounts = {
        ...reassigned,
        link_count: remainingLinks.length,
        enabled_link_count: remainingLinks.filter((l) => l.is_enabled).length,
      };
      db.cards[idx] = reassigned;

      appendAudit(
        db,
        id,
        'reassign_card',
        `Cleared ${reassigned.card_code} for reassignment (${options.clearLinks ? 'links cleared' : 'links kept'}).`
      );
      saveDb(db);

      return { ok: true, data: { card: reassignedWithCounts, links: remainingLinks } };
    },

    async deleteCard(token: string, id: string) {
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      const existing = db.cards.find((c) => c.id === id);
      if (!existing) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Card not found.' } };
      }

      db.cards = db.cards.filter((c) => c.id !== id);
      db.links = db.links.filter((l) => l.card_id !== id);
      appendAudit(db, id, 'delete_card', `Deleted card ${existing.card_code}.`);
      saveDb(db);

      return { ok: true, data: { deletedId: id } };
    },

    async saveLinks(token: string, cardId: string, links: LinkFormInput[]) {
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      const card = db.cards.find((c) => c.id === cardId);
      if (!card) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Card not found.' } };
      }

      const now = new Date().toISOString();
      const savedLinks: WatcherLink[] = [];
      for (let i = 0; i < links.length; i += 1) {
        const item = links[i];
        if (!isAllowedUrl(item.url)) {
          return {
            ok: false,
            error: {
              code: 'INVALID_URL_SCHEME',
              message: `Link "${item.label}" must start with https:, http:, tel:, or mailto:.`,
            },
          };
        }
        savedLinks.push({
          id: item.id?.trim() || makeId('demo-link'),
          card_id: cardId,
          label: sanitizeText(item.label),
          url: item.url.trim(),
          category: item.category,
          sort_order: i,
          is_enabled: item.is_enabled,
          updated_at: now,
        });
      }

      db.links = db.links.filter((l) => l.card_id !== cardId).concat(savedLinks);
      card.updated_at = now;
      appendAudit(db, cardId, 'update_links', `Saved ${savedLinks.length} link(s) for ${card.card_code}.`);
      saveDb(db);

      return { ok: true, data: savedLinks };
    },

    async listAuditLog(token: string, signal?: AbortSignal) {
      throwIfAborted(signal);
      const auth = assertDemoSession(token);
      if (!auth.ok) return auth;

      const db = loadDb();
      return { ok: true, data: [...db.auditLog].slice(0, 200) };
    },

    async resetDemoData() {
      const fresh = createSeedDatabase();
      saveDb(fresh);
      return { ok: true, data: { reset: true } };
    },
  };
}
