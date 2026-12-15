import { useState } from 'react';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_ENVIRONMENTS,
  INCIDENT_PRIORITIES
} from '../../utils/constants';

export const IncidentForm = ({
  initialValues = {},
  users = [],
  isAdmin = false,
  isEditing = false,
  submitting = false,
  submitLabel = 'Create Incident',
  onSubmit,
  onCancel
}) => {
  const [form, setForm] = useState({
    title: initialValues.title || '',
    description: initialValues.description || '',
    category: initialValues.category || 'Infrastructure',
    priority: initialValues.priority || 'Medium',
    affectedService: initialValues.affectedService || '',
    environment: initialValues.environment || 'Production',
    assignedTo: initialValues.assignedTo?._id || initialValues.assignedTo || '',
    resolutionNotes: initialValues.resolutionNotes || ''
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    } else if (form.title.trim().length > 160) {
      nextErrors.title = 'Title cannot exceed 160 characters.';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    } else if (form.description.trim().length > 5000) {
      nextErrors.description = 'Description cannot exceed 5000 characters.';
    }
    if (!form.affectedService.trim()) {
      nextErrors.affectedService = 'Affected service is required.';
    } else if (form.affectedService.trim().length > 120) {
      nextErrors.affectedService = 'Affected service cannot exceed 120 characters.';
    }
    if (form.resolutionNotes.trim().length > 2000) {
      nextErrors.resolutionNotes = 'Resolution notes cannot exceed 2000 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      affectedService: form.affectedService.trim(),
      environment: form.environment
    };

    if (!isEditing || isAdmin) {
      payload.priority = form.priority;
    }

    if (!isEditing && isAdmin && form.assignedTo) {
      payload.assignedTo = form.assignedTo;
    }

    if (isEditing) {
      payload.resolutionNotes = form.resolutionNotes.trim();
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="incident-title" className="block text-sm font-medium text-slate-700">
          Incident Title <span className="text-red-500">*</span>
        </label>
        <input
          id="incident-title"
          type="text"
          maxLength={160}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'incident-title-error' : undefined}
          value={form.title}
          onChange={handleChange('title')}
          placeholder="e.g., Production Kubernetes ingress returning 502 errors"
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        {errors.title && (
          <p id="incident-title-error" role="alert" className="mt-1 text-xs text-red-600">
            {errors.title}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="incident-category" className="block text-sm font-medium text-slate-700">
            Category <span className="text-red-500">*</span>
          </label>
          <select
            id="incident-category"
            value={form.category}
            onChange={handleChange('category')}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {INCIDENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="incident-priority" className="block text-sm font-medium text-slate-700">
            Priority <span className="text-red-500">*</span>
          </label>
          <select
            id="incident-priority"
            value={form.priority}
            disabled={isEditing && !isAdmin}
            onChange={handleChange('priority')}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-500"
          >
            {INCIDENT_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          {isEditing && !isAdmin && (
            <p className="mt-1 text-xs text-slate-500">Only administrators can change priority.</p>
          )}
        </div>

        <div>
          <label htmlFor="incident-service" className="block text-sm font-medium text-slate-700">
            Affected Service <span className="text-red-500">*</span>
          </label>
          <input
            id="incident-service"
            type="text"
            maxLength={120}
            aria-invalid={Boolean(errors.affectedService)}
            aria-describedby={
              errors.affectedService ? 'incident-service-error' : undefined
            }
            value={form.affectedService}
            onChange={handleChange('affectedService')}
            placeholder="e.g., auth-api, edge-ingress-gateway"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.affectedService && (
            <p id="incident-service-error" role="alert" className="mt-1 text-xs text-red-600">
              {errors.affectedService}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="incident-environment"
            className="block text-sm font-medium text-slate-700"
          >
            Environment <span className="text-red-500">*</span>
          </label>
          <select
            id="incident-environment"
            value={form.environment}
            onChange={handleChange('environment')}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {INCIDENT_ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!isEditing && isAdmin && (
        <div>
          <label htmlFor="incident-assignee" className="block text-sm font-medium text-slate-700">
            Assign Developer (Optional)
          </label>
          <select
            id="incident-assignee"
            value={form.assignedTo}
            onChange={handleChange('assignedTo')}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">Leave Unassigned</option>
            {users
              .filter((u) => u.isActive !== false)
              .map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="incident-description" className="block text-sm font-medium text-slate-700">
          Description & Impact <span className="text-red-500">*</span>
        </label>
        <textarea
          id="incident-description"
          rows={4}
          maxLength={5000}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'incident-description-error' : undefined}
          value={form.description}
          onChange={handleChange('description')}
          placeholder="Describe symptoms, error logs, blast radius, and reproduction steps..."
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        {errors.description && (
          <p id="incident-description-error" role="alert" className="mt-1 text-xs text-red-600">
            {errors.description}
          </p>
        )}
      </div>

      {isEditing && (
        <div>
          <label htmlFor="incident-resolution" className="block text-sm font-medium text-slate-700">
            Resolution Notes
          </label>
          <textarea
            id="incident-resolution"
            rows={3}
            maxLength={2000}
            aria-invalid={Boolean(errors.resolutionNotes)}
            aria-describedby={
              errors.resolutionNotes ? 'incident-resolution-error' : undefined
            }
            value={form.resolutionNotes}
            onChange={handleChange('resolutionNotes')}
            placeholder="Document root cause and mitigation details..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.resolutionNotes && (
            <p id="incident-resolution-error" role="alert" className="mt-1 text-xs text-red-600">
              {errors.resolutionNotes}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};
