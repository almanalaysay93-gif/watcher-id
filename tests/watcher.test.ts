import { createElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../src/components/StatusBadge';
import {
  cardFormSchema,
  formulaSafe,
  generateSlug,
  isAllowedUrl,
  isValidSlug,
  linkFormSchema,
} from '../src/lib/validation';
import { storage } from '../src/lib/storage';
import { sanitizeQrFilename } from '../src/lib/qr';
import { createLocalDemoAdapter } from '../src/services/localDemoAdapter';

describe('validation utilities', () => {
  it('allows only https, http, tel, and mailto URL schemes', () => {
    expect(isAllowedUrl('https://spmc.doh.gov.ph/')).toBe(true);
    expect(isAllowedUrl('http://example.org/info')).toBe(true);
    expect(isAllowedUrl('tel:+63822272731')).toBe(true);
    expect(isAllowedUrl('mailto:desk@example.org')).toBe(true);

    expect(isAllowedUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isAllowedUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isAllowedUrl('file:///etc/passwd')).toBe(false);
    expect(isAllowedUrl('')).toBe(false);
  });

  it('generates and validates permanent card slugs', () => {
    expect(generateSlug('SKTI-W-007')).toBe('skti-w-007');
    expect(generateSlug('  Ward B / Pass #12  ')).toBe('ward-b-pass-12');
    expect(isValidSlug('skti-w-001')).toBe(true);
    expect(isValidSlug('ab')).toBe(false);
    expect(isValidSlug('-bad-start')).toBe(false);
    expect(isValidSlug('has space')).toBe(false);
  });

  it('prefixes formula-injection characters with a single quote', () => {
    expect(formulaSafe('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(formulaSafe('+1234')).toBe("'+1234");
    expect(formulaSafe('-cmd')).toBe("'-cmd");
    expect(formulaSafe('@mention')).toBe("'@mention");
    expect(formulaSafe('\ttabbed')).toBe("'\ttabbed");
    expect(formulaSafe('\rcarriage')).toBe("'\rcarriage");
    expect(formulaSafe('Safe label')).toBe('Safe label');
  });

  it('renders StatusBadge safely for unexpected status values', () => {
    render(createElement(StatusBadge, { status: 'archived_legacy' }));
    expect(screen.getByText('archived_legacy')).toBeTruthy();
  });

  it('validates cardFormSchema date ordering and linkFormSchema URL allowlist', () => {
    const validCard = cardFormSchema.safeParse({
      slug: 'skti-w-010',
      card_code: 'SKTI-W-010',
      title: 'Test Watcher Pass',
      watcher_name: 'Demo Holder',
      patient_label: '',
      patient_room: '',
      ward_unit: 'Kidney Ward',
      contact_number: '',
      status: 'available',
      valid_from: '2026-12-20',
      valid_until: '2026-12-30',
      notes: '',
      show_watcher_name: true,
      show_patient_label: false,
      show_patient_room: false,
      show_ward_unit: true,
      show_contact: false,
      show_valid_dates: true,
    });
    expect(validCard.success).toBe(true);

    const badDateCard = cardFormSchema.safeParse({
      slug: 'skti-w-011',
      card_code: 'SKTI-W-011',
      title: 'Bad Date Pass',
      watcher_name: '',
      patient_label: '',
      patient_room: '',
      ward_unit: '',
      contact_number: '',
      status: 'available',
      valid_from: '2026-12-30',
      valid_until: '2026-12-20',
      notes: '',
      show_watcher_name: true,
      show_patient_label: false,
      show_patient_room: false,
      show_ward_unit: true,
      show_contact: false,
      show_valid_dates: true,
    });
    expect(badDateCard.success).toBe(false);

    const badLink = linkFormSchema.safeParse({
      label: 'Unsafe',
      url: 'javascript:alert(1)',
      category: 'general',
      sort_order: 0,
      is_enabled: true,
    });
    expect(badLink.success).toBe(false);
  });

  it('sanitizes QR download filenames safely', () => {
    expect(sanitizeQrFilename('SKTI-W-001', 'png')).toBe('skti-qr-skti-w-001.png');
    expect(sanitizeQrFilename('../evil/path', 'svg')).toBe('skti-qr-evil-path.svg');
  });
});

describe('storage wrapper', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('reads, writes, and removes typed JSON values safely', () => {
    storage.setLocal(storage.keys.demoDb, { ok: true });
    expect(storage.getLocal<{ ok: boolean }>(storage.keys.demoDb)).toEqual({ ok: true });
    storage.removeLocal(storage.keys.demoDb);
    expect(storage.getLocal(storage.keys.demoDb)).toBeNull();
  });
});

describe('localDemoAdapter CRUD, privacy, reassign, and audit log', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('strips internal notes and withholds lost card fields/links on public view', async () => {
    const adapter = createLocalDemoAdapter();

    const active = await adapter.getPublicCard('skti-w-001');
    expect(active.ok).toBe(true);
    if (active.ok) {
      expect('notes' in active.data).toBe(false);
      expect(active.data.patient_label).toBeUndefined();
      expect(active.data.patient_room).toBeUndefined();
      expect(active.data.contact_number).toBeUndefined();
      expect(active.data.links.length).toBeGreaterThan(0);
    }

    const lost = await adapter.getPublicCard('skti-w-006');
    expect(lost.ok).toBe(true);
    if (lost.ok) {
      expect(lost.data.status).toBe('lost');
      expect(lost.data.watcher_name).toBeUndefined();
      expect(lost.data.links).toEqual([]);
    }
  });

  it('supports login, create, reassign preserving id/slug/card_code, mark_lost audit, and delete', async () => {
    const adapter = createLocalDemoAdapter();
    const login = await adapter.login('skti', 'demo-pass');
    expect(login.ok).toBe(true);
    if (!login.ok) return;
    const token = login.data.token;

    const created = await adapter.createCard(token, {
      slug: 'skti-w-099',
      card_code: 'SKTI-W-099',
      title: 'Unit Test Pass',
      watcher_name: 'Test Holder',
      patient_label: 'Demo Case 999',
      patient_room: 'KW-999',
      ward_unit: 'Kidney Ward',
      contact_number: '0917-999-9999',
      status: 'assigned',
      valid_from: '2026-12-28',
      valid_until: '2026-12-31',
      notes: 'Secret internal test note',
      show_watcher_name: true,
      show_patient_label: false,
      show_patient_room: false,
      show_ward_unit: true,
      show_contact: false,
      show_valid_dates: true,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const reassigned = await adapter.reassignCard(token, created.data.id, { clearLinks: true });
    expect(reassigned.ok).toBe(true);
    if (reassigned.ok) {
      expect(reassigned.data.card.id).toBe(created.data.id);
      expect(reassigned.data.card.slug).toBe('skti-w-099');
      expect(reassigned.data.card.card_code).toBe('SKTI-W-099');
      expect(reassigned.data.card.status).toBe('available');
      expect(reassigned.data.card.watcher_name).toBe('');
      expect(reassigned.data.card.notes).toBe('');
    }

    const lostUpdate = await adapter.updateCard(token, created.data.id, { status: 'lost' });
    expect(lostUpdate.ok).toBe(true);

    const audit = await adapter.listAuditLog(token);
    expect(audit.ok).toBe(true);
    if (audit.ok) {
      const actions = audit.data.map((entry) => entry.action);
      expect(actions).toContain('create_card');
      expect(actions).toContain('reassign_card');
      expect(actions).toContain('mark_lost');
    }

    const deleted = await adapter.deleteCard(token, created.data.id);
    expect(deleted.ok).toBe(true);
  });
});
