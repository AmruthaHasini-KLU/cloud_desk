import { PRIORITY_STYLES, ROLE_STYLES, STATUS_STYLES } from '../../utils/constants';

export const PriorityBadge = ({ priority }) => {
  const style = PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          priority === 'Critical'
            ? 'bg-red-600'
            : priority === 'High'
              ? 'bg-orange-500'
              : priority === 'Medium'
                ? 'bg-amber-500'
                : 'bg-sky-500'
        }`}
      />
      {priority}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {status}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const style = ROLE_STYLES[role] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide ${style}`}
    >
      {role}
    </span>
  );
};

export const EnvironmentBadge = ({ environment }) => (
  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">
    {environment}
  </span>
);
