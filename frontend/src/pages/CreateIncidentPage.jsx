import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { userService } from '../services/userService';
import { getApiErrorMessage } from '../services/api';
import { useAuth, useToast } from '../hooks/useAppContexts';
import { IncidentForm } from '../components/incidents/IncidentForm';
import { ErrorAlert } from '../components/common/ErrorAlert';

export const CreateIncidentPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    userService
      .list()
      .then(setUsers)
      .catch(() => setUsers([]));
  }, [isAdmin]);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setError('');
    try {
      const incident = await incidentService.create(payload);
      toast.success(`Incident ${incident.incidentCode} created.`);
      navigate(`/incidents/${incident._id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create incident.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Report New Incident
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Log an operational issue or service degradation for triage and resolution.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <ErrorAlert message={error} />
        </div>
        <IncidentForm
          users={users}
          isAdmin={isAdmin}
          submitting={submitting}
          submitLabel="Submit Incident"
          onSubmit={handleCreate}
          onCancel={() => navigate('/incidents')}
        />
      </div>
    </div>
  );
};
