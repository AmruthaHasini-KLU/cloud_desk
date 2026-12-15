import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ProtectedRoute, RoleRoute } from '../components/layout/ProtectedRoute';
import { AuthContext } from '../context/AuthContext';

const renderWithAuth = (authValue, initialEntry) =>
  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<div>Login View</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Dashboard View</div>} />
            <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
              <Route path="/users" element={<div>Admin Users View</div>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe('Protected Navigation & Role Guards', () => {
  test('redirects unauthenticated users to /login', () => {
    renderWithAuth(
      { user: null, token: null, loading: false, isAuthenticated: false, isAdmin: false },
      '/dashboard'
    );
    expect(screen.getByText('Login View')).toBeInTheDocument();
  });

  test('redirects DEVELOPER away from ADMIN-only /users route', () => {
    renderWithAuth(
      {
        user: { _id: 'u2', name: 'Priya', role: 'DEVELOPER' },
        token: 'token',
        loading: false,
        isAuthenticated: true,
        isAdmin: false
      },
      '/users'
    );
    expect(screen.getByText('Dashboard View')).toBeInTheDocument();
  });

  test('allows ADMIN to access /users route', () => {
    renderWithAuth(
      {
        user: { _id: 'u1', name: 'Aarav', role: 'ADMIN' },
        token: 'token',
        loading: false,
        isAuthenticated: true,
        isAdmin: true
      },
      '/users'
    );
    expect(screen.getByText('Admin Users View')).toBeInTheDocument();
  });

  test('offers retry and sign out actions on session verification error', async () => {
    const user = userEvent.setup();
    const refreshUser = vi.fn();
    const logout = vi.fn();

    renderWithAuth(
      {
        user: null,
        token: 'stale-token',
        loading: false,
        isAuthenticated: false,
        isAdmin: false,
        sessionError: 'We could not verify your session.',
        refreshUser,
        logout
      },
      '/dashboard'
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/could not verify your session/i);
    await user.click(screen.getByRole('button', { name: /retry session verification/i }));
    await user.click(screen.getByRole('button', { name: /sign out/i }));

    expect(refreshUser).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
