import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Nfc, Printer } from 'lucide-react';
import {
  loadEmblemDataUri,
  QR_BACKGROUND,
  QR_DEFAULT_FOREGROUND,
  SKTI_LOGO_RELATIVE_PATH,
} from '../lib/qr';
import { buildPublicCardUrl } from '../lib/validation';
import type { ApiEnvelope, CardDetailPayload, WatcherCard } from '../types/watcher';

interface AdminBadgePageProps {
  cardId: string;
  onFetchCard: (id: string) => Promise<ApiEnvelope<CardDetailPayload>>;
}

export function AdminBadgePage({ cardId, onFetchCard }: AdminBadgePageProps) {
  const [card, setCard] = useState<WatcherCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emblemUri, setEmblemUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadEmblemDataUri().then((uri) => {
      if (active) setEmblemUri(uri);
    });
    void onFetchCard(cardId).then((res) => {
      if (!active) return;
      if (res.ok) {
        setCard(res.data.card);
      } else {
        setError(res.error.message);
      }
    });
    return () => {
      active = false;
    };
  }, [cardId, onFetchCard]);

  if (error) {
    return (
      <div className="no-print rounded-xl border border-[#EBB4B6] bg-soft-crimson p-5 text-sm text-renal-crimson">
        <p className="font-bold">Could not load badge</p>
        <p className="mt-1">{error}</p>
        <a href="#/admin" className="mt-3 inline-block font-semibold underline">
          Back to Cards
        </a>
      </div>
    );
  }

  if (!card) {
    return <div className="h-64 animate-pulse rounded-xl border border-border-cool bg-surface" />;
  }

  const publicUrl = buildPublicCardUrl(card.slug);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <a
            href={`#/admin/cards/${encodeURIComponent(card.id)}`}
            aria-label="Back to card editor"
            className="skti-press inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-border-cool bg-surface text-deep-navy hover:bg-canvas"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </a>
          <div>
            <h1 className="text-[22px] font-bold text-deep-navy">Printable CR80 Badge</h1>
            <p className="text-xs text-ink-muted">
              Standard physical card size (85.6mm &times; 54mm). Enable background graphics when
              printing.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="skti-press inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-teal-primary px-4 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print Badge
        </button>
      </div>

      <div className="skti-print-root flex justify-center overflow-x-auto rounded-2xl border border-border-cool bg-surface p-4 sm:p-8">
        <div className="skti-cr80-badge shrink-0 shadow-[var(--shadow-card)]">
          {/* Top teal institutional band */}
          <div
            className="flex items-center gap-2 border-b border-soft-sage px-3 py-2 text-white"
            style={{ backgroundColor: '#1A6B78' }}
          >
            <img
              src={SKTI_LOGO_RELATIVE_PATH}
              alt="SPMC SKTI seal"
              className="h-8 w-8 rounded-full border border-soft-sage bg-surface object-contain"
            />
            <div className="min-w-0">
              <p className="text-[7pt] font-semibold uppercase tracking-[0.08em] text-teal-mist leading-none">
                SPMC · Kidney &amp; Transplant Institute
              </p>
              <p className="mt-0.5 text-[9pt] font-bold leading-tight">
                SKTI Watcher Pass
              </p>
            </div>
          </div>

          {/* Center identity + QR */}
          <div className="flex flex-1 items-center justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded border border-border-cool bg-canvas px-1.5 py-0.5 font-mono text-[8pt] font-semibold text-deep-navy tabular-nums">
                <Nfc className="h-3 w-3 text-teal-primary" aria-hidden="true" />
                {card.card_code}
              </span>
              <p className="text-[9.5pt] font-bold leading-snug text-deep-navy">
                {card.title}
              </p>
              <p className="text-[6.8pt] leading-snug text-ink-body">
                Tap NFC phone or scan QR code to verify active pass &amp; instructions.
              </p>
            </div>

            <div className="shrink-0 rounded border border-soft-sage bg-surface p-1">
              <QRCodeSVG
                value={publicUrl}
                size={84}
                level="H"
                includeMargin={false}
                bgColor={QR_BACKGROUND}
                fgColor={QR_DEFAULT_FOREGROUND}
                imageSettings={
                  emblemUri
                    ? { src: emblemUri, height: 18, width: 18, excavate: true }
                    : undefined
                }
              />
            </div>
          </div>

          {/* Footer URL */}
          <div className="border-t border-border-cool bg-canvas/70 px-3 py-1 flex items-center justify-between text-[6.5pt] text-ink-muted">
            <span className="font-mono tabular-nums truncate">#/c/{card.slug}</span>
            <span className="shrink-0 font-semibold text-deep-navy">Reusable Card</span>
          </div>
        </div>
      </div>
    </div>
  );
}
