import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { IncidentForm } from '../components/incidents/IncidentForm';

describe('IncidentForm Validation', () => {
  test('shows validation errors for short title, missing service, and short description', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<IncidentForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: /create incident/i }));

    expect(screen.getByText(/title must be at least 3 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/affected service is required/i)).toBeInTheDocument();
    expect(screen.getByText(/description must be at least 10 characters/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits valid incident payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<IncidentForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/incident title/i), 'Redis cache failover');
    await user.type(screen.getByLabelText(/affected service/i), 'session-cache');
    await user.type(
      screen.getByLabelText(/description & impact/i),
      'Cache cluster failed over unexpectedly in production.'
    );
    await user.click(screen.getByRole('button', { name: /create incident/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Redis cache failover',
        affectedService: 'session-cache',
        category: 'Infrastructure',
        priority: 'Medium',
        environment: 'Production'
      })
    );
  });

  test('links resolutionNotes error to the resolution textarea in editing mode', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <IncidentForm
        isEditing
        isAdmin={false}
        initialValues={{
          title: 'Valid Incident Title',
          affectedService: 'auth-service',
          description: 'Detailed description exceeding ten characters.',
          resolutionNotes: 'x'.repeat(2001)
        }}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByLabelText(/priority/i)).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /create incident/i }));

    const resolutionInput = screen.getByLabelText(/resolution notes/i);
    const errorEl = screen.getByText(/resolution notes cannot exceed 2000 characters/i);
    expect(resolutionInput).toHaveAttribute('aria-invalid', 'true');
    expect(resolutionInput).toHaveAttribute('aria-describedby', errorEl.id);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
