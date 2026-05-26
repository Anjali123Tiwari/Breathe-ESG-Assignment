import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ReviewStatus, ValidationStatus, EmissionScope, SourceType, SyncStatus, RunStatus } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Formatting ───────────────────────────────────────────────────────────────
export function formatNumber(n: number, decimals = 0): string {
  return new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatEmissions(kgco2e: number): string {
  if (kgco2e >= 1_000_000) {
    return `${formatNumber(kgco2e / 1_000_000, 2)} tCO₂e (M)`;
  }
  if (kgco2e >= 1_000) {
    return `${formatNumber(kgco2e / 1_000, 1)} tCO₂e`;
  }
  return `${formatNumber(kgco2e, 1)} kgCO₂e`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor(diff / 60000);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  return `${mins}m ago`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  return `${bytes} B`;
}

// ─── Status Configs ────────────────────────────────────────────────────────────
export interface StatusConfig {
  label: string;
  colorClass: string;
  dotColor: string;
}

export const REVIEW_STATUS_CONFIG: Record<ReviewStatus, StatusConfig> = {
  PENDING:    { label: "Pending Review",  colorClass: "bg-amber-100 text-amber-800",    dotColor: "bg-amber-500" },
  APPROVED:   { label: "Approved",        colorClass: "bg-emerald-100 text-emerald-800", dotColor: "bg-emerald-500" },
  REJECTED:   { label: "Rejected",        colorClass: "bg-red-100 text-red-800",         dotColor: "bg-red-500" },
  SUSPICIOUS: { label: "Suspicious",      colorClass: "bg-orange-100 text-orange-800",   dotColor: "bg-orange-500" },
  LOCKED:     { label: "Locked",          colorClass: "bg-slate-100 text-slate-700",     dotColor: "bg-slate-500" },
};

export const VALIDATION_STATUS_CONFIG: Record<ValidationStatus, StatusConfig> = {
  PASS:    { label: "Pass",    colorClass: "bg-emerald-100 text-emerald-800", dotColor: "bg-emerald-500" },
  WARNING: { label: "Warning", colorClass: "bg-amber-100 text-amber-800",    dotColor: "bg-amber-500" },
  ERROR:   { label: "Error",   colorClass: "bg-red-100 text-red-800",         dotColor: "bg-red-500" },
};

export const SCOPE_CONFIG: Record<EmissionScope, { label: string; colorClass: string }> = {
  SCOPE_1: { label: "Scope 1", colorClass: "bg-orange-100 text-orange-800" },
  SCOPE_2: { label: "Scope 2", colorClass: "bg-sky-100 text-sky-800" },
  SCOPE_3: { label: "Scope 3", colorClass: "bg-purple-100 text-purple-800" },
};

export const SOURCE_TYPE_CONFIG: Record<SourceType, { label: string; icon: string; colorClass: string }> = {
  SAP_FUEL:              { label: "SAP Fuel",        icon: "🔥", colorClass: "bg-orange-100 text-orange-800" },
  SAP_PROCUREMENT:       { label: "SAP Procurement", icon: "📦", colorClass: "bg-slate-100 text-slate-700" },
  UTILITY_ELECTRICITY:   { label: "Electricity",     icon: "⚡", colorClass: "bg-sky-100 text-sky-800" },
  CORPORATE_TRAVEL:      { label: "Travel",           icon: "✈️", colorClass: "bg-purple-100 text-purple-800" },
};

export const SYNC_STATUS_CONFIG: Record<SyncStatus, StatusConfig> = {
  IDLE:      { label: "Idle",       colorClass: "bg-slate-100 text-slate-600",   dotColor: "bg-slate-400" },
  RUNNING:   { label: "Running",    colorClass: "bg-sky-100 text-sky-700",       dotColor: "bg-sky-500" },
  COMPLETED: { label: "Completed",  colorClass: "bg-emerald-100 text-emerald-800", dotColor: "bg-emerald-500" },
  FAILED:    { label: "Failed",     colorClass: "bg-red-100 text-red-700",       dotColor: "bg-red-500" },
};

export const RUN_STATUS_CONFIG: Record<RunStatus, StatusConfig> = {
  RUNNING:   { label: "Running",   colorClass: "bg-sky-100 text-sky-700",       dotColor: "bg-sky-500" },
  COMPLETED: { label: "Completed", colorClass: "bg-emerald-100 text-emerald-800", dotColor: "bg-emerald-500" },
  FAILED:    { label: "Failed",    colorClass: "bg-red-100 text-red-700",       dotColor: "bg-red-500" },
  PARTIAL:   { label: "Partial",   colorClass: "bg-amber-100 text-amber-800",   dotColor: "bg-amber-500" },
};
