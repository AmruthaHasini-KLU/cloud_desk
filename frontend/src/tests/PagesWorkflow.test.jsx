import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ProfilePage } from '../pages/ProfilePage';
import { RegisterPage } from '../pages/RegisterPage';
import { IncidentDetailsPage } from '../pages/IncidentDetailsPage';
import { UserManagementPage } from '../pages/UserManagementPage';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { authService } from '../services/authService';
import { incidentService } from '../services/incidentService';
import { userService } from '../services/userService';

vi.mock('../services/authService', () => ({
  authService: {
    updateProfile: vi.fn(),
    changePassword: vi.fn()
  }
}));

vi.mock('../services/incidentService', () => ({
  incidentService: {
    getById: vi.fn(),
    getComments: vi.fn(),
    getAuditLogs: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    assign: vi.fn(),
    addComment: vi.fn(),
    remove: vi.fn()
  }
}));

vi.mock('../services/userService', () => ({
  userService: {
    list: vi.fn(),
    update: vi.fn(),
    remove: vi.fn()
  }
}));

describe('Additional Page Workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('ProfilePage validates current password and updates profile and password', async () => {
    const user = userEvent.setup();
    const setUser = vi.fn();
    authService.updateProfile.mockResolvedValue({
      _id: 'u1',
      name: 'Priya Updated',
      email: 'priya@clouddesk.dev',
      role: 'DEVELOPER',
      department: 'Core Infra'
    });
    authService.changePassword.mockResolvedValue({ success: true });

    render(
      <ToastProvider>
        <AuthContext.Provider
          value={{
            user: {
              _id: 'u1',
              name: 'Priya Nair',
              email: 'priya@clouddesk.dev',
              role: 'DEVELOPER',
              department: 'Platform',
              createdAt: new Date().toISOString()
            },
            token: 't1',
            loading: false,
            isAuthenticated: true,
            isAdmin: false,
            setUser
          }}
        >
          <MemoryRouter>
            <ProfilePage />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    );

    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Priya Updated');
    await user.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Priya Updated',
        department: 'Platform'
      });
      expect(setUser).toHaveBeenCalled();
    });

    await user.type(screen.getByLabelText(/^new password$/i), 'NewPassword123!');
    await user.type(screen.getByLabelText(/confirm new password/i), 'NewPassword123!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(screen.getByText(/current password is required/i)).toBeInTheDocument();
    });
    expect(authService.changePassword).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/current password/i), 'OldPassword123!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(authService.changePassword).toHaveBeenCalledWith({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!'
      });
    });
  });

  test('RegisterPage validates mismatch and submits trimmed registration payload', async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn().mockResolvedValue({ _id: 'u2', name: 'Alex Rivera' });

    render(
      <ToastProvider>
        <AuthContext.Provider
          value={{
            user: null,
            token: null,
            loading: false,
            isAuthenticated: false,
            isAdmin: false,
            register: registerMock
          }}
        >
          <MemoryRouter initialEntries={['/register']}>
            <Routes>
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/dashboard" element={<div>Dashboard Target</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
    await user.type(screen.getByLabelText(/work email/i), 'alex@clouddesk.dev');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();

    const confirmInput = screen.getByLabelText(/confirm password/i);
    await user.clear(confirmInput);
    await user.type(confirmInput, 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: 'Alex Rivera',
        email: 'alex@clouddesk.dev',
        department: 'Engineering',
        password: 'Password123!'
      });
      expect(screen.getByText('Dashboard Target')).toBeInTheDocument();
    });
  });

  test('IncidentDetailsPage transitions status, posts comment, and deletes incident as Admin', async () => {
    const user = userEvent.setup();
    const baseIncident = {
      _id: 'inc1',
      incidentCode: 'INC-1001',
      title: 'Ingress 502 spike',
      description: 'Gateway returning 502 responses in production.',
      category: 'Infrastructure',
      priority: 'Critical',
      status: 'Open',
      affectedService: 'edge-gateway',
      environment: 'Production',
      reportedBy: { _id: 'u1', name: 'Aarav Mehta' },
      assignedTo: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    incidentService.getById.mockResolvedValue(baseIncident);
    incidentService.getComments.mockResolvedValue([]);
    incidentService.getAuditLogs.mockResolvedValue([]);
    userService.list.mockResolvedValue([
      { _id: 'u1', name: 'Aarav Mehta', role: 'ADMIN', isActive: true }
    ]);
    incidentService.updateStatus.mockResolvedValue({
      ...baseIncident,
      status: 'In Progress'
    });
    incidentService.addComment.mockResolvedValue({
      _id: 'c1',
      message: 'Investigating upstream pods',
      userId: { name: 'Aarav Mehta', role: 'ADMIN' },
      createdAt: new Date().toISOString()
    });
    incidentService.remove.mockResolvedValue({ id: 'inc1' });

    render(
      <ToastProvider>
        <AuthContext.Provider
          value={{
            user: { _id: 'u1', name: 'Aarav Mehta', role: 'ADMIN' },
            token: 't1',
            loading: false,
            isAuthenticated: true,
            isAdmin: true
          }}
        >
          <MemoryRouter initialEntries={['/incidents/inc1']}>
            <Routes>
              <Route path="/incidents/:id" element={<IncidentDetailsPage />} />
              <Route path="/incidents" element={<div>Incidents List Target</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Ingress 502 spike')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /mark in progress/i }));
    await waitFor(() => {
      expect(incidentService.updateStatus).toHaveBeenCalledWith('inc1', {
        status: 'In Progress',
        resolutionNotes: ''
      });
    });

    await user.type(screen.getByLabelText(/add comment/i), 'Investigating upstream pods');
    await user.click(screen.getByRole('button', { name: /post comment/i }));
    await waitFor(() => {
      expect(screen.getByText('Investigating upstream pods')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await user.click(screen.getByRole('button', { name: /delete incident/i }));

    await waitFor(() => {
      expect(incidentService.remove).toHaveBeenCalledWith('inc1');
      expect(screen.getByText('Incidents List Target')).toBeInTheDocument();
    });
  });

  test('UserManagementPage edits current user and syncs AuthContext user state', async () => {
    const user = userEvent.setup();
    const setUser = vi.fn();
    const adminUser = {
      _id: 'u1',
      name: 'Aarav Mehta',
      email: 'admin@clouddesk.dev',
      department: 'SRE',
      role: 'ADMIN',
      isActive: true,
      createdAt: new Date().toISOString()
    };

    userService.list.mockResolvedValue([adminUser]);
    userService.update.mockResolvedValue({
      ...adminUser,
      name: 'Aarav Lead'
    });

    render(
      <ToastProvider>
        <AuthContext.Provider
          value={{
            user: adminUser,
            token: 't1',
            loading: false,
            isAuthenticated: true,
            isAdmin: true,
            setUser
          }}
        >
          <MemoryRouter>
            <UserManagementPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/aarav mehta/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /edit/i }));

    const editName = screen.getByLabelText(/^name$/i);
    await user.clear(editName);
    await user.type(editName, 'Aarav Lead');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(userService.update).toHaveBeenCalledWith('u1', {
        name: 'Aarav Lead',
        role: 'ADMIN',
        department: 'SRE',
        isActive: true
      });
      expect(setUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Aarav Lead' }));
    });
  });
});
