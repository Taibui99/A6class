import {
  Trophy,
  LayoutDashboard,
  Sparkles,
  Gamepad2,
  Zap,
  Flower2,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  teacherOnly?: boolean;
};

export const navItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Tổng quan 12A6",
    shortLabel: "Trang chủ",
    icon: LayoutDashboard,
  },
  {
    href: "/praise",
    label: "Vườn hoa việc tốt",
    shortLabel: "Tuyên dương",
    icon: Sparkles,
  },
  {
    href: "/weekly-ranking",
    label: "Xếp hạng tuần",
    shortLabel: "Xếp hạng",
    icon: Trophy,
  },
  {
    href: "/game-duties",
    label: "Trò chơi & Trực nhật",
    shortLabel: "Trò chơi",
    icon: Gamepad2,
  },
  {
    href: "/nhanh-nhu-chop",
    label: "Nhanh như chớp",
    shortLabel: "Nhanh chớp",
    icon: Zap,
  },
  {
    href: "/minigame-20-10",
    label: "Minigame 20/10",
    shortLabel: "20/10",
    icon: Flower2,
  },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
