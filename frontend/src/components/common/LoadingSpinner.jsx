export const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">{content}</div>
    );
  }

  return content;
};

export const SkeletonCard = () => (
  <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="h-4 w-24 rounded bg-slate-200" />
    <div className="mt-3 h-8 w-16 rounded bg-slate-200" />
    <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
  </div>
);
