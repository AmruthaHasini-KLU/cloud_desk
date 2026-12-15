import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { Topbar } from '../components/layout/Topbar';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { dashboardService } from '../services/dashboardService';

vi.mock('../services/dashboardService', () => ({
  dashboardService: {
    getRecentActivity: vi.fn()
  }
}));

const renderTopbar = () =>
  render(
    <ToastProvider>
      <AuthContext.Provider
        value={{
          user: { _id: 'u1', name: 'Aarav Mehta', department: 'SRE', role: 'ADMIN' },
          token: 'token',
          loading: false,
          isAuthenticated: true,
          isAdmin: true,
          logout: vi.fn()
        }}
      >
        <MemoryRouter>
          <Topbar onOpenSidebar={vi.fn()} />
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastProvider>
  );

describe('Topbar Recent Activity Notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('opens notification popover and displays recent activity when bell is clicked', async () => {
    const user = userEvent.setup();
    dashboardService.getRecentActivity.mockResolvedValue([
      {
        _id: 'act1',
        action: 'INCIDENT_CREATED',
        summary: 'Incident INC-1001 created',
        performedBy: { name: 'Aarav Mehta' },
        timestamp: new Date().toISOString()
      }
    ]);

    renderTopbar();

    const bellButton = screen.getByRole('button', { name: /recent activity notifications/i });
    await user.click(bellButton);

    await waitFor(() => {
      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
      expect(screen.getByText('Incident INC-1001 created')).toBeInTheDocument();
    });
    expect(dashboardService.getRecentActivity).toHaveBeenCalledWith(6);
  });

  test('renders error state and retries loading without closing popover', async () => {
    const user = userEvent.setup();
    dashboardService.getRecentActivity
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce([
        {
          _id: 'act2',
          action: 'STATUS_CHANGED',
          summary: 'Status changed from Open to In Progress',
          performedBy: { name: 'Priya Nair' },
          timestamp: new Date().toISOString()
        }
      ]);

    renderTopbar();

    await user.click(screen.getByRole('button', { name: /recent activity notifications/i }));

    await waitFor(() => {
      expect(screen.getByText(/recent activity is temporarily unavailable/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Status changed from Open to In Progress')).toBeInTheDocument();
    });
    expect(dashboardService.getRecentActivity).toHaveBeenCalledTimes(2);
  });
});
