"use client";

import { usePathname } from "next/navigation";

export function AnimatedPage({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="anim-page-reveal">
      {children}
    </div>
  );
}
