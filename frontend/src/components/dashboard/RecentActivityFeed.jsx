import { Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativeTime } from '../../utils/constants';
import { EmptyState } from '../common/EmptyState';

export const RecentActivityFeed = ({ activities = [] }) => (
  <div className="rounded-xl border border-slate-200/90 bg-white shadow-sm">
    <div className="border-b border-slate-200 px-5 py-4">
      <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
      <p className="text-xs text-slate-500">Audit trail of recent operational events</p>
    </div>

    {activities.length === 0 ? (
      <div className="p-5">
        <EmptyState
          icon={Activity}
          title="No activity yet"
          description="Incident actions and status updates will appear here."
        />
      </div>
    ) : (
      <ul className="divide-y divide-slate-100">
        {activities.map((entry) => (
          <li key={entry._id} className="flex items-start gap-3 px-5 py-3.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Activity className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-800">
                {entry.summary || entry.action.replaceAll('_', ' ')}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>{entry.performedBy?.name || 'System'}</span>
                {entry.incidentId?._id && (
                  <>
                    <span>•</span>
                    <Link
                      to={`/incidents/${entry.incidentId._id}`}
                      className="font-mono font-semibold text-blue-600 hover:underline"
                    >
                      {entry.incidentId.incidentCode}
                    </Link>
                  </>
                )}
                <span>•</span>
                <span>{formatRelativeTime(entry.timestamp)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )}
  </div>
);
