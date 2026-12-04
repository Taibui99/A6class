import {
  Trophy,
  LayoutDashboard,
  Sparkles,
  Gamepad2,
  Zap,
  Flower2,
  Users,
  UserCircle2,
  ClipboardCheck,
  BarChart3,
  Settings,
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
    href: "/my-space",
    label: "Không gian cá nhân",
    shortLabel: "Cá nhân",
    icon: UserCircle2,
  },
  {
    href: "/students",
    label: "Học sinh & Chấm điểm",
    shortLabel: "Học sinh",
    icon: Users,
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
    href: "/approvals",
    label: "Duyệt điểm & Lịch sử",
    shortLabel: "Duyệt điểm",
    icon: ClipboardCheck,
  },
  {
    href: "/stats",
    label: "Thống kê lớp",
    shortLabel: "Thống kê",
    icon: BarChart3,
  },
  {
    href: "/admin",
    label: "Quản trị GVCN",
    shortLabel: "Quản trị",
    icon: Settings,
    teacherOnly: true,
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
