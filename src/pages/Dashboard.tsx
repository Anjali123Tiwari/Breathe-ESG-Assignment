import { useState } from "react";
import {
  Activity, AlertTriangle, CheckCircle2, Clock, Database,
  FileWarning, TrendingUp, Zap, Flame, Plane, Lock, RefreshCw,
} from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import MetricCard from "@/components/features/MetricCard";
import StatusBadge from "@/components/features/StatusBadge";
import { DASHBOARD_STATS, NORMALIZED_RECORDS, INGESTION_RUNS, DATA_SOURCES } from "@/lib/mockData";
import {
  formatEmissions, formatNumber, formatDateTime, formatRelativeTime,
  REVIEW_STATUS_CONFIG, SOURCE_TYPE_CONFIG, SYNC_STATUS_CONFIG,
} from "@/lib/utils";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const navigate = useNavigate();
  const [refreshing, setRefreshing] = useState(false);
  const stats = DASHBOARD_STATS;

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const recentRecords = NORMALIZED_RECORDS.slice(0, 5);
  const scopeData = [
    { scope: "Scope 1", value: stats.scope_1_kgco2e, color: "bg-orange-500", pct: Math.round((stats.scope_1_kgco2e / stats.total_emissions_kgco2e) * 100) },
    { scope: "Scope 2", value: stats.scope_2_kgco2e, color: "bg-sky-500",    pct: Math.round((stats.scope_2_kgco2e / stats.total_emissions_kgco2e) * 100) },
    { scope: "Scope 3", value: stats.scope_3_kgco2e, color: "bg-purple-500", pct: Math.round((stats.scope_3_kgco2e / stats.total_emissions_kgco2e) * 100) },
  ];

  return (
    <div>
      <TopBar
        title="ESG Ingestion Dashboard"
        subtitle="Acme Manufacturing PLC · FY 2024 · October reporting period"
        actions={
          <button onClick={handleRefresh} className="action-btn-secondary" aria-label="Refresh data">
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        }
      />

      <div className="p-6 space-y-6 animate-fade-in">
        {/* Alert Banner */}
        {stats.suspicious_flags > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                {stats.suspicious_flags} suspicious records require analyst attention
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Anomaly detection flagged records with MoM spikes, duplicate documents, and category mismatches.
              </p>
            </div>
            <button
              onClick={() => navigate("/review?tab=suspicious")}
              className="ml-auto text-xs font-semibold text-amber-800 hover:text-amber-900 border border-amber-300 px-3 py-1.5 rounded-lg hover:bg-amber-100 transition-colors whitespace-nowrap"
            >
              Review now →
            </button>
          </div>
        )}

        {/* Key Metrics */}
        <div>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-3">Ingestion Overview</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Total Records"
              value={formatNumber(stats.total_records)}
              subtext={`${stats.ingestion_runs_this_month} ingestion runs this month`}
              icon={Database}
              iconColorClass="text-slate-500"
              accent="default"
            />
            <MetricCard
              label="Pending Review"
              value={formatNumber(stats.pending_review)}
              subtext="Awaiting analyst decision"
              icon={Clock}
              iconColorClass="text-amber-500"
              accent="amber"
              trend={{ direction: "up", label: "12 new since yesterday", positive: false }}
            />
            <MetricCard
              label="Approved & Locked"
              value={formatNumber(stats.approved_records)}
              subtext={`${Math.round((stats.approved_records / stats.total_records) * 100)}% approval rate`}
              icon={Lock}
              iconColorClass="text-emerald-500"
              accent="emerald"
            />
            <MetricCard
              label="Validation Errors"
              value={formatNumber(stats.validation_errors)}
              subtext={`${stats.suspicious_flags} flagged as suspicious`}
              icon={FileWarning}
              iconColorClass="text-red-500"
              accent="red"
            />
          </div>
        </div>

        {/* Emissions + Scope Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Total Emissions Card */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Emissions (Ingested)</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{formatEmissions(stats.total_emissions_kgco2e)}</p>
                <p className="text-xs text-slate-500 mt-1">October 2024 · {stats.coverage_percentage}% data coverage</p>
              </div>
              <div className="text-emerald-500 bg-emerald-50 p-2.5 rounded-lg">
                <TrendingUp size={20} strokeWidth={1.75} />
              </div>
            </div>

            {/* Coverage bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Data coverage</span>
                <span className="font-medium">{stats.coverage_percentage}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${stats.coverage_percentage}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">SAP Procurement not yet ingested — 22% gap in Scope 3 upstream</p>
            </div>

            {/* Scope bars */}
            <div className="space-y-3">
              {scopeData.map((s) => (
                <div key={s.scope}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{s.scope}</span>
                    <span className="text-slate-500">{formatEmissions(s.value)} · {s.pct}%</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${s.color} rounded-full transition-all duration-700`}
                      style={{ width: `${s.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Source Status */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Source Status</p>
            <div className="space-y-3">
              {DATA_SOURCES.map((src) => {
                const cfg = SOURCE_TYPE_CONFIG[src.source_type];
                const syncCfg = SYNC_STATUS_CONFIG[src.sync_status];
                return (
                  <div key={src.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => navigate("/sources")}>
                    <span className="text-base">{cfg.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{src.display_name.split("—")[0].trim()}</p>
                      <p className="text-xs text-slate-500">{formatNumber(src.record_count)} records</p>
                    </div>
                    <StatusBadge size="sm" colorClass={syncCfg.colorClass} dotColor={syncCfg.dotColor} label={syncCfg.label} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Records + Recent Runs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Records */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <p className="text-sm font-semibold text-slate-800">Recent Normalized Records</p>
              <button onClick={() => navigate("/review")} className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold">
                View all →
              </button>
            </div>
            <table className="w-full data-table">
              <thead>
                <tr>
                  <th className="text-left">Source</th>
                  <th className="text-left">Category</th>
                  <th className="text-right">Emissions</th>
                  <th className="text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentRecords.map((rec) => {
                  const reviewCfg = REVIEW_STATUS_CONFIG[rec.review_status];
                  const srcCfg = SOURCE_TYPE_CONFIG[rec.source_type];
                  return (
                    <tr
                      key={rec.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/review/${rec.id}`)}
                    >
                      <td>
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${srcCfg.colorClass}`}>
                          {srcCfg.icon} {srcCfg.label}
                        </span>
                      </td>
                      <td className="text-slate-700 max-w-[180px]">
                        <p className="truncate text-xs">{rec.category}</p>
                        <p className="text-slate-400 text-xs mono-value">{rec.source_reference.split("/")[0]}</p>
                      </td>
                      <td className="text-right">
                        <span className="font-semibold text-slate-900 text-sm">{formatEmissions(rec.emissions_kgco2e)}</span>
                      </td>
                      <td>
                        <StatusBadge size="sm" colorClass={reviewCfg.colorClass} dotColor={reviewCfg.dotColor} label={reviewCfg.label} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Recent Runs */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <p className="text-sm font-semibold text-slate-800">Recent Ingestion Runs</p>
              <button onClick={() => navigate("/sources")} className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold">View all →</button>
            </div>
            <div className="divide-y divide-slate-100">
              {INGESTION_RUNS.map((run) => {
                const srcCfg = SOURCE_TYPE_CONFIG[run.source_type];
                const successRate = Math.round((run.records_parsed / run.records_total) * 100);
                return (
                  <div key={run.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{srcCfg.icon} {srcCfg.label}</p>
                        <p className="text-xs text-slate-500">{formatRelativeTime(run.started_at)}</p>
                      </div>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">{successRate}%</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span>{formatNumber(run.records_parsed)} parsed</span>
                      {run.records_failed > 0 && <span className="text-red-500">{run.records_failed} failed</span>}
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${successRate}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
