import { cn } from "@/lib/utils";

const sizes = {
  sm: "w-[124px]",
  md: "w-[164px]",
  lg: "w-[228px]",
} as const;

/**
 * Logo A6Class bản "Pop Gen-Z": chữ A + số 6 nét vàng kẹo, chữ "A6" ăn theo
 * màu chữ cha (currentColor — nền sáng ra mực, nền tối ra kem), chữ "CLASS"
 * hồng pop, chấm vàng. Vui nhưng phẳng.
 *
 * `id` cố định vì mọi bản sao đều vẽ cùng một gradient: trình duyệt lấy
 * định nghĩa đầu tiên, mà các bản sao giống hệt nhau nên không sai khác.
 */
export function Logo({
  size = "md",
  className,
}: {
  size?: keyof typeof sizes;
  className?: string;
}) {
  const iconSize = size === "sm" ? "size-8" : size === "lg" ? "size-12" : "size-10";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <span
      role="img"
      aria-label="A6Class"
      className={cn("inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <img
        src="/logo-a6.jpg?v=3"
        alt="Logo A6Class"
        className={cn(
          "shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-pink-200/70",
          iconSize
        )}
      />
      <span className={cn("font-black tracking-tight", textSize)}>
        A6<span className="text-[#FF5C8A]">Class</span>
      </span>
    </span>
  );
}