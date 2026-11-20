/**
 * Icons for the signed-in nav. The items themselves, their order, groups,
 * permission gating and active-route rules live in @shared/nav-model so they
 * stay unit-tested; this file only adds what React needs.
 */
import {
  Home,
  Radar,
  Target,
  Briefcase,
  FileText,
  FileCheck,
  ReceiptIndianRupee as Receipt,
  UserCircle,
  Settings,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { NavKey } from "@shared/nav-model";

export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  home: Home,
  league: UsersRound,
  outbound: Radar,
  leads: Target,
  deals: Briefcase,
  quotations: FileText,
  agreements: FileCheck,
  invoices: Receipt,
  profile: UserCircle,
  settings: Settings,
};

export {
  NAV_ITEMS, NAV_GROUP_LABELS, navItem, canSeeNavItem, desktopNavSections, mobileBarItems, moreSheetSections, isMoreActive,
  desktopBarItems, desktopMoreSections, desktopMoreActive,
  type NavItem, type NavKey, type NavGroup, type NavSection,
} from "@shared/nav-model";
