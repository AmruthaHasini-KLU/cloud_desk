import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Edit3, Trash2 } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { userService } from '../services/userService';
import { getApiErrorMessage } from '../services/api';
import { useAuth, useToast } from '../hooks/useAppContexts';
import { formatDateTime, getNextStatusesForRole } from '../utils/constants';
import { EnvironmentBadge, PriorityBadge, StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { IncidentForm } from '../components/incidents/IncidentForm';
import { CommentsSection } from '../components/incidents/CommentsSection';
import { AuditTimeline } from '../components/incidents/AuditTimeline';

export const IncidentDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [incident, setIncident] = useState(null);
  const [comments, setComments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [resolutionDraft, setResolutionDraft] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, commentsData] = await Promise.all([
        incidentService.getById(id),
        incidentService.getComments(id)
      ]);
      setIncident(incData);
      setResolutionDraft(incData.resolutionNotes || '');
      setComments(commentsData);

      if (isAdmin) {
        const [auditData, usersData] = await Promise.all([
          incidentService.getAuditLogs(id),
          userService.list()
        ]);
        setAuditLogs(auditData);
        setUsers(usersData);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load incident details.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const refreshAuditIfAdmin = async () => {
    if (isAdmin) {
      const logs = await incidentService.getAuditLogs(id);
      setAuditLogs(logs);
    }
  };

  const handleUpdateIncident = async (payload) => {
    setSavingEdit(true);
    try {
      const updated = await incidentService.update(id, payload);
      setIncident(updated);
      setResolutionDraft(updated.resolutionNotes || '');
      setIsEditing(false);
      await refreshAuditIfAdmin();
      toast.success('Incident details updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update incident.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    setUpdatingStatus(true);
    try {
      const updated = await incidentService.updateStatus(id, {
        status: nextStatus,
        resolutionNotes: resolutionDraft
      });
      setIncident(updated);
      await refreshAuditIfAdmin();
      toast.success(`Incident moved to ${nextStatus}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssign = async (event) => {
    const nextAssignee = event.target.value || null;
    setAssigning(true);
    try {
      const updated = await incidentService.assign(id, nextAssignee);
      setIncident(updated);
      await refreshAuditIfAdmin();
      toast.success(
        updated.assignedTo
          ? `Assigned to ${updated.assignedTo.name}`
          : 'Incident unassigned'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update assignment.'));
    } finally {
      setAssigning(false);
    }
  };

  const handleAddComment = async (message) => {
    setPostingComment(true);
    try {
      const newComment = await incidentService.addComment(id, message);
      setComments((prev) => [...prev, newComment]);
      toast.success('Comment posted.');
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to post comment.'));
      return false;
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteIncident = async () => {
    setDeleting(true);
    try {
      await incidentService.remove(id);
      toast.success('Incident deleted.');
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete incident.'));
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading incident details..." />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/incidents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Incidents
        </Link>
        <ErrorAlert message={error} onRetry={loadDetails} />
      </div>
    );
  }

  if (!incident) return null;

  const nextStatuses = getNextStatusesForRole(incident.status, user?.role);
  const canEdit = isAdmin || incident.status !== 'Closed';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Incidents
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-slate-200/80 px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
              {incident.incidentCode}
            </span>
            <PriorityBadge priority={incident.priority} />
            <StatusBadge status={incident.status} />
            <EnvironmentBadge environment={incident.environment} />
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {incident.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && !isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              Edit Details
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {isEditing ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">Edit Incident</h2>
              <IncidentForm
                initialValues={incident}
                isAdmin={isAdmin}
                isEditing
                submitting={savingEdit}
                submitLabel="Save Changes"
                onSubmit={handleUpdateIncident}
                onCancel={() => setIsEditing(false)}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Incident Summary
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {incident.description}
              </p>

              {incident.resolutionNotes && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Resolution Notes
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-emerald-950">
                    {incident.resolutionNotes}
                  </p>
                </div>
              )}
            </div>
          )}

          <CommentsSection
            comments={comments}
            onAddComment={handleAddComment}
            submitting={postingComment}
          />
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">Workflow Actions</h3>
            <p className="mt-1 text-xs text-slate-500">
              Current stage: <span className="font-semibold text-slate-700">{incident.status}</span>
            </p>

            {nextStatuses.length > 0 ? (
              <div className="mt-4 space-y-3">
                {nextStatuses.includes('Resolved') && (
                  <div>
                    <label
                      htmlFor="resolution-notes-quick"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Resolution Notes (optional)
                    </label>
                    <textarea
                      id="resolution-notes-quick"
                      rows={2}
                      value={resolutionDraft}
                      onChange={(e) => setResolutionDraft(e.target.value)}
                      placeholder="Summarize root cause or fix..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {nextStatuses.map((nextStatus) => (
                    <button
                      key={nextStatus}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusChange(nextStatus)}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50 ${
                        nextStatus === 'Resolved'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : nextStatus === 'Closed'
                            ? 'bg-slate-700 hover:bg-slate-800'
                            : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      {updatingStatus ? 'Updating...' : `Mark ${nextStatus}`}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                No further workflow transitions available for your role.
              </p>
            )}

            {isAdmin && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <label htmlFor="assign-select" className="block text-xs font-semibold text-slate-700">
                  Assigned Developer
                </label>
                <select
                  id="assign-select"
                  value={incident.assignedTo?._id || ''}
                  disabled={assigning}
                  onChange={handleAssign}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                >
                  <option value="">Unassigned</option>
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
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">Metadata</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Service</dt>
                <dd className="font-medium text-slate-900">{incident.affectedService}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-900">{incident.category}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Reported By</dt>
                <dd className="font-medium text-slate-900">
                  {incident.reportedBy?.name || 'Unknown'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Assigned To</dt>
                <dd className="font-medium text-slate-900">
                  {incident.assignedTo?.name || 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Created</dt>
                <dd className="text-xs text-slate-700">{formatDateTime(incident.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Updated</dt>
                <dd className="text-xs text-slate-700">{formatDateTime(incident.updatedAt)}</dd>
              </div>
              {incident.resolvedAt && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Resolved</dt>
                  <dd className="text-xs text-emerald-700">
                    {formatDateTime(incident.resolvedAt)}
                  </dd>
                </div>
              )}
              {incident.closedAt && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Closed</dt>
                  <dd className="text-xs text-slate-700">{formatDateTime(incident.closedAt)}</dd>
                </div>
              )}
            </dl>
          </div>

          {isAdmin && <AuditTimeline auditLogs={auditLogs} />}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Delete Incident"
        message={`Are you sure you want to permanently delete ${incident.incidentCode}? Associated comments and audit logs will also be removed.`}
        confirmLabel="Delete Incident"
        loading={deleting}
        onConfirm={handleDeleteIncident}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
