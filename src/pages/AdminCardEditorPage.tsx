import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { CardForm } from '../components/CardForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LinksEditor } from '../components/LinksEditor';
import { PublicCardSurface } from '../components/PublicCardSurface';
import { QrCodeModal } from '../components/QrCodeModal';
import { cardFormSchema, linkFormSchema } from '../lib/validation';
import type {
  ApiEnvelope,
  CardDetailPayload,
  CardFormInput,
  LinkFormInput,
  PublicWatcherCard,
  WatcherCard,
  WatcherLink,
} from '../types/watcher';

interface AdminCardEditorPageProps {
  cardId: string | null;
  isOnline: boolean;
  isMutating: boolean;
  onFetchCard: (id: string) => Promise<ApiEnvelope<CardDetailPayload>>;
  onCreateCard: (input: CardFormInput) => Promise<ApiEnvelope<WatcherCard>>;
  onUpdateCard: (
    id: string,
    input: Partial<Omit<CardFormInput, 'slug'>>
  ) => Promise<ApiEnvelope<WatcherCard>>;
  onSaveLinks: (cardId: string, links: LinkFormInput[]) => Promise<ApiEnvelope<WatcherLink[]>>;
  onReassignCard: (id: string, clearLinks: boolean) => Promise<ApiEnvelope<CardDetailPayload>>;
  onDeleteCard: (id: string) => Promise<ApiEnvelope<{ deletedId: string }>>;
  onNavigate: (path: string, replace?: boolean) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const EMPTY_FORM: CardFormInput = {
  slug: '',
  card_code: '',
  title: 'SKTI Watcher Pass',
  watcher_name: '',
  patient_label: '',
  patient_room: '',
  ward_unit: '',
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
};

function toFormInput(card: WatcherCard): CardFormInput {
  return {
    slug: card.slug,
    card_code: card.card_code,
    title: card.title,
    watcher_name: card.watcher_name,
    patient_label: card.patient_label,
    patient_room: card.patient_room,
    ward_unit: card.ward_unit,
    contact_number: card.contact_number,
    status: card.status,
    valid_from: card.valid_from,
    valid_until: card.valid_until,
    notes: card.notes,
    show_watcher_name: card.show_watcher_name,
    show_patient_label: card.show_patient_label,
    show_patient_room: card.show_patient_room,
    show_ward_unit: card.show_ward_unit,
    show_contact: card.show_contact,
    show_valid_dates: card.show_valid_dates,
  };
}

export function AdminCardEditorPage({
  cardId,
  isOnline,
  isMutating,
  onFetchCard,
  onCreateCard,
  onUpdateCard,
  onSaveLinks,
  onReassignCard,
  onDeleteCard,
  onNavigate,
  onNotify,
}: AdminCardEditorPageProps) {
  const isNew = cardId === null;
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedCard, setSavedCard] = useState<WatcherCard | null>(null);
  const [form, setForm] = useState<CardFormInput>(EMPTY_FORM);
  const [links, setLinks] = useState<LinkFormInput[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CardFormInput, string>>>({});
  const [savedLinks, setSavedLinks] = useState<LinkFormInput[]>([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
  const [qrOpen, setQrOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [clearLinks, setClearLinks] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (isNew || !cardId) {
      setSavedCard(null);
      setForm(EMPTY_FORM);
      setLinks([]);
      setSavedLinks([]);
      setFieldErrors({});
      setDirty(false);
      setLoadError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(null);
    void onFetchCard(cardId).then((res) => {
      if (!active) return;
      if (!res.ok) {
        setLoadError(res.error.message);
      } else {
        setSavedCard(res.data.card);
        setForm(toFormInput(res.data.card));
        const mappedLinks = res.data.links.map((l) => ({ ...l }));
        setLinks(mappedLinks);
        setSavedLinks(mappedLinks);
        setDirty(false);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isNew, cardId, onFetchCard]);

  const previewCard: PublicWatcherCard = useMemo(() => {
    const withheld = form.status === 'lost' || form.status === 'inactive';
    return {
      slug: form.slug || 'preview-slug',
      card_code: form.card_code || 'SKTI-W-000',
      title: form.title || 'SKTI Watcher Pass',
      status: form.status,
      watcher_name: !withheld && form.show_watcher_name ? form.watcher_name || undefined : undefined,
      patient_label: !withheld && form.show_patient_label ? form.patient_label || undefined : undefined,
      patient_room: !withheld && form.show_patient_room ? form.patient_room || undefined : undefined,
      ward_unit: !withheld && form.show_ward_unit ? form.ward_unit || undefined : undefined,
      contact_number: !withheld && form.show_contact ? form.contact_number || undefined : undefined,
      valid_from: !withheld && form.show_valid_dates ? form.valid_from || undefined : undefined,
      valid_until: !withheld && form.show_valid_dates ? form.valid_until || undefined : undefined,
      links: withheld
        ? []
        : links
            .filter((l) => l.is_enabled && l.label.trim() && l.url.trim())
            .map((l, idx) => ({
              id: l.id ?? `preview-${idx}`,
              label: l.label,
              url: l.url,
              category: l.category,
              sort_order: idx,
            })),
      updated_at: savedCard?.updated_at ?? new Date().toISOString(),
    };
  }, [form, links, savedCard?.updated_at]);

  const handleSave = async () => {
    const parsedCard = cardFormSchema.safeParse(form);
    if (!parsedCard.success) {
      const nextErrors: Partial<Record<keyof CardFormInput, string>> = {};
      for (const issue of parsedCard.error.issues) {
        const key = issue.path[0] as keyof CardFormInput | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      onNotify('Fix highlighted card fields before saving.', 'error');
      return;
    }

    for (let i = 0; i < links.length; i += 1) {
      const parsedLink = linkFormSchema.safeParse({ ...links[i], sort_order: i });
      if (!parsedLink.success) {
        onNotify(`Link #${i + 1}: ${parsedLink.error.issues[0]?.message ?? 'Invalid link.'}`, 'error');
        return;
      }
    }

    setFieldErrors({});
    if (isNew) {
      const created = await onCreateCard(parsedCard.data);
      if (!created.ok) {
        onNotify(created.error.message, 'error');
        return;
      }
      if (links.length > 0) {
        const linksRes = await onSaveLinks(created.data.id, links);
        if (!linksRes.ok) {
          onNotify(
            `Card ${created.data.card_code} created, but links failed to save: ${linksRes.error.message}`,
            'error'
          );
          onNavigate(`/admin/cards/${encodeURIComponent(created.data.id)}`, true);
          return;
        }
      }
      onNotify(`Created ${created.data.card_code}.`, 'success');
      onNavigate(`/admin/cards/${encodeURIComponent(created.data.id)}`, true);
      return;
    }

    if (!cardId) return;
    const { slug: _slug, ...mutable } = parsedCard.data;
    const updated = await onUpdateCard(cardId, mutable);
    if (!updated.ok) {
      onNotify(updated.error.message, 'error');
      return;
    }
    const linksRes = await onSaveLinks(cardId, links);
    if (!linksRes.ok) {
      onNotify(linksRes.error.message, 'error');
      return;
    }
    setSavedCard(updated.data);
    setForm(toFormInput(updated.data));
    const mappedLinks = linksRes.data.map((l) => ({ ...l }));
    setLinks(mappedLinks);
    setSavedLinks(mappedLinks);
    setDirty(false);
    onNotify(`Saved ${updated.data.card_code}.`, 'success');
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-border-cool bg-surface" />;
  }

  if (loadError) {
    return (
      <div role="alert" className="rounded-xl border border-[#EBB4B6] bg-soft-crimson p-5 text-renal-crimson">
        <p className="font-bold">Unable to load card</p>
        <p className="mt-1 text-sm">{loadError}</p>
        <a href="#/admin" className="mt-4 inline-block text-sm font-semibold underline">
          Back to Cards
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <a
            href="#/admin"
            aria-label="Back to cards directory"
            className="skti-press inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-border-cool bg-surface text-deep-navy hover:bg-canvas"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </a>
          <div>
            <h1 className="text-[22px] font-bold tracking-[-0.02em] text-deep-navy">
              {isNew ? 'New Watcher Card' : savedCard?.card_code ?? 'Edit Card'}
            </h1>
            <p className="text-xs text-ink-muted">
              {dirty ? 'Unsaved changes' : isNew ? 'Define hardware identity and links.' : 'All changes saved.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isNew && savedCard && (
            <>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="skti-press inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] border border-border-cool bg-surface px-3 text-sm font-semibold text-deep-navy hover:bg-canvas cursor-pointer"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                QR
              </button>
              <a
                href={`#/admin/badge/${encodeURIComponent(savedCard.id)}`}
                className="skti-press inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] border border-border-cool bg-surface px-3 text-sm font-semibold text-deep-navy hover:bg-canvas"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Badge
              </a>
            </>
          )}
          <button
            type="button"
            disabled={isMutating || !isOnline}
            onClick={() => void handleSave()}
            className="skti-press inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] bg-teal-primary px-4 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {isMutating ? 'Saving...' : isNew ? 'Create Card' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr] items-start">
        <div className="space-y-5">
          <CardForm
            value={form}
            onChange={(next) => {
              setForm(next);
              setDirty(true);
            }}
            isNew={isNew}
            fieldErrors={fieldErrors}
            disabled={isMutating}
          />
          <LinksEditor
            links={links}
            onChange={(next) => {
              setLinks(next);
              setDirty(true);
            }}
            disabled={isMutating}
          />

          {!isNew && savedCard && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EBB4B6] bg-soft-crimson/40 p-4">
              <div>
                <h2 className="text-sm font-bold text-renal-crimson">Reuse &amp; Danger Actions</h2>
                <p className="text-xs text-ink-body">
                  Clear personal fields to reuse this card with the same QR code, or delete it.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isMutating || !isOnline}
                  onClick={() => {
                    setClearLinks(false);
                    setReassignOpen(true);
                  }}
                  className="skti-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#EBB4B6] bg-surface px-3 text-xs font-semibold text-renal-crimson hover:bg-soft-crimson cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear / Reassign
                </button>
                <button
                  type="button"
                  disabled={isMutating || !isOnline}
                  onClick={() => setDeleteOpen(true)}
                  className="skti-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-renal-crimson px-3 text-xs font-semibold text-white hover:bg-[#7f1013] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-20 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Live Public NFC Preview
          </p>
          <PublicCardSurface card={previewCard} animateMount={false} compact headingLevel="h2" />
        </aside>
      </div>

      {dirty && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="no-print sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-soft-sage bg-surface px-4 py-3 shadow-[var(--shadow-modal)]"
        >
          <p className="text-xs font-semibold text-deep-navy">You have unsaved changes.</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={() => {
                setForm(savedCard ? toFormInput(savedCard) : EMPTY_FORM);
                setLinks(savedLinks.map((l) => ({ ...l })));
                setFieldErrors({});
                setDirty(false);
              }}
              className="skti-press min-h-[44px] rounded-[10px] border border-border-cool bg-surface px-3.5 text-xs font-semibold text-ink-body hover:bg-canvas cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={isMutating || !isOnline}
              onClick={() => void handleSave()}
              className="skti-press min-h-[44px] rounded-[10px] bg-teal-primary px-4 text-xs font-semibold text-white hover:bg-teal-dark cursor-pointer disabled:opacity-60"
            >
              {isMutating ? 'Saving...' : isNew ? 'Create Card' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      <QrCodeModal
        open={qrOpen}
        card={savedCard}
        onClose={() => setQrOpen(false)}
        onNotify={onNotify}
      />

      <ConfirmDialog
        open={reassignOpen}
        title={`Clear / Reassign ${savedCard?.card_code ?? ''}?`}
        description="Removes personal assignment details while preserving id, slug, card code, and QR URL. Card status resets to Available."
        confirmLabel="Clear & Mark Available"
        destructive
        busy={isMutating}
        onCancel={() => setReassignOpen(false)}
        onConfirm={() => {
          if (!savedCard) return;
          void onReassignCard(savedCard.id, clearLinks).then((res) => {
            if (!res.ok) {
              onNotify(res.error.message, 'error');
              return;
            }
            setSavedCard(res.data.card);
            setForm(toFormInput(res.data.card));
            setLinks(res.data.links.map((l) => ({ ...l })));
            setDirty(false);
            setReassignOpen(false);
            onNotify(`${res.data.card.card_code} cleared and ready for next watcher.`, 'success');
          });
        }}
      >
        <label className="flex items-center gap-2 rounded-lg border border-border-cool bg-canvas/60 p-3 text-xs font-medium text-ink-body cursor-pointer">
          <input
            type="checkbox"
            checked={clearLinks}
            onChange={(e) => setClearLinks(e.target.checked)}
            className="h-4 w-4 accent-renal-crimson"
          />
          Also remove existing sub-links
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete ${savedCard?.card_code ?? ''}?`}
        description="Permanently deletes this card and all its sub-links."
        confirmLabel="Delete Card"
        destructive
        busy={isMutating}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          if (!savedCard) return;
          void onDeleteCard(savedCard.id).then((res) => {
            if (!res.ok) {
              onNotify(res.error.message, 'error');
              return;
            }
            onNotify(`Deleted ${savedCard.card_code}.`, 'success');
            onNavigate('/admin', true);
          });
        }}
      />
    </div>
  );
}
