import type { CardStatus } from '../types/watcher';

interface StatusBadgeProps {
  status: CardStatus | string;
  className?: string;
}

const STATUS_META: Record<
  CardStatus,
  { label: string; classes: string; dot: string }
> = {
  available: {
    label: 'Available',
    classes: 'bg-teal-mist text-teal-dark border-[#B7D7DC]',
    dot: 'bg-teal-primary',
  },
  assigned: {
    label: 'Assigned',
    classes: 'bg-soft-green text-[#2C543A] border-soft-sage',
    dot: 'bg-clinical-green',
  },
  inactive: {
    label: 'Inactive',
    classes: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
    dot: 'bg-[#64748B]',
  },
  lost: {
    label: 'Lost',
    classes: 'bg-soft-crimson text-renal-crimson border-[#EBB4B6]',
    dot: 'bg-renal-crimson',
  },
};

const FALLBACK_META = {
  label: 'Unknown',
  classes: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
  dot: 'bg-[#64748B]',
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const key = String(status ?? '').toLowerCase() as CardStatus;
  const meta = Object.prototype.hasOwnProperty.call(STATUS_META, key)
    ? STATUS_META[key]
    : { ...FALLBACK_META, label: status ? String(status) : 'Unknown' };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap ${meta.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
