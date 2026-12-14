import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { IncidentListPage } from '../pages/IncidentListPage';
import { AuthContext } from '../context/AuthContext';
import { incidentService } from '../services/incidentService';

vi.mock('../services/incidentService', () => ({
  incidentService: {
    list: vi.fn()
  }
}));

describe('Error and Empty States', () => {
  test('ErrorAlert renders error message and invokes retry callback', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(<ErrorAlert message="Failed to reach API" onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Failed to reach API');
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('EmptyState renders title and description', () => {
    render(<EmptyState title="No incidents found" description="Try adjusting filters." />);
    expect(screen.getByText('No incidents found')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting filters.')).toBeInTheDocument();
  });

  test('IncidentListPage renders empty state when API returns zero incidents', async () => {
    incidentService.list.mockResolvedValue({
      incidents: [],
      pagination: { page: 1, totalPages: 1, total: 0, limit: 10 }
    });

    render(
      <AuthContext.Provider
        value={{
          user: { _id: 'u1', name: 'Priya', role: 'DEVELOPER' },
          token: 'token',
          loading: false,
          isAuthenticated: true,
          isAdmin: false
        }}
      >
        <MemoryRouter>
          <IncidentListPage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/no matching incidents found/i)).toBeInTheDocument();
    });
  });

  test('IncidentListPage renders error alert when API request fails', async () => {
    incidentService.list.mockRejectedValue(new Error('Network failure'));

    render(
      <AuthContext.Provider
        value={{
          user: { _id: 'u1', name: 'Priya', role: 'DEVELOPER' },
          token: 'token',
          loading: false,
          isAuthenticated: true,
          isAdmin: false
        }}
      >
        <MemoryRouter>
          <IncidentListPage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/network failure/i);
    });
  });
});
