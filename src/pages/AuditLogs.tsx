import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ExternalLink, Shield, Filter } from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import { AUDIT_LOGS } from "@/lib/mockData";
import { formatDateTime } from "@/lib/utils";
import type { AuditAction } from "@/types";

const ACTION_COLORS: Record<AuditAction, string> = {
  RECORD_CREATED:       "bg-sky-100 text-sky-800",
  RECORD_UPDATED:       "bg-amber-100 text-amber-800",
  RECORD_APPROVED:      "bg-emerald-100 text-emerald-800",
  RECORD_REJECTED:      "bg-red-100 text-red-800",
  RECORD_LOCKED:        "bg-slate-100 text-slate-700",
  RECORD_EDITED:        "bg-amber-100 text-amber-800",
  SOURCE_CREATED:       "bg-purple-100 text-purple-800",
  INGESTION_STARTED:    "bg-sky-100 text-sky-800",
  INGESTION_COMPLETED:  "bg-emerald-100 text-emerald-800",
  INGESTION_FAILED:     "bg-red-100 text-red-800",
};

const ACTION_LABELS: Record<AuditAction, string> = {
  RECORD_CREATED:      "Record Created",
  RECORD_UPDATED:      "Record Updated",
  RECORD_APPROVED:     "Record Approved",
  RECORD_REJECTED:     "Record Rejected",
  RECORD_LOCKED:       "Record Locked",
  RECORD_EDITED:       "Record Edited",
  SOURCE_CREATED:      "Source Created",
  INGESTION_STARTED:   "Ingestion Started",
  INGESTION_COMPLETED: "Ingestion Completed",
  INGESTION_FAILED:    "Ingestion Failed",
};

type FilterType = "all" | "record" | "ingestion" | "user";

export default function AuditLogs() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const filtered = AUDIT_LOGS.filter((log) => {
    const matchSearch =
      !search ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.actor.toLowerCase().includes(search.toLowerCase()) ||
      (log.record_id || "").includes(search) ||
      (log.source_id || "").includes(search);

    const matchFilter =
      filter === "all" ||
      (filter === "record" && log.record_id) ||
      (filter === "ingestion" && (log.action === "INGESTION_STARTED" || log.action === "INGESTION_COMPLETED" || log.action === "INGESTION_FAILED")) ||
      (filter === "user" && log.actor !== "System");

    return matchSearch && matchFilter;
  });

  return (
    <div>
      <TopBar
        title="Audit Logs"
        subtitle="Immutable record of all system and analyst actions"
      />

      <div className="p-6 animate-fade-in">
        {/* Integrity Notice */}
        <div className="bg-slate-800 rounded-xl p-4 mb-5 flex items-start gap-3">
          <Shield size={18} className="text-emerald-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-white text-sm font-semibold">Tamper-Evident Audit Log</p>
            <p className="text-slate-400 text-xs mt-1">
              All entries are write-once. No record can be deleted or modified. Each entry captures actor, IP address,
              before/after values, and timestamp. This log is the source of truth for any regulatory audit or third-party verification.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, record, action…"
              className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white w-64"
            />
          </div>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
            {(["all", "record", "ingestion", "user"] as FilterType[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all ${
                  filter === f ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {f === "all" ? "All Events" : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-400 ml-auto">{filtered.length} events</span>
        </div>

        {/* Log Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full data-table">
            <thead>
              <tr>
                <th className="text-left">Timestamp</th>
                <th className="text-left">Action</th>
                <th className="text-left">Actor</th>
                <th className="text-left">Target</th>
                <th className="text-left">Changes</th>
                <th className="text-left">IP Address</th>
                <th className="text-left"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td>
                    <p className="text-xs text-slate-700 whitespace-nowrap">{formatDateTime(log.timestamp)}</p>
                  </td>
                  <td>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold whitespace-nowrap ${ACTION_COLORS[log.action]}`}>
                      {ACTION_LABELS[log.action]}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 flex-shrink-0">
                        {log.actor === "System" ? "SY" : log.actor.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{log.actor}</p>
                        <p className="text-xs text-slate-400">{log.actor_role}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {log.record_id && (
                      <span className="mono-value text-slate-600 text-xs block">{log.record_id}</span>
                    )}
                    {log.source_id && (
                      <span className="mono-value text-slate-500 text-xs block">{log.source_id}</span>
                    )}
                  </td>
                  <td className="max-w-[220px]">
                    {log.notes ? (
                      <p className="text-xs text-slate-600 italic truncate">"{log.notes}"</p>
                    ) : log.before_value && log.after_value ? (
                      <div className="text-xs">
                        <span className="text-red-500 block truncate">- {JSON.stringify(log.before_value).substring(0, 50)}</span>
                        <span className="text-emerald-600 block truncate">+ {JSON.stringify(log.after_value).substring(0, 50)}</span>
                      </div>
                    ) : log.after_value ? (
                      <p className="text-xs text-slate-500 truncate mono-value">{JSON.stringify(log.after_value).substring(0, 60)}</p>
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>
                  <td>
                    <span className="mono-value text-slate-500">{log.ip_address}</span>
                  </td>
                  <td>
                    {log.record_id && (
                      <button
                        onClick={() => navigate(`/review/${log.record_id}`)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        aria-label="View related record"
                      >
                        <ExternalLink size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-slate-500">
              <Filter size={28} className="text-slate-300 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm">No audit events match your filter</p>
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-3">
          All audit events are cryptographically signed and stored in append-only PostgreSQL tables.
          Exports available on request for regulatory submissions.
        </p>
      </div>
    </div>
  );
}
