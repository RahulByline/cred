const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div
        className={`${sizeClasses[size]} border-primary-500/30 border-t-primary-500 rounded-full animate-spin`}
      />
    </div>
  );
};

export const PageLoader = () => (
  <div className="flex items-center justify-center py-20">
    <LoadingSpinner size="lg" />
  </div>
);

export const CardSkeleton = () => (
  <div className="glass-card p-6 animate-pulse">
    <div className="h-4 bg-slate-200 dark:bg-dark-600 rounded w-3/4 mb-4" />
    <div className="h-3 bg-slate-200 dark:bg-dark-600 rounded w-1/2 mb-2" />
    <div className="h-3 bg-slate-200 dark:bg-dark-600 rounded w-2/3" />
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="space-y-3">
    {[...Array(rows)].map((_, i) => (
      <div key={i} className="glass-card p-4 animate-pulse">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-200 dark:bg-dark-600 rounded-xl" />
          <div className="flex-1">
            <div className="h-4 bg-slate-200 dark:bg-dark-600 rounded w-1/3 mb-2" />
            <div className="h-3 bg-slate-200 dark:bg-dark-600 rounded w-1/4" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default LoadingSpinner;








