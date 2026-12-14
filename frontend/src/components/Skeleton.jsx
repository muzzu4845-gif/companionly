export function SkeletonLine({ className = 'h-4 w-full' }) {
  return <div className={`skeleton ${className}`} />;
}

export function ProfileCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton h-56 w-full rounded-none" />
      <div className="space-y-3 p-5">
        <SkeletonLine className="h-5 w-2/3" />
        <SkeletonLine className="h-3 w-1/2" />
        <div className="flex gap-2 pt-1">
          <SkeletonLine className="h-6 w-16 rounded-full" />
          <SkeletonLine className="h-6 w-20 rounded-full" />
        </div>
        <SkeletonLine className="h-10 w-full rounded-full" />
      </div>
    </div>
  );
}

export function CardsSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <ProfileCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card flex items-center gap-4 p-4">
          <div className="skeleton h-14 w-14 rounded-full" />
          <div className="flex-1 space-y-2">
            <SkeletonLine className="h-4 w-1/3" />
            <SkeletonLine className="h-3 w-1/2" />
          </div>
          <SkeletonLine className="h-8 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="container-page space-y-6 py-10">
      <SkeletonLine className="h-8 w-1/3" />
      <SkeletonLine className="h-4 w-2/3" />
      <CardsSkeleton count={3} />
    </div>
  );
}
