export function SkeletonLoader({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-100 ${className}`}
      aria-hidden="true"
    />
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <SkeletonLoader className="h-44 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <SkeletonLoader className="h-4 w-24" />
        <SkeletonLoader className="h-5 w-3/4 bg-slate-200" />
        <SkeletonLoader className="h-4 w-1/2" />
        <div className="flex items-center justify-between pt-2">
          <SkeletonLoader className="h-4 w-24" />
          <SkeletonLoader className="h-8 w-24" />
        </div>
      </div>
    </div>
  );
}

export function ListRowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <SkeletonLoader className="h-10 w-10 rounded-full" />
        <div className="space-y-2">
          <SkeletonLoader className="h-4 w-40 bg-slate-200" />
          <SkeletonLoader className="h-3 w-56" />
        </div>
      </div>
      <SkeletonLoader className="h-8 w-20" />
    </div>
  );
}

export function PersonCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start gap-3.5">
        <SkeletonLoader className="h-12 w-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <SkeletonLoader className="h-4 w-32 bg-slate-200" />
          <SkeletonLoader className="h-3 w-24" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <SkeletonLoader className="h-3 w-full" />
        <SkeletonLoader className="h-3 w-4/5" />
      </div>
      <div className="mt-4 flex gap-2">
        <SkeletonLoader className="h-6 w-16 rounded-full" />
        <SkeletonLoader className="h-6 w-16 rounded-full" />
      </div>
      <SkeletonLoader className="mt-5 h-9 w-full" />
    </div>
  );
}
