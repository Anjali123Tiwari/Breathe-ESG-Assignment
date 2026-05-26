import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Database, RefreshCw, Upload, ExternalLink, Clock, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import StatusBadge from "@/components/features/StatusBadge";
import { DATA_SOURCES, INGESTION_RUNS } from "@/lib/mockData";
import {
  formatNumber, formatDateTime, formatRelativeTime, formatBytes,
  SYNC_STATUS_CONFIG, SOURCE_TYPE_CONFIG, RUN_STATUS_CONFIG,
} from "@/lib/utils";
import { toast } from "sonner";

export default function Sources() {
  const navigate = useNavigate();
  const [syncing, setSyncing] = useState<string | null>(null);

  const handleSync = (sourceId: string, sourceName: string) => {
    setSyncing(sourceId);
    setTimeout(() => {
      setSyncing(null);
      toast.success(`Sync completed for ${sourceName}`, { description: "All records have been ingested and queued for validation." });
    }, 2500);
  };

  return (
    <div>
      <TopBar
        title="Data Sources"
        subtitle="Manage ingestion connections and parser configurations"
        actions={
          <button onClick={() => navigate("/upload")} className="action-btn-primary">
            <Upload size={14} />
            Upload File
          </button>
        }
      />

      <div className="p-6 space-y-6 animate-fade-in">
        {/* Source Cards */}
        <div>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-3">Configured Sources</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {DATA_SOURCES.map((src) => {
              const srcCfg = SOURCE_TYPE_CONFIG[src.source_type];
              const syncCfg = SYNC_STATUS_CONFIG[src.sync_status];
              const isRunning = syncing === src.id;
              const hasErrors = src.error_count > 0;

              return (
                <div key={src.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-lg flex-shrink-0">
                        {srcCfg.icon}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{src.display_name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {src.ingestion_method.replace("_", " ")} · Parser {src.parser_version}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      colorClass={syncCfg.colorClass}
                      dotColor={syncCfg.dotColor}
                      label={syncCfg.label}
                      pulse={isRunning}
                    />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                      <p className="text-base font-bold text-slate-900">{formatNumber(src.record_count)}</p>
                      <p className="text-xs text-slate-500">Records</p>
                    </div>
                    <div className={`rounded-lg p-2.5 text-center ${hasErrors ? "bg-red-50" : "bg-slate-50"}`}>
                      <p className={`text-base font-bold ${hasErrors ? "text-red-600" : "text-slate-900"}`}>{src.error_count}</p>
                      <p className="text-xs text-slate-500">Errors</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                      <p className="text-base font-bold text-emerald-600">
                        {src.record_count > 0 ? Math.round(((src.record_count - src.error_count) / src.record_count) * 100) : 0}%
                      </p>
                      <p className="text-xs text-slate-500">Parse rate</p>
                    </div>
                  </div>

                  {/* Last sync */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
                    <Clock size={12} />
                    {src.last_sync
                      ? `Last sync: ${formatRelativeTime(src.last_sync)} (${formatDateTime(src.last_sync)})`
                      : "Never synced"}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSync(src.id, src.display_name.split("—")[0].trim())}
                      disabled={isRunning}
                      className="action-btn-primary flex-1 justify-center"
                    >
                      <RefreshCw size={13} className={isRunning ? "animate-spin" : ""} />
                      {isRunning ? "Syncing…" : "Sync Now"}
                    </button>
                    <button
                      onClick={() => navigate("/upload")}
                      className="action-btn-secondary"
                    >
                      <Upload size={13} />
                      Upload
                    </button>
                    <button className="action-btn-secondary px-2.5">
                      <ExternalLink size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ingestion Run History */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Ingestion Run History</h2>
            <p className="text-xs text-slate-500 mt-0.5">All recent data ingestion attempts with parse statistics</p>
          </div>
          <table className="w-full data-table">
            <thead>
              <tr>
                <th className="text-left">Run ID</th>
                <th className="text-left">Source</th>
                <th className="text-left">Triggered by</th>
                <th className="text-left">Started</th>
                <th className="text-right">Parsed</th>
                <th className="text-right">Failed</th>
                <th className="text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {INGESTION_RUNS.map((run) => {
                const srcCfg = SOURCE_TYPE_CONFIG[run.source_type];
                const runCfg = RUN_STATUS_CONFIG[run.status];
                const duration = run.completed_at
                  ? `${((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 1000).toFixed(0)}s`
                  : "Running…";
                return (
                  <tr key={run.id}>
                    <td>
                      <span className="mono-value text-slate-600">{run.id}</span>
                      {run.file_name && (
                        <p className="text-xs text-slate-400 truncate max-w-[140px]">
                          {run.file_name}
                          {run.file_size_bytes && ` (${formatBytes(run.file_size_bytes)})`}
                        </p>
                      )}
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${srcCfg.colorClass}`}>
                        {srcCfg.icon} {srcCfg.label}
                      </span>
                    </td>
                    <td className="text-slate-700 text-xs">{run.triggered_by}</td>
                    <td>
                      <p className="text-xs text-slate-700">{formatRelativeTime(run.started_at)}</p>
                      <p className="text-xs text-slate-400">{duration}</p>
                    </td>
                    <td className="text-right">
                      <span className="font-semibold text-slate-900">{formatNumber(run.records_parsed)}</span>
                      <span className="text-slate-400 text-xs"> / {formatNumber(run.records_total)}</span>
                    </td>
                    <td className="text-right">
                      {run.records_failed > 0 ? (
                        <span className="font-semibold text-red-600">{run.records_failed}</span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge size="sm" colorClass={runCfg.colorClass} dotColor={runCfg.dotColor} label={runCfg.label} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Parser Technical Notes */}
        <div className="bg-slate-800 rounded-xl p-5 text-slate-300">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Database size={14} className="text-emerald-400" />
            Parser Technical Notes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs space-y-1">
            <div>
              <p className="text-emerald-400 font-semibold mb-1">SAP MB51 CSV Parser v2.3</p>
              <p>• German decimal format: comma=decimal separator</p>
              <p>• Date format: DD.MM.YYYY → ISO 8601</p>
              <p>• MENGE field: strip thousands separator (period)</p>
              <p>• Unit mapping: KG→kWh via DEFRA calorific table</p>
              <p>• Dedup: MBLNR (document number) uniqueness check</p>
            </div>
            <div>
              <p className="text-sky-400 font-semibold mb-1">Utility Electricity Parser v1.8</p>
              <p>• Accepts: kWh, MWh, GJ — normalized to kWh</p>
              <p>• Billing period overlap detection enabled</p>
              <p>• Duplicate MPAN+period check across runs</p>
              <p>• MoM spike threshold: 300% (configurable)</p>
              <p>• Renewable % passed through for market-based Scope 2</p>
            </div>
            <div>
              <p className="text-purple-400 font-semibold mb-1">Concur Travel Parser v3.1</p>
              <p>• Airport codes → ICAO distance lookup table</p>
              <p>• Routing uplift: domestic 8%, long-haul 17%</p>
              <p>• RFI multiplier: 1.9 (DEFRA recommended)</p>
              <p>• Category map: Concur codes → GHG Protocol categories</p>
              <p>• Currency normalization: GBP reference (reporting currency)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
