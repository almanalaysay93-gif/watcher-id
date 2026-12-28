import type { CSSProperties } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ExternalLink,
  FileText,
  Info,
  Link2,
  MapPin,
  Nfc,
  Phone,
  ShieldAlert,
  User,
} from 'lucide-react';
import { SKTI_LOGO_RELATIVE_PATH } from '../lib/qr';
import { isAllowedUrl } from '../lib/validation';
import type { LinkCategory, PublicWatcherCard } from '../types/watcher';
import { StatusBadge } from './StatusBadge';

interface PublicCardSurfaceProps {
  card: PublicWatcherCard;
  animateMount?: boolean;
  compact?: boolean;
  headingLevel?: 'h1' | 'h2';
}

const CATEGORY_ICON: Record<LinkCategory, typeof Link2> = {
  general: Link2,
  instructions: BookOpen,
  contact: Phone,
  forms: FileText,
  emergency: AlertTriangle,
};

const CATEGORY_LABEL: Record<LinkCategory, string> = {
  general: 'Link',
  instructions: 'Guide',
  contact: 'Contact',
  forms: 'Form',
  emergency: 'Emergency',
};

function formatDateRange(from?: string, until?: string): string | null {
  if (!from && !until) return null;
  if (from && until) return `${from} to ${until}`;
  if (from) return `From ${from}`;
  return `Until ${until}`;
}

export function PublicCardSurface({
  card,
  animateMount = true,
  compact = false,
  headingLevel = 'h1',
}: PublicCardSurfaceProps) {
  const HeadingTag = headingLevel;
  const isWithheld = card.status === 'lost' || card.status === 'inactive';
  const validRange = formatDateRange(card.valid_from, card.valid_until);

  const detailRows: Array<{ label: string; value: string; icon: typeof User; mono?: boolean }> = [];
  if (!isWithheld) {
    if (card.watcher_name) {
      detailRows.push({ label: 'Authorized Watcher', value: card.watcher_name, icon: User });
    }
    if (card.ward_unit) {
      detailRows.push({ label: 'Ward / Unit', value: card.ward_unit, icon: MapPin });
    }
    if (card.patient_label) {
      detailRows.push({ label: 'Patient Reference', value: card.patient_label, icon: Info });
    }
    if (card.patient_room) {
      detailRows.push({ label: 'Room / Bed', value: card.patient_room, icon: MapPin, mono: true });
    }
    if (card.contact_number) {
      detailRows.push({
        label: 'Contact Number',
        value: card.contact_number,
        icon: Phone,
        mono: true,
      });
    }
    if (validRange) {
      detailRows.push({ label: 'Validity Period', value: validRange, icon: Calendar, mono: true });
    }
  }

  const visibleLinks = isWithheld
    ? []
    : [...card.links]
        .filter((link) => isAllowedUrl(link.url))
        .sort((a, b) => a.sort_order - b.sort_order);

  const formattedUpdated = card.updated_at ? card.updated_at.slice(0, 10) : '';

  return (
    <article
      className={`skti-card-surface overflow-hidden ring-1 ring-soft-sage/70 ${
        animateMount ? 'skti-card-enter' : ''
      }`}
    >
      {/* Crisp Deep Teal physical credential header band */}
      <div
        className={`flex items-center gap-3 border-b border-soft-sage bg-teal-primary px-4 ${
          compact ? 'py-3' : 'py-3.5'
        } ${animateMount ? 'skti-header-sheen' : ''}`}
      >
        <div
          className={`shrink-0 rounded-full border border-soft-sage bg-surface p-0.5 ${
            animateMount ? 'skti-nfc-halo' : ''
          }`}
        >
          <img
            src={SKTI_LOGO_RELATIVE_PATH}
            alt="SPMC Kidney and Transplant Institute seal"
            className={`${compact ? 'h-10 w-10' : 'h-12 w-12'} rounded-full object-contain bg-surface`}
          />
        </div>
        <div className="min-w-0 flex-1 text-white">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-teal-mist">
            SPMC · SKTI
          </p>
          <p className="truncate text-sm font-semibold leading-tight">
            Watcher Identification Pass
          </p>
        </div>
      </div>

      {/* Card body (no-photo institutional layout) */}
      <div className={compact ? 'p-4' : 'p-5'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="skti-card-code-chip inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold">
            <Nfc className="h-3.5 w-3.5 text-teal-primary" aria-hidden="true" />
            {card.card_code}
          </span>
          <StatusBadge status={card.status} />
        </div>

        <HeadingTag
          className={`mt-3 font-bold tracking-[-0.02em] text-deep-navy leading-tight ${
            compact ? 'text-xl' : 'text-2xl'
          }`}
        >
          {card.title}
        </HeadingTag>

        {card.status === 'lost' && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#EBB4B6] bg-soft-crimson p-4 text-renal-crimson"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold">Card Reported Lost</p>
                <p className="mt-1 text-xs leading-relaxed">
                  Personal pass details and quick links are withheld. Do not honor this card.
                  Please return it to the SPMC SKTI Security or Guard Desk.
                </p>
              </div>
            </div>
          </div>
        )}

        {card.status === 'inactive' && (
          <div className="mt-4 rounded-xl border border-[#CBD5E1] bg-[#F1F5F9] p-4 text-[#475569]">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-deep-navy">Pass Currently Inactive</p>
                <p className="mt-1 text-xs leading-relaxed">
                  This reusable watcher card is temporarily deactivated. Contact the SKTI desk for
                  an active pass.
                </p>
              </div>
            </div>
          </div>
        )}

        {detailRows.length > 0 && (
          <dl className="mt-4 divide-y divide-border-cool rounded-xl border border-border-cool bg-canvas/55">
            {detailRows.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className="flex items-start gap-2.5 px-3.5 py-2.5">
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-teal-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <dt className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-muted">
                      {row.label}
                    </dt>
                    <dd
                      className={`mt-0.5 text-sm font-semibold text-deep-navy break-words ${
                        row.mono ? 'font-mono tabular-nums text-[13px]' : ''
                      }`}
                    >
                      {row.value}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
        )}

        {!isWithheld && (
          <section className="mt-5" aria-label="Watcher quick links">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Quick Links
            </h2>
            {visibleLinks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-cool bg-canvas/60 px-4 py-5 text-center text-xs text-ink-muted">
                No public links are currently enabled on this pass.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {visibleLinks.map((link, index) => {
                  const Icon = CATEGORY_ICON[link.category] ?? Link2;
                  const isExternalHttp = /^https?:\/\//i.test(link.url.trim());
                  const isEmergency = link.category === 'emergency';

                  return (
                    <a
                      key={link.id}
                      href={link.url}
                      target={isExternalHttp ? '_blank' : undefined}
                      rel={isExternalHttp ? 'noopener noreferrer' : undefined}
                      style={{ '--stagger-index': index } as CSSProperties}
                      className={`skti-press skti-press-lift flex min-h-[48px] w-full items-center gap-3 rounded-[10px] border px-3.5 py-2.5 text-left ${
                        animateMount ? 'skti-link-stagger' : ''
                      } ${
                        isEmergency
                          ? 'border-[#EBB4B6] bg-soft-crimson/60 text-renal-crimson hover:bg-soft-crimson'
                          : 'border-border-cool bg-surface text-deep-navy hover:border-soft-sage hover:bg-teal-mist/45'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isEmergency
                            ? 'bg-renal-crimson/10 text-renal-crimson'
                            : 'bg-teal-mist text-teal-primary'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold leading-snug">
                          {link.label}
                        </span>
                        <span
                          className={`block text-[11px] font-medium ${
                            isEmergency ? 'text-renal-crimson/80' : 'text-ink-muted'
                          }`}
                        >
                          {CATEGORY_LABEL[link.category]}
                        </span>
                      </span>
                      <ExternalLink
                        className={`h-4 w-4 shrink-0 ${
                          isEmergency ? 'text-renal-crimson/70' : 'text-ink-muted'
                        }`}
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <footer className="mt-5 flex items-center justify-between gap-2 border-t border-border-cool pt-3 text-[11px] text-ink-muted">
          <span className="font-mono tabular-nums truncate">#/c/{card.slug}</span>
          {formattedUpdated && (
            <span className="tabular-nums shrink-0">Updated {formattedUpdated}</span>
          )}
        </footer>
      </div>
    </article>
  );
}
