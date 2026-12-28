import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Link2, Plus, Trash2 } from 'lucide-react';
import { isAllowedUrl } from '../lib/validation';
import type { LinkCategory, LinkFormInput } from '../types/watcher';

interface LinksEditorProps {
  links: LinkFormInput[];
  onChange: (next: LinkFormInput[]) => void;
  disabled?: boolean;
}

const CATEGORIES: Array<{ value: LinkCategory; label: string }> = [
  { value: 'general', label: 'General' },
  { value: 'instructions', label: 'Instructions' },
  { value: 'contact', label: 'Contact' },
  { value: 'forms', label: 'Forms' },
  { value: 'emergency', label: 'Emergency' },
];

export function LinksEditor({ links, onChange, disabled = false }: LinksEditorProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState<LinkCategory>('general');
  const [addError, setAddError] = useState<string | null>(null);

  const normalizeOrder = (items: LinkFormInput[]): LinkFormInput[] =>
    items.map((item, idx) => ({ ...item, sort_order: idx }));

  const handleAdd = () => {
    const label = newLabel.trim();
    const url = newUrl.trim();
    if (!label) {
      setAddError('Enter a short button label.');
      return;
    }
    if (!isAllowedUrl(url)) {
      setAddError('URL must start with https:, http:, tel:, or mailto:.');
      return;
    }
    setAddError(null);
    onChange(
      normalizeOrder([
        ...links,
        {
          id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          label,
          url,
          category: newCategory,
          sort_order: links.length,
          is_enabled: true,
        },
      ])
    );
    setNewLabel('');
    setNewUrl('');
    setNewCategory('general');
  };

  const handleUpdate = (index: number, patch: Partial<LinkFormInput>) => {
    const next = links.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    onChange(normalizeOrder(next));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    const copy = [...links];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    onChange(normalizeOrder(copy));
  };

  const handleDelete = (index: number) => {
    onChange(normalizeOrder(links.filter((_, idx) => idx !== index)));
  };

  return (
    <section className="rounded-xl border border-border-cool bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-deep-navy">Sub-Links</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Buttons shown on the public NFC card. Only https, http, tel, and mailto URLs allowed.
          </p>
        </div>
        <span className="rounded-full bg-teal-mist px-2.5 py-0.5 text-xs font-semibold text-teal-dark tabular-nums">
          {links.filter((l) => l.is_enabled).length} / {links.length} enabled
        </span>
      </div>

      {/* Existing links */}
      <div className="mt-4 space-y-3">
        {links.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-cool bg-canvas/50 px-4 py-6 text-center">
            <Link2 className="h-5 w-5 text-ink-muted" aria-hidden="true" />
            <p className="mt-1.5 text-sm font-medium text-ink-body">No sub-links yet</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Add guidelines, phone numbers, or forms below.
            </p>
          </div>
        ) : (
          links.map((link, index) => {
            const urlInvalid = link.url.trim().length > 0 && !isAllowedUrl(link.url);
            return (
              <div
                key={link.id ?? `row-${index}`}
                className={`rounded-xl border p-3 ${
                  link.is_enabled
                    ? 'border-border-cool bg-canvas/35'
                    : 'border-border-cool bg-[#F1F5F9]/70 opacity-85'
                }`}
              >
                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`link-label-${index}`}
                      className="block text-[11px] font-semibold text-ink-muted"
                    >
                      Label
                    </label>
                    <input
                      id={`link-label-${index}`}
                      type="text"
                      value={link.label}
                      disabled={disabled}
                      maxLength={60}
                      onChange={(e) => handleUpdate(index, { label: e.target.value })}
                      className="mt-1 min-h-[44px] w-full rounded-[8px] border border-border-cool bg-surface px-3 text-sm text-deep-navy disabled:bg-canvas"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor={`link-url-${index}`}
                      className="block text-[11px] font-semibold text-ink-muted"
                    >
                      URL (https / http / tel / mailto)
                    </label>
                    <input
                      id={`link-url-${index}`}
                      type="text"
                      value={link.url}
                      disabled={disabled}
                      maxLength={512}
                      onChange={(e) => handleUpdate(index, { url: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-[8px] border bg-surface px-3 font-mono text-xs text-deep-navy disabled:bg-canvas ${
                        urlInvalid ? 'border-renal-crimson' : 'border-border-cool'
                      }`}
                    />
                    {urlInvalid && (
                      <p className="mt-1 text-[11px] font-medium text-renal-crimson">
                        Blocked URL scheme. Use https:, http:, tel:, or mailto:.
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`link-cat-${index}`}
                      className="block text-[11px] font-semibold text-ink-muted"
                    >
                      Category
                    </label>
                    <select
                      id={`link-cat-${index}`}
                      value={link.category}
                      disabled={disabled}
                      onChange={(e) =>
                        handleUpdate(index, { category: e.target.value as LinkCategory })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-[8px] border border-border-cool bg-surface px-2.5 text-sm text-deep-navy disabled:bg-canvas"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-cool/80 pt-2">
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    Order #{index + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={disabled || index === 0}
                      onClick={() => handleMove(index, -1)}
                      aria-label={`Move ${link.label || 'link'} up`}
                      className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-cool bg-surface text-ink-body hover:bg-canvas cursor-pointer disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={disabled || index === links.length - 1}
                      onClick={() => handleMove(index, 1)}
                      aria-label={`Move ${link.label || 'link'} down`}
                      className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-cool bg-surface text-ink-body hover:bg-canvas cursor-pointer disabled:opacity-40"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleUpdate(index, { is_enabled: !link.is_enabled })}
                      aria-label={link.is_enabled ? 'Disable link' : 'Enable link'}
                      className={`skti-press inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                        link.is_enabled
                          ? 'border-soft-sage bg-soft-green text-[#2C543A]'
                          : 'border-border-cool bg-surface text-ink-muted'
                      }`}
                    >
                      {link.is_enabled ? (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Shown
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hidden
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDelete(index)}
                      aria-label={`Delete ${link.label || 'link'}`}
                      className="skti-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-cool bg-surface text-renal-crimson hover:border-[#EBB4B6] hover:bg-soft-crimson cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add new link */}
      <div className="mt-4 rounded-xl border border-dashed border-soft-sage bg-teal-mist/25 p-3">
        <p className="text-xs font-semibold text-deep-navy">Add Sub-Link</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label htmlFor="new-link-label" className="sr-only">
              New link label
            </label>
            <input
              id="new-link-label"
              type="text"
              value={newLabel}
              disabled={disabled}
              maxLength={60}
              placeholder="Label (e.g. Call Nurse Station)"
              onChange={(e) => setNewLabel(e.target.value)}
              className="min-h-[44px] w-full rounded-[8px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="new-link-url" className="sr-only">
              New link URL
            </label>
            <input
              id="new-link-url"
              type="text"
              value={newUrl}
              disabled={disabled}
              maxLength={512}
              placeholder="https://... or tel:+63..."
              onChange={(e) => setNewUrl(e.target.value)}
              className="min-h-[44px] w-full rounded-[8px] border border-border-cool bg-surface px-3 font-mono text-xs text-deep-navy"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-link-category" className="sr-only">
              New link category
            </label>
            <select
              id="new-link-category"
              value={newCategory}
              disabled={disabled}
              onChange={(e) => setNewCategory(e.target.value as LinkCategory)}
              className="min-h-[44px] w-full rounded-[8px] border border-border-cool bg-surface px-2.5 text-sm text-deep-navy"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={handleAdd}
            className="skti-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] bg-teal-primary px-3 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer disabled:opacity-50 sm:col-span-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </button>
        </div>
        {addError && (
          <p className="mt-2 text-xs font-medium text-renal-crimson" role="alert">
            {addError}
          </p>
        )}
      </div>
    </section>
  );
}
