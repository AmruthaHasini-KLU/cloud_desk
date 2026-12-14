import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { DashboardPage } from '../pages/DashboardPage';
import { AuthContext } from '../context/AuthContext';
import { dashboardService } from '../services/dashboardService';

vi.mock('../services/dashboardService', () => ({
  dashboardService: {
    getStats: vi.fn(),
    getAnalytics: vi.fn(),
    getRecentActivity: vi.fn()
  }
}));

describe('DashboardPage Rendering', () => {
  test('renders KPI metrics, charts, recent incidents, and activity from API', async () => {
    dashboardService.getStats.mockResolvedValue({
      totalIncidents: 12,
      openIncidents: 4,
      inProgressIncidents: 3,
      resolvedIncidents: 3,
      criticalIncidents: 2,
      assignedToMe: 5,
      recentIncidents: [
        {
          _id: 'inc1',
          incidentCode: 'INC-1001',
          title: 'Ingress 502 spike',
          affectedService: 'edge-ingress',
          environment: 'Production',
          priority: 'Critical',
          status: 'Open',
          createdAt: new Date().toISOString()
        }
      ]
    });

    dashboardService.getAnalytics.mockResolvedValue({
      byPriority: [{ name: 'Critical', count: 2 }],
      byStatus: [{ name: 'Open', count: 4 }],
      byCategory: [{ name: 'Infrastructure', count: 5 }],
      trends: [{ date: '2026-12-14', label: 'Dec 14', created: 2, resolved: 1 }]
    });

    dashboardService.getRecentActivity.mockResolvedValue([
      {
        _id: 'act1',
        action: 'INCIDENT_CREATED',
        summary: 'Incident INC-1001 created by Aarav Mehta',
        performedBy: { name: 'Aarav Mehta' },
        incidentId: { _id: 'inc1', incidentCode: 'INC-1001' },
        timestamp: new Date().toISOString()
      }
    ]);

    render(
      <AuthContext.Provider
        value={{
          user: { _id: 'u1', name: 'Aarav Mehta', role: 'ADMIN' },
          token: 'fake-token',
          loading: false,
          isAuthenticated: true,
          isAdmin: true
        }}
      >
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('Operational Dashboard')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('Ingress 502 spike')).toBeInTheDocument();
      expect(screen.getByText(/Incident INC-1001 created/i)).toBeInTheDocument();
      expect(screen.getAllByTestId('responsive-chart')).toHaveLength(4);
    });
  });
});
