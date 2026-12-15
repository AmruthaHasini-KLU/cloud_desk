import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Plus, User } from 'lucide-react';
import { useAuth, useToast } from '../../hooks/useAppContexts';
import { dashboardService } from '../../services/dashboardService';
import { formatRelativeTime } from '../../utils/constants';

export const Topbar = ({ onOpenSidebar }) => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activityOpen, setActivityOpen] = useState(false);
  const [activities, setActivities] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [activityError, setActivityError] = useState('');
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setActivityOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleNotifications = async () => {
    const nextOpen = !activityOpen;
    setActivityOpen(nextOpen);
    if (nextOpen) {
      await loadRecentActivity();
    }
  };

  const loadRecentActivity = async () => {
    setLoadingActivity(true);
    setActivityError('');
    try {
      const items = await dashboardService.getRecentActivity(6);
      setActivities(items);
    } catch {
      setActivities([]);
      setActivityError('Recent activity is temporarily unavailable.');
    } finally {
      setLoadingActivity(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.info('Signed out of CloudDesk.');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden sm:block">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Operations Console
          </p>
          <p className="text-sm font-semibold text-slate-800">
            {user?.department || 'Cloud Engineering'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/incidents/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>New Incident</span>
        </Link>

        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-expanded={activityOpen}
            aria-haspopup="true"
            className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            aria-label="Recent activity notifications"
          >
            <Bell className="h-4 w-4" />
          </button>

          {activityOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recent Activity
                </span>
                <Link
                  to="/dashboard"
                  onClick={() => setActivityOpen(false)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              {loadingActivity ? (
                <p className="py-4 text-center text-xs text-slate-500">Loading activity...</p>
              ) : activityError ? (
                <div role="alert" className="py-3 text-center">
                  <p className="text-xs text-red-600">{activityError}</p>
                  <button
                    type="button"
                    onClick={loadRecentActivity}
                    className="mt-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Retry
                  </button>
                </div>
              ) : activities.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">No recent activity yet.</p>
              ) : (
                <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {activities.map((item) => (
                    <li key={item._id} className="py-2.5">
                      <p className="text-xs font-medium text-slate-800">
                        {item.summary || item.action}
                      </p>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{item.performedBy?.name || 'System'}</span>
                        <span>{formatRelativeTime(item.timestamp)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <Link
          to="/profile"
          className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:inline-flex"
        >
          <User className="h-4 w-4 text-slate-500" />
          <span className="max-w-[120px] truncate">{user?.name}</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
