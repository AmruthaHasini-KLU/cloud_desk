import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { LoginPage } from '../pages/LoginPage';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

const renderLogin = (loginMock = vi.fn()) => {
  return render(
    <ToastProvider>
      <AuthContext.Provider
        value={{
          user: null,
          token: null,
          loading: false,
          isAuthenticated: false,
          isAdmin: false,
          login: loginMock,
          register: vi.fn(),
          logout: vi.fn(),
          refreshUser: vi.fn(),
          setUser: vi.fn()
        }}
      >
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastProvider>
  );
};

describe('LoginPage Validation & Submission', () => {
  test('displays validation errors when submitting empty login form', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn();
    renderLogin(loginMock);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText(/email address is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  test('displays email format error for invalid email', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn();
    renderLogin(loginMock);

    await user.type(screen.getByLabelText(/email address/i), 'not-an-email');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  test('calls login with trimmed email and password when valid', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue({ name: 'Aarav Mehta' });
    renderLogin(loginMock);

    await user.type(screen.getByLabelText(/email address/i), 'admin@clouddesk.dev');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(loginMock).toHaveBeenCalledWith({
      email: 'admin@clouddesk.dev',
      password: 'Password123!'
    });
  });
});
