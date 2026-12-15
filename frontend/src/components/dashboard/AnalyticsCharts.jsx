import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend
} from 'recharts';

const PRIORITY_COLORS = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#0284c7'
};

const STATUS_COLORS = {
  Open: '#2563eb',
  'In Progress': '#4f46e5',
  Resolved: '#059669',
  Closed: '#64748b'
};

const ChartCard = ({ title, subtitle, children }) => (
  <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    </div>
    <div className="h-64 w-full">{children}</div>
  </div>
);

export const AnalyticsCharts = ({ analytics }) => {
  if (!analytics) return null;

  const { byPriority = [], byStatus = [], byCategory = [], trends = [] } = analytics;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartCard title="Incidents by Priority" subtitle="Active and historical severity distribution">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={byPriority} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <Tooltip />
            <Bar dataKey="count" name="Incidents" radius={[6, 6, 0, 0]}>
              {byPriority.map((entry) => (
                <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] || '#2563eb'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Incidents by Status" subtitle="Workflow lifecycle distribution">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={byStatus}
              dataKey="count"
              nameKey="name"
              cx="50%"
              cy="48%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
            >
              {byStatus.map((entry) => (
                <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#64748b'} />
              ))}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" height={32} iconType="circle" />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Incidents by Category" subtitle="Affected operational domains">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={byCategory}
            layout="vertical"
            margin={{ top: 4, right: 20, left: 24, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              tick={{ fontSize: 12, fill: '#475569' }}
            />
            <Tooltip />
            <Bar dataKey="count" name="Incidents" fill="#1e40af" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="14-Day Incident Creation Trend"
        subtitle="Reported volume and current resolved/closed status, grouped by creation date"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <Tooltip />
            <Legend verticalAlign="top" height={28} />
            <Area
              type="monotone"
              dataKey="created"
              name="Reported"
              stroke="#2563eb"
              fill="#dbeafe"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="resolved"
              name="Current Resolved / Closed"
              stroke="#059669"
              fill="#d1fae5"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};
