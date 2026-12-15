/**
 * Lightweight 0ms transition bridge while /praise server data loads.
 * Prevents tap freeze without starting a prematurely cut-off animation.
 */
export default function PraiseLoading() {
  return (
    <div className="fixed inset-0 z-[130] flex flex-col items-center justify-center bg-[#FFF8FB] px-6 text-center select-none">
      <div className="size-10 animate-pulse rounded-full bg-gradient-to-br from-pink-400 to-rose-400 shadow-sm" />
      <p className="mt-3 text-xs font-bold tracking-wide text-pink-500">
        Đang mở Vườn hoa 12A6...
      </p>
    </div>
  );
}
