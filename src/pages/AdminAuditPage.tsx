import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { AuditAction, AuditLogEntry } from '../types/watcher';

interface AdminAuditPageProps {
  entries: AuditLogEntry[];
  status: 'idle' | 'loading' | 'success' | 'empty' | 'error' | 'offline';
  error: string | null;
  onRefresh: () => Promise<void>;
}

const ACTION_BADGE: Record<AuditAction, string> = {
  create_card: 'bg-teal-mist text-teal-dark border-[#B7D7DC]',
  update_card: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
  update_links: 'bg-teal-mist text-teal-dark border-[#B7D7DC]',
  reassign_card: 'bg-soft-green text-[#2C543A] border-soft-sage',
  mark_lost: 'bg-soft-crimson text-renal-crimson border-[#EBB4B6]',
  delete_card: 'bg-soft-crimson text-renal-crimson border-[#EBB4B6]',
  login_success: 'bg-soft-green text-[#2C543A] border-soft-sage',
  login_failed: 'bg-soft-crimson text-renal-crimson border-[#EBB4B6]',
};

const ACTION_LABEL: Record<AuditAction, string> = {
  create_card: 'Created Card',
  update_card: 'Updated Card',
  update_links: 'Updated Links',
  reassign_card: 'Reassigned',
  mark_lost: 'Marked Lost',
  delete_card: 'Deleted Card',
  login_success: 'Sign In',
  login_failed: 'Failed Sign In',
};

export function AdminAuditPage({ entries, status, error, onRefresh }: AdminAuditPageProps) {
  const [actionFilter, setActionFilter] = useState<'all' | AuditAction>('all');

  useEffect(() => {
    void onRefresh();
  }, [onRefresh]);

  const filtered = useMemo(() => {
    if (actionFilter === 'all') return entries;
    return entries.filter((entry) => entry.action === actionFilter);
  }, [entries, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-deep-navy">Audit Log</h1>
          <p className="text-xs text-ink-muted">
            Append-only history of the most recent 200 admin and card lifecycle events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          className="skti-press inline-flex min-h-[42px] items-center gap-2 rounded-[10px] border border-border-cool bg-surface px-3.5 text-sm font-semibold text-deep-navy hover:bg-canvas cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border-cool bg-surface p-3">
        <label htmlFor="audit-filter" className="text-xs font-semibold text-ink-body">
          Action:
        </label>
        <select
          id="audit-filter"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as 'all' | AuditAction)}
          className="min-h-[38px] rounded-[8px] border border-border-cool bg-canvas/50 px-3 text-xs font-medium text-deep-navy"
        >
          <option value="all">All events ({entries.length})</option>
          <option value="create_card">Created Card</option>
          <option value="update_card">Updated Card</option>
          <option value="reassign_card">Reassigned</option>
          <option value="mark_lost">Marked Lost</option>
          <option value="update_links">Updated Links</option>
          <option value="delete_card">Deleted Card</option>
          <option value="login_success">Sign In</option>
          <option value="login_failed">Failed Sign In</option>
        </select>
      </div>

      {status === 'loading' && (
        <div className="h-48 animate-pulse rounded-xl border border-border-cool bg-surface" />
      )}

      {status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#EBB4B6] bg-soft-crimson p-4 text-sm text-renal-crimson">
          {error ?? 'Could not load audit log.'}
        </div>
      )}

      {status !== 'loading' && status !== 'error' && (
        <div className="overflow-hidden rounded-xl border border-border-cool bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border-cool bg-canvas/70 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Timestamp (UTC)</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-cool">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-ink-muted">
                      No audit entries match this filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => (
                    <tr key={entry.id} className="hover:bg-canvas/40">
                      <td className="px-4 py-3 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                        {entry.timestamp.replace('T', ' ').slice(0, 19)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ACTION_BADGE[entry.action]}`}
                        >
                          {ACTION_LABEL[entry.action] ?? entry.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-deep-navy leading-relaxed">
                        {entry.summary}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-muted whitespace-nowrap">
                        {entry.actor}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
