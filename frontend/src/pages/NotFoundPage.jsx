import { Link } from 'react-router-dom';
import { ShieldQuestion } from 'lucide-react';

export const NotFoundPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-white shadow-md">
      <ShieldQuestion className="h-8 w-8" />
    </div>
    <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-blue-600">404 Error</p>
    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Page not found</h1>
    <p className="mt-2 max-w-md text-sm text-slate-500">
      The CloudDesk route you requested does not exist or may have been moved.
    </p>
    <Link
      to="/dashboard"
      className="mt-6 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
    >
      Return to Dashboard
    </Link>
  </div>
);
