import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="animate-fade-in space-y-6" aria-busy="true" aria-label="Đang tải">
      <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#EC4899] via-[#F43F5E] to-[#FB7185] px-6 py-10 text-center text-white shadow-[0_12px_32px_rgba(236,72,153,0.25)]">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-white/20 text-3xl shadow-sm backdrop-blur-xs entry-bob motion-reduce:animate-none">
          🌸
        </div>
        <p className="text-sm font-extrabold tracking-wide">Đang tải dữ liệu lớp 12A6…</p>
        <div
          role="status"
          aria-label="Tiến trình tải"
          className="h-2 w-52 overflow-hidden rounded-full bg-white/25"
        >
          <span className="entry-progress block h-full w-1/3 rounded-full bg-amber-300 motion-reduce:animate-none" />
        </div>
      </div>

      <div className="space-y-2">
        <Skeleton className="h-7 w-48 rounded-xl bg-pink-100/70" />
        <Skeleton className="h-4 w-64 rounded-xl bg-pink-100/50" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-3xl bg-pink-100/60" />
        <Skeleton className="h-28 rounded-3xl bg-pink-100/60" />
        <Skeleton className="h-28 rounded-3xl bg-pink-100/60" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-44 rounded-3xl bg-pink-100/50" />
        <Skeleton className="h-44 rounded-3xl bg-pink-100/50" />
      </div>
    </div>
  );
}
