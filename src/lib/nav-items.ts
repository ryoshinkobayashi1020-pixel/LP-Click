import { BarChart3, FileText, LayoutDashboard, Package, Rows3, type LucideIcon } from "lucide-react";

export const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/products", label: "プロダクト", icon: Package },
  { href: "/lps", label: "誘導一覧", icon: Rows3 },
  { href: "/analytics", label: "分析", icon: BarChart3 },
  { href: "/reports", label: "レポート", icon: FileText },
];
