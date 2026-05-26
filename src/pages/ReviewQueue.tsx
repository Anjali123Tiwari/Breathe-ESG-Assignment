import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Filter, ChevronRight, AlertTriangle, Clock, XCircle, CheckCircle, Lock } from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import StatusBadge from "@/components/features/StatusBadge";
import { NORMALIZED_RECORDS } from "@/lib/mockData";
import {
  formatEmissions, formatDate, formatNumber,
  REVIEW_STATUS_CONFIG, VALIDATION_STATUS_CONFIG, SCOPE_CONFIG, SOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { ReviewStatus, ValidationStatus } from "@/types";
import { toast } from "sonner";

type Tab = "all" | "pending" | "suspicious" | "errors" | "approved";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ size: number; className?: string }> }[] = [
  { id: "all",        label: "All Records",   icon: Filter },
  { id: "pending",    label: "Pending",       icon: Clock },
  { id: "suspicious", label: "Suspicious",    icon: AlertTriangle },
  { id: "errors",     label: "Errors",        icon: XCircle },
  { id: "approved",   label: "Approved",      icon: CheckCircle },
];

export default function ReviewQueue() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as Tab) || "all";
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [records, setRecords] = useState(NORMALIZED_RECORDS);

  const filtered = records.filter((r) => {
    if (activeTab === "pending")    return r.review_status === "PENDING";
    if (activeTab === "suspicious") return r.is_suspicious || r.review_status === "SUSPICIOUS";
    if (activeTab === "errors")     return r.validation_status === "ERROR";
    if (activeTab === "approved")   return r.review_status === "APPROVED" || r.review_status === "LOCKED";
    return true;
  });

  const counts: Record<Tab, number> = {
    all:        records.length,
    pending:    records.filter((r) => r.review_status === "PENDING").length,
    suspicious: records.filter((r) => r.is_suspicious || r.review_status === "SUSPICIOUS").length,
    errors:     records.filter((r) => r.validation_status === "ERROR").length,
    approved:   records.filter((r) => r.review_status === "APPROVED" || r.review_status === "LOCKED").length,
  };

  const handleApprove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, review_status: "APPROVED" as ReviewStatus, reviewed_by: "Emma Clarke", reviewed_at: new Date().toISOString(), locked_at: new Date().toISOString() }
          : r,
      ),
    );
    toast.success("Record approved and locked", { description: "Record is now immutable and included in emissions totals." });
  };

  const handleReject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, review_status: "REJECTED" as ReviewStatus, reviewed_by: "Emma Clarke", reviewed_at: new Date().toISOString() }
          : r,
      ),
    );
    toast.error("Record rejected", { description: "Record excluded from emissions totals. Re-submission required." });
  };

  return (
    <div>
      <TopBar
        title="Review Queue"
        subtitle={`${counts.pending} pending · ${counts.suspicious} suspicious · ${counts.errors} errors`}
      />

      <div className="p-6 animate-fade-in">
        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-5 w-fit">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <Icon size={14} className="flex-shrink-0" />
              {label}
              {counts[id] > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                  activeTab === id
                    ? id === "suspicious" || id === "errors"
                      ? "bg-red-100 text-red-700"
                      : id === "pending"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}>
                  {counts[id]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <CheckCircle size={32} className="text-emerald-400 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm font-semibold">No records in this category</p>
              <p className="text-xs mt-1">All caught up!</p>
            </div>
          ) : (
            <table className="w-full data-table">
              <thead>
                <tr>
                  <th className="text-left">Record ID</th>
                  <th className="text-left">Source</th>
                  <th className="text-left">Category / Period</th>
                  <th className="text-left">Scope</th>
                  <th className="text-right">Emissions</th>
                  <th className="text-left">Validation</th>
                  <th className="text-left">Review Status</th>
                  <th className="text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rec) => {
                  const reviewCfg = REVIEW_STATUS_CONFIG[rec.review_status];
                  const valCfg = VALIDATION_STATUS_CONFIG[rec.validation_status];
                  const scopeCfg = SCOPE_CONFIG[rec.scope];
                  const srcCfg = SOURCE_TYPE_CONFIG[rec.source_type];
                  const isLocked = rec.review_status === "LOCKED" || rec.review_status === "APPROVED";
                  const isActionable = rec.review_status === "PENDING" || rec.review_status === "SUSPICIOUS";

                  return (
                    <tr
                      key={rec.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/review/${rec.id}`)}
                    >
                      <td>
                        <div className="flex items-center gap-1.5">
                          <span className="mono-value text-slate-500">{rec.id}</span>
                          {rec.was_edited && (
                            <span className="text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded font-medium">edited</span>
                          )}
                          {rec.is_suspicious && (
                            <AlertTriangle size={12} className="text-orange-500" />
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mono-value truncate max-w-[140px]">{rec.source_reference}</p>
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${srcCfg.colorClass}`}>
                          {srcCfg.icon} {srcCfg.label}
                        </span>
                      </td>
                      <td>
                        <p className="text-xs font-medium text-slate-800 max-w-[160px] leading-snug">{rec.category}</p>
                        <p className="text-xs text-slate-400">{formatDate(rec.reporting_period_start)} → {formatDate(rec.reporting_period_end)}</p>
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${scopeCfg.colorClass}`}>
                          {scopeCfg.label}
                        </span>
                      </td>
                      <td className="text-right">
                        <span className="font-semibold text-slate-900">{formatEmissions(rec.emissions_kgco2e)}</span>
                      </td>
                      <td>
                        <StatusBadge size="sm" colorClass={valCfg.colorClass} dotColor={valCfg.dotColor} label={valCfg.label} />
                        {rec.anomaly_flags.length > 0 && (
                          <p className="text-xs text-orange-600 mt-0.5">{rec.anomaly_flags.length} anomaly flag{rec.anomaly_flags.length > 1 ? "s" : ""}</p>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge size="sm" colorClass={reviewCfg.colorClass} dotColor={reviewCfg.dotColor} label={reviewCfg.label} />
                          {isLocked && <Lock size={12} className="text-slate-400" />}
                        </div>
                      </td>
                      <td>
                        {isActionable && (
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => handleApprove(rec.id, e)}
                              className="p-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg transition-colors"
                              title="Approve"
                              aria-label="Approve record"
                            >
                              <CheckCircle size={14} />
                            </button>
                            <button
                              onClick={(e) => handleReject(rec.id, e)}
                              className="p-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                              title="Reject"
                              aria-label="Reject record"
                            >
                              <XCircle size={14} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); navigate(`/review/${rec.id}`); }}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors"
                              title="View detail"
                              aria-label="View record detail"
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        )}
                        {!isActionable && (
                          <button
                            onClick={(e) => { e.stopPropagation(); navigate(`/review/${rec.id}`); }}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors"
                            aria-label="View record detail"
                          >
                            <ChevronRight size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <p className="text-xs text-slate-400 mt-3">
          Showing {filtered.length} of {records.length} total records.
          Approved records are locked and immutable — contact your administrator to unlock for amendment.
        </p>
      </div>
    </div>
  );
}
