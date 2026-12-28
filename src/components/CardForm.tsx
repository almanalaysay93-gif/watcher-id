import { useState } from 'react';
import { generateSlug } from '../lib/validation';
import type { CardFormInput, CardStatus } from '../types/watcher';

interface CardFormProps {
  value: CardFormInput;
  onChange: (next: CardFormInput) => void;
  isNew: boolean;
  fieldErrors?: Partial<Record<keyof CardFormInput, string>>;
  disabled?: boolean;
}

const STATUS_OPTIONS: Array<{ value: CardStatus; label: string }> = [
  { value: 'available', label: 'Available (Ready to issue)' },
  { value: 'assigned', label: 'Assigned (Active watcher)' },
  { value: 'inactive', label: 'Inactive (Temporarily disabled)' },
  { value: 'lost', label: 'Lost (Withhold public data)' },
];

export function CardForm({
  value,
  onChange,
  isNew,
  fieldErrors = {},
  disabled = false,
}: CardFormProps) {
  const [slugTouched, setSlugTouched] = useState(!isNew);

  const update = <K extends keyof CardFormInput>(key: K, fieldVal: CardFormInput[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  const publicToggleCount = [
    value.show_watcher_name,
    value.show_patient_label,
    value.show_patient_room,
    value.show_ward_unit,
    value.show_contact,
    value.show_valid_dates,
  ].filter(Boolean).length;

  const privacyToggles: Array<{ key: keyof CardFormInput; label: string; hint: string }> = [
    {
      key: 'show_watcher_name',
      label: 'Show watcher name',
      hint: 'Displays holder name on active public NFC view.',
    },
    {
      key: 'show_ward_unit',
      label: 'Show ward / unit',
      hint: 'Displays assigned SKTI clinical unit.',
    },
    {
      key: 'show_valid_dates',
      label: 'Show valid dates',
      hint: 'Displays pass validity window.',
    },
    {
      key: 'show_patient_label',
      label: 'Show patient label',
      hint: 'Hidden by default for privacy.',
    },
    {
      key: 'show_patient_room',
      label: 'Show room / bed',
      hint: 'Hidden by default for privacy.',
    },
    {
      key: 'show_contact',
      label: 'Show contact number',
      hint: 'Hidden by default for privacy.',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Section 1: Hardware Identity */}
      <section className="rounded-xl border border-border-cool bg-surface p-4 sm:p-5">
        <h2 className="text-base font-semibold text-deep-navy">Hardware Identity</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Physical card code and permanent NFC slug. Slug locks after creation so printed QR codes
          never break.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="card_code" className="block text-[13px] font-semibold text-ink-body">
              Card Code *
            </label>
            <input
              id="card_code"
              type="text"
              disabled={disabled}
              value={value.card_code}
              maxLength={32}
              placeholder="SKTI-W-007"
              onChange={(e) => {
                const nextCode = e.target.value;
                if (isNew && !slugTouched) {
                  onChange({ ...value, card_code: nextCode, slug: generateSlug(nextCode) });
                } else {
                  update('card_code', nextCode);
                }
              }}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 font-mono text-sm text-deep-navy tabular-nums"
            />
            {fieldErrors.card_code && (
              <p className="mt-1 text-xs font-medium text-renal-crimson">{fieldErrors.card_code}</p>
            )}
          </div>

          <div>
            <label htmlFor="slug" className="block text-[13px] font-semibold text-ink-body">
              Permanent NFC Slug *
            </label>
            <input
              id="slug"
              type="text"
              disabled={disabled || !isNew}
              value={value.slug}
              maxLength={48}
              placeholder="skti-w-007"
              onChange={(e) => {
                setSlugTouched(true);
                const partial = e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-]+/g, '-')
                  .slice(0, 48);
                update('slug', partial);
              }}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 font-mono text-sm text-deep-navy disabled:bg-canvas disabled:text-ink-muted"
            />
            <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
              Route: #/c/{value.slug || 'your-slug'}
            </p>
            {fieldErrors.slug && (
              <p className="mt-1 text-xs font-medium text-renal-crimson">{fieldErrors.slug}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="title" className="block text-[13px] font-semibold text-ink-body">
              Card Title *
            </label>
            <input
              id="title"
              type="text"
              disabled={disabled}
              value={value.title}
              maxLength={80}
              placeholder="Kidney Ward Watcher Pass"
              onChange={(e) => update('title', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs font-medium text-renal-crimson">{fieldErrors.title}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="status" className="block text-[13px] font-semibold text-ink-body">
              Card Status
            </label>
            <select
              id="status"
              disabled={disabled}
              value={value.status}
              onChange={(e) => update('status', e.target.value as CardStatus)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Section 2: Watcher Assignment */}
      <section className="rounded-xl border border-border-cool bg-surface p-4 sm:p-5">
        <h2 className="text-base font-semibold text-deep-navy">Watcher Assignment</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          No photos or file uploads are collected. Keep patient references minimal.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="watcher_name" className="block text-[13px] font-semibold text-ink-body">
              Watcher Name
            </label>
            <input
              id="watcher_name"
              type="text"
              disabled={disabled}
              value={value.watcher_name}
              maxLength={80}
              onChange={(e) => update('watcher_name', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
            />
          </div>
          <div>
            <label htmlFor="ward_unit" className="block text-[13px] font-semibold text-ink-body">
              Ward / Unit
            </label>
            <input
              id="ward_unit"
              type="text"
              disabled={disabled}
              value={value.ward_unit}
              maxLength={60}
              onChange={(e) => update('ward_unit', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
            />
          </div>
          <div>
            <label htmlFor="patient_label" className="block text-[13px] font-semibold text-ink-body">
              Patient Label (internal ref)
            </label>
            <input
              id="patient_label"
              type="text"
              disabled={disabled}
              value={value.patient_label}
              maxLength={80}
              onChange={(e) => update('patient_label', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
            />
          </div>
          <div>
            <label htmlFor="patient_room" className="block text-[13px] font-semibold text-ink-body">
              Room / Bed
            </label>
            <input
              id="patient_room"
              type="text"
              disabled={disabled}
              value={value.patient_room}
              maxLength={40}
              onChange={(e) => update('patient_room', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 font-mono text-sm text-deep-navy"
            />
          </div>
          <div>
            <label htmlFor="contact_number" className="block text-[13px] font-semibold text-ink-body">
              Contact Number
            </label>
            <input
              id="contact_number"
              type="text"
              disabled={disabled}
              value={value.contact_number}
              maxLength={32}
              onChange={(e) => update('contact_number', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 font-mono text-sm text-deep-navy tabular-nums"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="valid_from" className="block text-[13px] font-semibold text-ink-body">
                Valid From
              </label>
              <input
                id="valid_from"
                type="date"
                disabled={disabled}
                value={value.valid_from}
                onChange={(e) => update('valid_from', e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-2.5 text-sm text-deep-navy tabular-nums"
              />
              {fieldErrors.valid_from && (
                <p className="mt-1 text-xs font-medium text-renal-crimson">
                  {fieldErrors.valid_from}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="valid_until" className="block text-[13px] font-semibold text-ink-body">
                Valid Until
              </label>
              <input
                id="valid_until"
                type="date"
                disabled={disabled}
                value={value.valid_until}
                onChange={(e) => update('valid_until', e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-2.5 text-sm text-deep-navy tabular-nums"
              />
              {fieldErrors.valid_until && (
                <p className="mt-1 text-xs font-medium text-renal-crimson">
                  {fieldErrors.valid_until}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Privacy Visibility + Internal Notes */}
      <section className="rounded-xl border border-border-cool bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-deep-navy">Privacy Visibility</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Choose which fields appear on the public NFC card. Internal notes are never public.
            </p>
          </div>
          <span className="rounded-full bg-teal-mist px-2.5 py-0.5 text-xs font-semibold text-teal-dark tabular-nums">
            {publicToggleCount} of 6 fields public
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {privacyToggles.map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-2.5 rounded-xl border border-border-cool bg-canvas/40 p-3 cursor-pointer hover:bg-teal-mist/30"
            >
              <input
                type="checkbox"
                disabled={disabled}
                checked={Boolean(value[item.key])}
                onChange={(e) => update(item.key, e.target.checked as CardFormInput[typeof item.key])}
                className="mt-0.5 h-4 w-4 shrink-0 accent-teal-primary"
              />
              <span>
                <span className="block text-sm font-semibold text-deep-navy">{item.label}</span>
                <span className="block text-xs text-ink-muted">{item.hint}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-4">
          <label htmlFor="notes" className="block text-[13px] font-semibold text-ink-body">
            Internal Staff Notes (never shown publicly)
          </label>
          <textarea
            id="notes"
            rows={3}
            disabled={disabled}
            maxLength={500}
            value={value.notes}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Guard desk issuance notes, lanyard condition, etc."
            className="mt-1 w-full rounded-[10px] border border-border-cool bg-surface px-3 py-2 text-sm text-deep-navy"
          />
        </div>
      </section>
    </div>
  );
}
