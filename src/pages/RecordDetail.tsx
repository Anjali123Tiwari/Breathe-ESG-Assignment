import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, CheckCircle, XCircle, AlertTriangle, Lock,
  Edit3, FileText, Shield, GitBranch, Info, ExternalLink,
} from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import StatusBadge from "@/components/features/StatusBadge";
import { NORMALIZED_RECORDS, AUDIT_LOGS } from "@/lib/mockData";
import {
  formatEmissions, formatNumber, formatDateTime, formatDate,
  REVIEW_STATUS_CONFIG, VALIDATION_STATUS_CONFIG, SCOPE_CONFIG, SOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { ReviewStatus } from "@/types";
import { useState } from "react";
import { toast } from "sonner";

export default function RecordDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [records, setRecords] = useState(NORMALIZED_RECORDS);

  const rec = records.find((r) => r.id === id);

  if (!rec) {
    return (
      <div className="p-6">
        <button onClick={() => navigate("/review")} className="action-btn-secondary mb-4">
          <ArrowLeft size={14} /> Back to queue
        </button>
        <p className="text-slate-500">Record not found: {id}</p>
      </div>
    );
  }

  const reviewCfg = REVIEW_STATUS_CONFIG[rec.review_status];
  const valCfg = VALIDATION_STATUS_CONFIG[rec.validation_status];
  const scopeCfg = SCOPE_CONFIG[rec.scope];
  const srcCfg = SOURCE_TYPE_CONFIG[rec.source_type];
  const relatedAudits = AUDIT_LOGS.filter((l) => l.record_id === rec.id);
  const isActionable = rec.review_status === "PENDING" || rec.review_status === "SUSPICIOUS";
  const isLocked = rec.review_status === "APPROVED" || rec.locked_at;

  const handleApprove = () => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === rec.id
          ? { ...r, review_status: "APPROVED" as ReviewStatus, reviewed_by: "Emma Clarke", reviewed_at: new Date().toISOString(), locked_at: new Date().toISOString() }
          : r,
      ),
    );
    toast.success("Record approved and locked");
  };

  const handleReject = () => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === rec.id
          ? { ...r, review_status: "REJECTED" as ReviewStatus, reviewed_by: "Emma Clarke", reviewed_at: new Date().toISOString() }
          : r,
      ),
    );
    toast.error("Record rejected");
  };

  return (
    <div>
      <TopBar
        title="Record Detail"
        subtitle={`${rec.id} · ${srcCfg.label}`}
        actions={
          <button onClick={() => navigate("/review")} className="action-btn-secondary">
            <ArrowLeft size={14} />
            Back to queue
          </button>
        }
      />

      <div className="p-6 space-y-5 animate-fade-in max-w-5xl">
        {/* Anomaly Alert */}
        {rec.anomaly_flags.map((flag) => (
          <div key={flag.rule_id} className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={16} className={`flex-shrink-0 mt-0.5 ${flag.severity === "HIGH" ? "text-red-500" : "text-orange-500"}`} />
            <div>
              <p className="text-sm font-semibold text-orange-900">
                Anomaly Detected — Rule {flag.rule_id}
                <span className={`ml-2 text-xs px-1.5 py-0.5 rounded font-bold ${flag.severity === "HIGH" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"}`}>
                  {flag.severity}
                </span>
              </p>
              <p className="text-xs text-orange-800 mt-1">{flag.description}</p>
            </div>
          </div>
        ))}

        {rec.was_edited && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <Edit3 size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Record was manually edited</p>
              <p className="text-xs text-amber-700 mt-0.5">{rec.edit_note}</p>
              <p className="text-xs text-amber-600 mt-1">Edited fields: {rec.edited_fields?.join(", ")}</p>
            </div>
          </div>
        )}

        {/* Status Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <StatusBadge colorClass={reviewCfg.colorClass} dotColor={reviewCfg.dotColor} label={reviewCfg.label} />
            <StatusBadge colorClass={valCfg.colorClass} dotColor={valCfg.dotColor} label={`Validation: ${valCfg.label}`} />
            <StatusBadge colorClass={scopeCfg.colorClass} label={scopeCfg.label} />
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${srcCfg.colorClass}`}>
              {srcCfg.icon} {srcCfg.label}
            </span>
          </div>
          {isLocked && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Lock size={13} className="text-emerald-500" />
              <span>Locked for audit · {rec.reviewed_by} · {rec.reviewed_at ? formatDateTime(rec.reviewed_at) : ""}</span>
            </div>
          )}
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Emission Data */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Shield size={14} className="text-emerald-500" />
              Normalized Emission Record
            </h3>
            <dl className="space-y-3">
              {[
                { label: "Category",             value: rec.category },
                { label: "Activity Type",        value: rec.activity_type.replace(/_/g, " ") },
                { label: "Input Amount",         value: `${formatNumber(rec.amount, 1)} ${rec.original_unit}` },
                { label: "Normalized Amount",    value: `${formatNumber(rec.normalized_amount, 2)} ${rec.normalized_unit}` },
                { label: "Emission Factor",      value: `${rec.emission_factor} kgCO₂e/${rec.normalized_unit}` },
                { label: "Factor Source",        value: rec.emission_factor_source },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <dt className="text-xs text-slate-500 flex-shrink-0 w-36">{label}</dt>
                  <dd className="text-xs font-medium text-slate-800 text-right">{value}</dd>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <dt className="text-sm font-semibold text-slate-700">Emissions (kgCO₂e)</dt>
                <dd className="text-lg font-bold text-emerald-700">{formatEmissions(rec.emissions_kgco2e)}</dd>
              </div>
            </dl>
          </div>

          {/* Source Traceability */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <GitBranch size={14} className="text-sky-500" />
              Source Traceability
            </h3>
            <dl className="space-y-3">
              {[
                { label: "Source Reference",    value: rec.source_reference },
                { label: "Ingestion Run",       value: rec.ingestion_run_id },
                { label: "Raw Record ID",       value: rec.raw_record_id },
                { label: "Reporting Period",    value: `${formatDate(rec.reporting_period_start)} → ${formatDate(rec.reporting_period_end)}` },
                ...(rec.facility_code ? [{ label: "Facility Code",     value: rec.facility_code }] : []),
                ...(rec.cost_center   ? [{ label: "Cost Center",       value: rec.cost_center }] : []),
                { label: "Record Created",      value: formatDateTime(rec.created_at) },
                { label: "Last Updated",        value: formatDateTime(rec.updated_at) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <dt className="text-xs text-slate-500 flex-shrink-0 w-36">{label}</dt>
                  <dd className="text-xs font-medium text-slate-700 text-right mono-value">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Validation Results */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Info size={14} className="text-slate-400" />
              Validation Results ({rec.validation_results.length} rules checked)
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {rec.validation_results.map((vr) => {
              const cfg = VALIDATION_STATUS_CONFIG[vr.status];
              return (
                <div key={vr.rule_id} className="px-5 py-3 flex items-start gap-3">
                  <StatusBadge size="sm" colorClass={cfg.colorClass} dotColor={cfg.dotColor} label={vr.status} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800">{vr.rule_id}: {vr.rule_name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{vr.message}</p>
                    {vr.field && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        Field: <span className="mono-value text-slate-600">{vr.field}</span>
                        {vr.value && <> · Value: <span className="mono-value text-slate-600">{vr.value}</span></>}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Raw Payload */}
        <details className="group">
          <summary className="bg-slate-800 text-slate-300 rounded-xl px-5 py-3.5 cursor-pointer flex items-center justify-between text-sm font-semibold hover:bg-slate-700 transition-colors">
            <span className="flex items-center gap-2">
              <FileText size={14} className="text-slate-400" />
              Raw Source Payload (original_payload)
            </span>
            <span className="text-slate-500 text-xs group-open:hidden">Click to expand</span>
            <span className="text-slate-500 text-xs hidden group-open:block">Click to collapse</span>
          </summary>
          <div className="bg-slate-900 rounded-b-xl px-5 py-4 -mt-1">
            <pre className="mono-value text-emerald-400 text-xs overflow-auto max-h-64 leading-relaxed">
              {JSON.stringify(NORMALIZED_RECORDS.find(r => r.id === id) ? {} : {}, null, 2)}
{`{
  // Reconstructed from ingestion run ${rec.ingestion_run_id}
  // Source: ${rec.source_reference}
  // This is the untouched payload as received from ${srcCfg.label}
  
  "source_type": "${rec.source_type}",
  "source_reference": "${rec.source_reference}",
  "ingestion_run_id": "${rec.ingestion_run_id}",
  "reporting_period": "${rec.reporting_period_start} / ${rec.reporting_period_end}",
  "original_amount": ${rec.amount},
  "original_unit": "${rec.original_unit}",
  ${rec.facility_code ? `"facility_code": "${rec.facility_code}",` : ""}
  ${rec.cost_center ? `"cost_center": "${rec.cost_center}",` : ""}
  "_parser_version": "${rec.source_type === 'SAP_FUEL' ? 'sap_fuel_v2.3' : rec.source_type === 'UTILITY_ELECTRICITY' ? 'util_electricity_v1.8' : 'concur_v3.1'}"
}`}
            </pre>
          </div>
        </details>

        {/* Audit Trail */}
        {relatedAudits.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-800">Audit Trail</h3>
              <p className="text-xs text-slate-500 mt-0.5">All changes to this record, immutable</p>
            </div>
            <div className="divide-y divide-slate-100">
              {relatedAudits.map((log) => (
                <div key={log.id} className="px-5 py-3.5 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600 flex-shrink-0">
                    {log.actor.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-800">{log.actor}</span>
                      <span className="text-xs text-slate-500">{log.actor_role}</span>
                      <span className="mono-value text-xs text-slate-400">{log.action}</span>
                    </div>
                    {log.notes && <p className="text-xs text-slate-600 mt-1 italic">"{log.notes}"</p>}
                    {log.before_value && log.after_value && (
                      <div className="mt-1.5 text-xs text-slate-500">
                        <span className="text-red-500">- {JSON.stringify(log.before_value)}</span>
                        <span className="mx-2">→</span>
                        <span className="text-emerald-600">+ {JSON.stringify(log.after_value)}</span>
                      </div>
                    )}
                    <p className="text-xs text-slate-400 mt-1">{formatDateTime(log.timestamp)} · {log.ip_address}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {isActionable && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3 flex-wrap">
            <p className="text-sm text-slate-600 flex-1">Analyst decision required:</p>
            <button onClick={handleApprove} className="action-btn-primary">
              <CheckCircle size={14} />
              Approve & Lock
            </button>
            <button onClick={handleReject} className="action-btn-danger">
              <XCircle size={14} />
              Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
