import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Database,
  Upload,
  ClipboardCheck,
  ScrollText,
  Leaf,
  Building2,
  ChevronRight,
} from "lucide-react";
import { CURRENT_TENANT } from "@/lib/mockData";

const NAV_ITEMS = [
  { to: "/",           icon: LayoutDashboard, label: "Dashboard",     badge: null },
  { to: "/sources",    icon: Database,        label: "Data Sources",  badge: null },
  { to: "/upload",     icon: Upload,          label: "Upload Data",   badge: null },
  { to: "/review",     icon: ClipboardCheck,  label: "Review Queue",  badge: 48 },
  { to: "/audit-logs", icon: ScrollText,      label: "Audit Logs",    badge: null },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 flex-shrink-0 bg-[#1e293b] flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-700">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
            <Leaf size={16} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <span className="text-white font-bold text-base leading-tight block">Breathe ESG</span>
            <span className="text-slate-400 text-xs">Data Platform</span>
          </div>
        </div>
      </div>

      {/* Tenant */}
      <div className="px-4 py-3 mx-3 mt-3 rounded-lg bg-slate-700/50 border border-slate-600/50">
        <div className="flex items-center gap-2.5">
          <Building2 size={14} className="text-slate-400 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-white text-xs font-semibold truncate">{CURRENT_TENANT.company_name}</p>
            <p className="text-slate-400 text-xs">FY {CURRENT_TENANT.reporting_year}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider px-3 mb-2">Navigation</p>
        {NAV_ITEMS.map(({ to, icon: Icon, label, badge }) => {
          const isActive =
            to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn("sidebar-item", isActive && "sidebar-item-active")}
            >
              <Icon size={16} strokeWidth={2} className="flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {badge !== null && (
                <span
                  className={cn(
                    "text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center",
                    isActive ? "bg-white/20 text-white" : "bg-amber-500 text-white",
                  )}
                >
                  {badge}
                </span>
              )}
              {isActive && <ChevronRight size={14} className="flex-shrink-0" />}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-slate-700">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">
            EC
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-xs font-semibold truncate">Emma Clarke</p>
            <p className="text-slate-400 text-xs">ESG Analyst</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
