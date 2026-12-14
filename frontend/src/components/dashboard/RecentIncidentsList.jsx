import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { formatRelativeTime } from '../../utils/constants';

export const RecentIncidentsList = ({ incidents = [] }) => (
  <div className="rounded-xl border border-slate-200/90 bg-white shadow-sm">
    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Recent Incidents</h3>
        <p className="text-xs text-slate-500">Latest reported operational issues</p>
      </div>
      <Link
        to="/incidents"
        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
      >
        View all
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>

    {incidents.length === 0 ? (
      <div className="p-5">
        <EmptyState
          title="No incidents recorded"
          description="Create a new incident to start tracking operational issues."
        />
      </div>
    ) : (
      <ul className="divide-y divide-slate-100">
        {incidents.map((incident) => (
          <li key={incident._id} className="px-5 py-3.5 transition-colors hover:bg-slate-50">
            <Link to={`/incidents/${incident._id}`} className="block">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {incident.incidentCode}
                    </span>
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {incident.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {incident.affectedService} • {incident.environment} •{' '}
                    {formatRelativeTime(incident.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={incident.priority} />
                  <StatusBadge status={incident.status} />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </div>
);
