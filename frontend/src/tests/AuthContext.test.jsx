import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AuthProvider, AuthContext } from '../context/AuthContext';
import { authService } from '../services/authService';
import { TOKEN_STORAGE_KEY } from '../services/api';

vi.mock('../services/authService', () => ({
  authService: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn()
  }
}));

const TestConsumer = () => (
  <AuthContext.Consumer>
    {(value) => (
      <div>
        <span>{value.token || 'no-token'}</span>
        <span>{value.sessionError || 'no-session-error'}</span>
        <button type="button" onClick={() => value.refreshUser()}>
          Retry
        </button>
      </div>
    )}
  </AuthContext.Consumer>
);

describe('AuthContext session recovery', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  test('preserves the token when getMe fails with a temporary server error', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'existing-token');
    authService.getMe.mockRejectedValue({
      response: { status: 503, data: { message: 'Database unavailable' } }
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('existing-token')).toBeInTheDocument();
      expect(screen.getByText(/could not verify your session/i)).toBeInTheDocument();
    });

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('existing-token');
  });

  test('clears the session when the unauthorized event confirms an invalid session', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'existing-token');
    authService.getMe.mockResolvedValue({
      _id: 'u1',
      name: 'Aarav',
      role: 'ADMIN'
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('existing-token')).toBeInTheDocument();
    });

    act(() => {
      window.dispatchEvent(new CustomEvent('clouddesk:unauthorized'));
    });

    await waitFor(() => {
      expect(screen.getByText('no-token')).toBeInTheDocument();
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  test('can retry session verification', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'existing-token');
    authService.getMe
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockResolvedValueOnce({ _id: 'u1', name: 'Aarav', role: 'ADMIN' });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/could not verify your session/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('no-session-error')).toBeInTheDocument();
    });
  });

  test('clears token and session when getMe returns 403 for deactivated account', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'deactivated-token');
    authService.getMe.mockRejectedValue({
      response: { status: 403, data: { message: 'Your account has been deactivated.' } }
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('no-token')).toBeInTheDocument();
      expect(screen.getByText('no-session-error')).toBeInTheDocument();
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  test('clears stale sessionError after a successful login', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'existing-token');
    authService.getMe.mockRejectedValue({ response: { status: 503 } });
    authService.login.mockResolvedValue({
      token: 'fresh-token',
      user: { _id: 'u1', name: 'Aarav', role: 'ADMIN' }
    });

    const LoginConsumer = () => (
      <AuthContext.Consumer>
        {(value) => (
          <div>
            <span>{value.sessionError || 'no-session-error'}</span>
            <span>{value.token || 'no-token'}</span>
            <button
              type="button"
              onClick={() => value.login({ email: 'a@b.dev', password: 'Password123!' })}
            >
              SignIn
            </button>
          </div>
        )}
      </AuthContext.Consumer>
    );

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <LoginConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/could not verify your session/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'SignIn' }));

    await waitFor(() => {
      expect(screen.getByText('no-session-error')).toBeInTheDocument();
      expect(screen.getByText('fresh-token')).toBeInTheDocument();
    });
  });
});
