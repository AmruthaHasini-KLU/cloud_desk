import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { userService } from '../services/userService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAppContexts';
import { IncidentFilters } from '../components/incidents/IncidentFilters';
import { EnvironmentBadge, PriorityBadge, StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { Pagination } from '../components/common/Pagination';
import { formatDateTime } from '../utils/constants';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  priority: '',
  category: '',
  assignedTo: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  limit: 10
};

export const IncidentListPage = () => {
  const { isAdmin } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    userService
      .list()
      .then(setUsers)
      .catch(() => setUsers([]));
  }, [isAdmin]);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await incidentService.list(filters);
      setIncidents(result.incidents);
      if (result.pagination) {
        setPagination(result.pagination);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load incidents.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIncidents();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchIncidents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Incidents</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, prioritize, and track operational incidents to resolution.
          </p>
        </div>

        <Link
          to="/incidents/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </Link>
      </div>

      <IncidentFilters
        filters={filters}
        users={users}
        isAdmin={isAdmin}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      <ErrorAlert message={error} onRetry={fetchIncidents} />

      {loading ? (
        <LoadingSpinner label="Loading incidents..." />
      ) : incidents.length === 0 ? (
        <EmptyState
          title="No matching incidents found"
          description="Try clearing your filters or report a new incident."
          action={
            <Link
              to="/incidents/new"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Report Incident
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Incident</th>
                  <th className="px-4 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Assignee</th>
                  <th className="px-4 py-3.5">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {incidents.map((incident) => (
                  <tr key={incident._id} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3.5">
                      <Link to={`/incidents/${incident._id}`} className="group block">
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          {incident.incidentCode}
                        </span>
                        <p className="mt-0.5 max-w-xs truncate font-semibold text-slate-900 group-hover:text-blue-600">
                          {incident.title}
                        </p>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-slate-700">
                          {incident.affectedService}
                        </span>
                        <div>
                          <EnvironmentBadge environment={incident.environment} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{incident.category}</td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge priority={incident.priority} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={incident.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {incident.assignedTo?.name || (
                        <span className="italic text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(incident.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </div>
      )}
    </div>
  );
};
