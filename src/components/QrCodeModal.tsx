import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import {
  downloadQrPng,
  downloadQrSvg,
  loadEmblemDataUri,
  QR_BACKGROUND,
  QR_DEFAULT_FOREGROUND,
  QR_TEAL_FOREGROUND,
} from '../lib/qr';
import { buildPublicCardUrl } from '../lib/validation';
import type { WatcherCard } from '../types/watcher';

interface QrCodeModalProps {
  open: boolean;
  card: Pick<WatcherCard, 'id' | 'slug' | 'card_code' | 'title'> | null;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function QrCodeModal({ open, card, onClose, onNotify }: QrCodeModalProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [fgColor, setFgColor] = useState<string>(QR_DEFAULT_FOREGROUND);
  const [includeSeal, setIncludeSeal] = useState(true);
  const [emblemUri, setEmblemUri] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);

  useEffect(() => {
    if (!open) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    let active = true;
    void loadEmblemDataUri().then((uri) => {
      if (active) setEmblemUri(uri);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'Tab' && panelRef.current) {
        const items = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open || !card) return null;

  const publicUrl = buildPublicCardUrl(card.slug);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      onNotify?.('Permanent NFC URL copied.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.('Could not copy URL automatically. Select and copy it below.', 'error');
    }
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    downloadQrSvg(svgRef.current, card.slug);
    onNotify?.(`Downloaded skti-qr-${card.slug}.svg`, 'success');
  };

  const handleDownloadPng = async () => {
    if (!svgRef.current) return;
    setExportingPng(true);
    try {
      await downloadQrPng(svgRef.current, card.slug, 1024);
      onNotify?.(`Downloaded 1024px skti-qr-${card.slug}.png`, 'success');
    } catch {
      onNotify?.('PNG export failed. Try downloading SVG instead.', 'error');
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div
        className="skti-modal-backdrop fixed inset-0 bg-[#121A4A]/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className="skti-modal-panel relative z-10 w-full max-w-md rounded-2xl border border-border-cool bg-surface p-6 shadow-[var(--shadow-modal)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="skti-card-code-chip inline-block px-2 py-0.5 text-xs font-semibold">
              {card.card_code}
            </span>
            <h2 id="qr-modal-title" className="mt-2 text-lg font-bold text-deep-navy">
              Permanent QR Code
            </h2>
            <p className="text-xs text-ink-muted">{card.title}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="-mt-2 -mr-2 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-deep-navy cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-xl border border-soft-sage bg-surface p-5">
          <QRCodeSVG
            ref={svgRef}
            value={publicUrl}
            size={216}
            level="H"
            includeMargin
            bgColor={QR_BACKGROUND}
            fgColor={fgColor}
            imageSettings={
              includeSeal && emblemUri
                ? { src: emblemUri, height: 40, width: 40, excavate: true }
                : undefined
            }
          />
          <p className="mt-3 w-full break-all border-t border-border-cool pt-3 text-center font-mono text-[11px] text-ink-muted tabular-nums">
            {publicUrl}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-ink-body">Color:</span>
            <button
              type="button"
              onClick={() => setFgColor(QR_DEFAULT_FOREGROUND)}
              className={`min-h-[32px] rounded-full border px-3 font-medium cursor-pointer ${
                fgColor === QR_DEFAULT_FOREGROUND
                  ? 'border-deep-navy bg-deep-navy text-white'
                  : 'border-border-cool bg-surface text-ink-body'
              }`}
            >
              Navy
            </button>
            <button
              type="button"
              onClick={() => setFgColor(QR_TEAL_FOREGROUND)}
              className={`min-h-[32px] rounded-full border px-3 font-medium cursor-pointer ${
                fgColor === QR_TEAL_FOREGROUND
                  ? 'border-teal-primary bg-teal-primary text-white'
                  : 'border-border-cool bg-surface text-ink-body'
              }`}
            >
              Teal
            </button>
          </div>

          <label className="inline-flex items-center gap-2 font-medium text-ink-body cursor-pointer">
            <input
              type="checkbox"
              checked={includeSeal}
              onChange={(e) => setIncludeSeal(e.target.checked)}
              className="h-4 w-4 accent-teal-primary"
            />
            Center SKTI seal
          </label>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleDownloadSvg()}
            className="skti-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-border-cool bg-surface px-3 text-sm font-semibold text-deep-navy hover:bg-canvas cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            SVG
          </button>
          <button
            type="button"
            disabled={exportingPng}
            onClick={() => void handleDownloadPng()}
            className="skti-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-teal-primary px-3 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {exportingPng ? 'Exporting...' : 'PNG 1024px'}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyUrl()}
            className="skti-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-border-cool bg-surface px-3 text-sm font-semibold text-ink-body hover:bg-canvas cursor-pointer"
          >
            {copied ? (
              <Check className="h-4 w-4 text-clinical-green" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy URL'}
          </button>
          <a
            href={`#/admin/badge/${encodeURIComponent(card.id)}`}
            onClick={onClose}
            className="skti-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-soft-sage bg-soft-green px-3 text-sm font-semibold text-[#2C543A] hover:bg-[#dcebe1]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Badge
          </a>
        </div>
      </div>
    </div>
  );
}
