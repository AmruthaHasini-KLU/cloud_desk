import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Flame,
  FolderOpen,
  Plus,
  UserCheck
} from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAppContexts';
import { StatCard } from '../components/dashboard/StatCard';
import { AnalyticsCharts } from '../components/dashboard/AnalyticsCharts';
import { RecentIncidentsList } from '../components/dashboard/RecentIncidentsList';
import { RecentActivityFeed } from '../components/dashboard/RecentActivityFeed';
import { SkeletonCard } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';

export const DashboardPage = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, analyticsData, activityData] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getAnalytics(),
        dashboardService.getRecentActivity(10)
      ]);
      setStats(statsData);
      setAnalytics(analyticsData);
      setActivities(activityData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operational Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? `Platform-wide incident telemetry and SLA overview for ${user?.name}`
              : `Your assigned and reported incident telemetry, ${user?.name}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/incidents"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse Incidents
          </Link>
          <Link
            to="/incidents/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Quick Create
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadDashboard} />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : (
        stats && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <StatCard
                title="Total Incidents"
                value={stats.totalIncidents}
                subtitle="Tracked in scope"
                icon={AlertOctagon}
                accent="slate"
              />
              <StatCard
                title="Open"
                value={stats.openIncidents}
                subtitle="Awaiting triage"
                icon={FolderOpen}
                accent="blue"
              />
              <StatCard
                title="In Progress"
                value={stats.inProgressIncidents}
                subtitle="Active investigation"
                icon={Clock}
                accent="indigo"
              />
              <StatCard
                title="Resolved"
                value={stats.resolvedIncidents}
                subtitle="Mitigation verified"
                icon={CheckCircle2}
                accent="emerald"
              />
              <StatCard
                title="Active Critical"
                value={stats.criticalIncidents}
                subtitle="Open / In Progress P1"
                icon={Flame}
                accent="red"
              />
              <StatCard
                title="Assigned to Me"
                value={stats.assignedToMe}
                subtitle="Active workload"
                icon={UserCheck}
                accent="amber"
              />
            </div>

            <AnalyticsCharts analytics={analytics} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <RecentIncidentsList incidents={stats.recentIncidents} />
              <RecentActivityFeed activities={activities} />
            </div>
          </>
        )
      )}
    </div>
  );
};
