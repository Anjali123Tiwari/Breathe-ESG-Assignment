import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string;
  subtext?: string;
  icon: LucideIcon;
  iconColorClass?: string;
  trend?: { direction: "up" | "down" | "neutral"; label: string; positive?: boolean };
  accent?: "emerald" | "amber" | "red" | "sky" | "default";
  className?: string;
}

const accentBorder: Record<string, string> = {
  emerald: "border-l-4 border-l-emerald-500",
  amber:   "border-l-4 border-l-amber-500",
  red:     "border-l-4 border-l-red-500",
  sky:     "border-l-4 border-l-sky-500",
  default: "",
};

export default function MetricCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconColorClass = "text-slate-400",
  trend,
  accent = "default",
  className,
}: MetricCardProps) {
  return (
    <div className={cn("metric-card", accentBorder[accent], className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</p>
          <p className="text-2xl font-bold text-slate-900 leading-tight">{value}</p>
          {subtext && <p className="text-xs text-slate-500 mt-1">{subtext}</p>}
          {trend && (
            <p
              className={cn(
                "text-xs mt-1.5 font-medium",
                trend.positive === undefined
                  ? "text-slate-500"
                  : trend.positive
                  ? "text-emerald-600"
                  : "text-red-600",
              )}
            >
              {trend.direction === "up" ? "↑" : trend.direction === "down" ? "↓" : "→"}{" "}
              {trend.label}
            </p>
          )}
        </div>
        <div className={cn("p-2.5 rounded-lg bg-slate-50", iconColorClass)}>
          <Icon size={20} strokeWidth={1.75} />
        </div>
      </div>
    </div>
  );
}
