import { History } from 'lucide-react';
import { formatDateTime } from '../../utils/constants';

export const AuditTimeline = ({ auditLogs = [] }) => (
  <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
      <History className="h-4 w-4 text-slate-500" />
      <h3 className="text-sm font-semibold text-slate-900">Audit History</h3>
    </div>

    {auditLogs.length === 0 ? (
      <p className="px-5 py-6 text-center text-sm text-slate-500">No audit records available.</p>
    ) : (
      <ul className="divide-y divide-slate-100 px-5">
        {auditLogs.map((log) => (
          <li key={log._id} className="py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                {log.action}
              </span>
              <span className="text-xs text-slate-400">{formatDateTime(log.timestamp)}</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-700">{log.summary}</p>
            <p className="mt-1 text-xs text-slate-500">
              Performed by <span className="font-medium">{log.performedBy?.name || 'System'}</span>
            </p>
          </li>
        ))}
      </ul>
    )}
  </div>
);
