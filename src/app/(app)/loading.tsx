import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải">
      <div className="space-y-2 px-0.5">
        <Skeleton className="h-3.5 w-28 rounded-md bg-slate-200/80" />
        <Skeleton className="h-8 w-56 rounded-xl bg-slate-200/80" />
        <Skeleton className="h-3.5 w-44 rounded-md bg-slate-200/60" />
      </div>

      <Skeleton className="h-28 w-full rounded-2xl bg-rose-100/60" />

      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-44 rounded-2xl bg-slate-200/60" />
        <Skeleton className="h-44 rounded-2xl bg-slate-200/60" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-24 rounded-2xl bg-slate-200/50" />
        <Skeleton className="h-24 rounded-2xl bg-slate-200/50" />
        <Skeleton className="h-24 rounded-2xl bg-slate-200/50" />
      </div>
    </div>
  );
}
