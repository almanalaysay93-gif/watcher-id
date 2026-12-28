import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { QrCodeModal } from '../components/QrCodeModal';
import { StatusBadge } from '../components/StatusBadge';
import { buildPublicCardUrl } from '../lib/validation';
import type { CardStatus, WatcherCard } from '../types/watcher';

interface AdminDirectoryPageProps {
  cards: WatcherCard[];
  status: 'idle' | 'loading' | 'success' | 'empty' | 'error' | 'offline';
  error: string | null;
  isMutating: boolean;
  onRefresh: () => Promise<void>;
  onReassign: (id: string, clearLinks: boolean) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

type FilterValue = 'all' | CardStatus;

export function AdminDirectoryPage({
  cards,
  status,
  error,
  isMutating,
  onRefresh,
  onReassign,
  onDelete,
  onNotify,
}: AdminDirectoryPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');
  const [qrCard, setQrCard] = useState<WatcherCard | null>(null);
  const [reassignTarget, setReassignTarget] = useState<WatcherCard | null>(null);
  const [clearLinksOnReassign, setClearLinksOnReassign] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WatcherCard | null>(null);

  useEffect(() => {
    void onRefresh();
  }, [onRefresh]);

  const counts = useMemo(() => {
    return {
      all: cards.length,
      available: cards.filter((c) => c.status === 'available').length,
      assigned: cards.filter((c) => c.status === 'assigned').length,
      inactive: cards.filter((c) => c.status === 'inactive').length,
      lost: cards.filter((c) => c.status === 'lost').length,
    };
  }, [cards]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((card) => {
      if (filter !== 'all' && card.status !== filter) return false;
      if (!q) return true;
      return (
        card.card_code.toLowerCase().includes(q) ||
        card.slug.toLowerCase().includes(q) ||
        card.title.toLowerCase().includes(q) ||
        card.watcher_name.toLowerCase().includes(q) ||
        card.patient_room.toLowerCase().includes(q) ||
        card.ward_unit.toLowerCase().includes(q)
      );
    });
  }, [cards, query, filter]);

  const isSearching = query.trim().length > 0 || filter !== 'all';

  const handleCopy = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(buildPublicCardUrl(slug));
      onNotify(`Copied permanent NFC link for ${slug}.`, 'success');
    } catch {
      onNotify('Copy failed. Open the QR modal to copy manually.', 'error');
    }
  };

  const filterChips: Array<{ value: FilterValue; label: string; count: number }> = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'available', label: 'Available', count: counts.available },
    { value: 'assigned', label: 'Assigned', count: counts.assigned },
    { value: 'inactive', label: 'Inactive', count: counts.inactive },
    { value: 'lost', label: 'Lost', count: counts.lost },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-deep-navy">
            Watcher Cards
          </h1>
          <p className="text-xs text-ink-muted">
            Manage reusable NFC watcher passes without changing physical card slugs or QR codes.
          </p>
        </div>
        <a
          href="#/admin/cards/new"
          className="skti-press inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-teal-primary px-4 py-2 text-sm font-semibold text-white hover:bg-teal-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Card
        </a>
      </div>

      {/* Scannable stat strip / filter bar */}
      <div className="rounded-xl border border-border-cool bg-surface p-3.5 sm:p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by code, slug, title, watcher, or ward..."
            aria-label="Search watcher cards"
            className="min-h-[44px] w-full rounded-[10px] border border-border-cool bg-canvas/50 pr-3 pl-9 text-sm text-deep-navy"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {filterChips.map((chip) => {
            const active = filter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => setFilter(chip.value)}
                className={`skti-press inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold cursor-pointer ${
                  active
                    ? 'border-teal-primary bg-teal-mist text-teal-dark'
                    : 'border-border-cool bg-surface text-ink-body hover:bg-canvas'
                }`}
              >
                {chip.label}
                <span className="font-mono tabular-nums opacity-80">{chip.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {status === 'loading' && (
        <div className="space-y-2.5" aria-label="Loading cards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl border border-border-cool bg-surface" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#EBB4B6] bg-soft-crimson p-4 text-sm text-renal-crimson">
          <p className="font-semibold">Could not load cards</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      )}

      {status !== 'loading' && status !== 'error' && filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-border-cool bg-surface px-6 py-10 text-center">
          <p className="text-sm font-semibold text-deep-navy">No matching watcher cards</p>
          <p className="mt-1 text-xs text-ink-muted">
            {isSearching
              ? 'Clear your search or status filter.'
              : 'Create your first reusable NFC pass.'}
          </p>
          {isSearching ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="skti-press mt-4 inline-flex min-h-[44px] items-center rounded-[10px] border border-border-cool bg-canvas px-4 text-sm font-semibold text-deep-navy hover:bg-teal-mist cursor-pointer"
            >
              Reset Filters
            </button>
          ) : (
            <a
              href="#/admin/cards/new"
              className="skti-press mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-teal-primary px-4 text-sm font-semibold text-white hover:bg-teal-dark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Card
            </a>
          )}
        </div>
      )}

      {/* Card list */}
      {status !== 'loading' && status !== 'error' && filtered.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((card, index) => (
            <article
              key={card.id}
              style={{ '--stagger-index': index } as CSSProperties}
              className={`rounded-xl border border-border-cool bg-surface p-4 hover:border-soft-sage transition-colors ${
                !isSearching ? 'skti-dir-stagger' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="skti-card-code-chip px-2 py-0.5 text-xs font-semibold">
                  {card.card_code}
                </span>
                <StatusBadge status={card.status} />
              </div>

              <h2 className="mt-2 text-base font-bold text-deep-navy leading-snug">
                {card.title}
              </h2>
              <p className="mt-1 text-xs text-ink-body">
                {card.watcher_name || 'Unassigned'}
                {card.ward_unit ? ` · ${card.ward_unit}` : ''}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                #/c/{card.slug} · {card.enabled_link_count ?? 0} active links
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-border-cool pt-3">
                <a
                  href={`#/admin/cards/${encodeURIComponent(card.id)}`}
                  className="skti-press inline-flex min-h-[44px] items-center gap-1 rounded-[8px] bg-teal-primary px-3.5 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </a>
                <button
                  type="button"
                  onClick={() => setQrCard(card)}
                  aria-label={`Show QR code for ${card.card_code}`}
                  className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[8px] border border-border-cool bg-surface px-2.5 text-xs font-semibold text-deep-navy hover:bg-canvas cursor-pointer"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  QR
                </button>
                <a
                  href={`#/admin/badge/${encodeURIComponent(card.id)}`}
                  aria-label={`Print badge for ${card.card_code}`}
                  className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-border-cool bg-surface text-ink-body hover:bg-canvas"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(card.slug)}
                  aria-label={`Copy NFC link for ${card.card_code}`}
                  className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-border-cool bg-surface text-ink-body hover:bg-canvas cursor-pointer"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={`#/c/${encodeURIComponent(card.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Preview public card ${card.card_code}`}
                  className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-border-cool bg-surface text-ink-body hover:bg-canvas"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <div className="ml-auto flex items-center gap-1.5 pl-2 border-l border-border-cool">
                  <button
                    type="button"
                    onClick={() => {
                      setClearLinksOnReassign(false);
                      setReassignTarget(card);
                    }}
                    title="Clear & Reassign"
                    aria-label={`Clear and reassign ${card.card_code}`}
                    className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-soft-sage bg-teal-mist/50 text-teal-dark hover:bg-teal-mist cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(card)}
                    title="Delete card"
                    aria-label={`Delete ${card.card_code}`}
                    className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-border-cool bg-surface text-renal-crimson hover:border-[#EBB4B6] hover:bg-soft-crimson cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <QrCodeModal
        open={Boolean(qrCard)}
        card={qrCard}
        onClose={() => setQrCard(null)}
        onNotify={onNotify}
      />

      <ConfirmDialog
        open={Boolean(reassignTarget)}
        title={`Clear / Reassign ${reassignTarget?.card_code ?? ''}?`}
        description="Removes watcher name, patient label, room, contact, validity dates, and notes. Keeps id, slug, card code, and QR URL permanently intact and marks status Available."
        confirmLabel="Clear & Mark Available"
        destructive
        busy={isMutating}
        onCancel={() => setReassignTarget(null)}
        onConfirm={() => {
          if (!reassignTarget) return;
          void onReassign(reassignTarget.id, clearLinksOnReassign).then((ok) => {
            if (ok) setReassignTarget(null);
          });
        }}
      >
        <label className="flex items-center gap-2 rounded-lg border border-border-cool bg-canvas/60 p-3 text-xs font-medium text-ink-body cursor-pointer">
          <input
            type="checkbox"
            checked={clearLinksOnReassign}
            onChange={(e) => setClearLinksOnReassign(e.target.checked)}
            className="h-4 w-4 accent-renal-crimson"
          />
          Also remove existing sub-links on this card
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.card_code ?? ''}?`}
        description="Permanently removes this card record and its sub-links. Any physical NFC tag pointing to this slug will show Pass Not Found."
        confirmLabel="Delete Card"
        destructive
        busy={isMutating}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          void onDelete(deleteTarget.id).then((ok) => {
            if (ok) setDeleteTarget(null);
          });
        }}
      />
    </div>
  );
}
