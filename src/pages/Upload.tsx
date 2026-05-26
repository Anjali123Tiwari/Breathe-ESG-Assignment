import { useState, useRef } from "react";
import { Upload as UploadIcon, FileText, CheckCircle, AlertTriangle, X, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type UploadStep = "select" | "uploading" | "validating" | "complete" | "error";
type SourceTypeOption = "SAP_FUEL" | "SAP_PROCUREMENT" | "UTILITY_ELECTRICITY" | "CORPORATE_TRAVEL";

const SOURCE_OPTIONS: { value: SourceTypeOption; label: string; icon: string; formats: string; sampleFields: string[] }[] = [
  {
    value: "SAP_FUEL",
    label: "SAP Fuel & Combustion (MB51)",
    icon: "🔥",
    formats: "CSV (.csv)",
    sampleFields: ["WERKS", "MATNR", "MENGE", "MEINS", "BUDAT", "KOSTL", "MBLNR"],
  },
  {
    value: "SAP_PROCUREMENT",
    label: "SAP Procurement (ME2M)",
    icon: "📦",
    formats: "CSV (.csv)",
    sampleFields: ["EBELN", "MATNR", "MENGE", "MEINS", "BEDAT", "LIFNR", "WERKS"],
  },
  {
    value: "UTILITY_ELECTRICITY",
    label: "Utility Electricity Portal Export",
    icon: "⚡",
    formats: "CSV (.csv)",
    sampleFields: ["Meter MPAN", "Billing Period Start", "Billing Period End", "Consumption (kWh)", "Tariff Code"],
  },
  {
    value: "CORPORATE_TRAVEL",
    label: "Corporate Travel Export (Concur/Navan)",
    icon: "✈️",
    formats: "CSV or JSON (.csv, .json)",
    sampleFields: ["expenseType", "travelOriginAirportCode", "travelDestinationAirportCode", "cabinClass", "tripType"],
  },
];

const PARSE_PROGRESS_STEPS = [
  { label: "Uploading file", detail: "Transmitting to ingestion API…" },
  { label: "Schema detection", detail: "Identifying headers and format…" },
  { label: "Row parsing", detail: "Parsing 847 rows…" },
  { label: "Unit normalization", detail: "Converting units to canonical form…" },
  { label: "Validation rules", detail: "Running 12 validation checks…" },
  { label: "Anomaly detection", detail: "Checking for statistical anomalies…" },
  { label: "Deduplication", detail: "Checking document uniqueness…" },
];

export default function Upload() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedSource, setSelectedSource] = useState<SourceTypeOption>("SAP_FUEL");
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<UploadStep>("select");
  const [progressStep, setProgressStep] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  const selectedOption = SOURCE_OPTIONS.find((s) => s.value === selectedSource)!;

  const handleFile = (f: File) => {
    setFile(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const simulateIngestion = () => {
    if (!file) return;
    setStep("uploading");
    setProgressStep(0);
    setProgressPct(0);

    let step = 0;
    const interval = setInterval(() => {
      step++;
      setProgressStep(step);
      setProgressPct(Math.round((step / PARSE_PROGRESS_STEPS.length) * 100));
      if (step >= PARSE_PROGRESS_STEPS.length) {
        clearInterval(interval);
        setTimeout(() => {
          setStep("complete");
          toast.success("File ingested successfully", {
            description: `835 records parsed, 12 failed. 7 records flagged for review.`,
          });
        }, 400);
      }
    }, 600);
  };

  const reset = () => {
    setFile(null);
    setStep("select");
    setProgressStep(0);
    setProgressPct(0);
  };

  return (
    <div>
      <TopBar title="Upload Data" subtitle="Ingest new ESG data from source systems" />

      <div className="p-6 max-w-3xl animate-fade-in">
        {step === "select" && (
          <div className="space-y-5">
            {/* Source Type Selector */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-3">1. Select Data Source Type</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SOURCE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={cn(
                      "flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all",
                      selectedSource === opt.value
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-300 bg-white",
                    )}
                  >
                    <input
                      type="radio"
                      name="sourceType"
                      value={opt.value}
                      checked={selectedSource === opt.value}
                      onChange={() => setSelectedSource(opt.value)}
                      className="sr-only"
                    />
                    <span className="text-xl mt-0.5 flex-shrink-0">{opt.icon}</span>
                    <div>
                      <p className={cn("text-sm font-semibold", selectedSource === opt.value ? "text-emerald-800" : "text-slate-800")}>
                        {opt.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.formats}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Expected Fields */}
            <div className="bg-slate-800 rounded-xl p-4">
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                {selectedOption.icon} Expected columns for {selectedOption.label}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedOption.sampleFields.map((f) => (
                  <span key={f} className="mono-value bg-slate-700 text-emerald-400 px-2 py-1 rounded border border-slate-600">
                    {f}
                  </span>
                ))}
              </div>
              <p className="text-slate-500 text-xs mt-3">
                ⚠ Parser will attempt to detect and map alternative header names. Check audit log for column mapping decisions.
              </p>
            </div>

            {/* File Drop Zone */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-3">2. Select File</h2>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all",
                  dragOver
                    ? "border-emerald-400 bg-emerald-50"
                    : file
                    ? "border-emerald-400 bg-emerald-50"
                    : "border-slate-300 hover:border-slate-400 hover:bg-slate-50",
                )}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.json,.xlsx"
                  className="sr-only"
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
                {file ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText size={24} className="text-emerald-500" />
                    <div className="text-left">
                      <p className="text-sm font-semibold text-slate-800">{file.name}</p>
                      <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB · {file.type || "text/csv"}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); setFile(null); }}
                      className="ml-2 p-1 hover:bg-slate-200 rounded-full text-slate-500"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <UploadIcon size={32} className="text-slate-400 mx-auto mb-3" strokeWidth={1.5} />
                    <p className="text-sm font-semibold text-slate-700">Drop file here or click to browse</p>
                    <p className="text-xs text-slate-500 mt-1">CSV, JSON or Excel — max 50 MB</p>
                  </>
                )}
              </div>
            </div>

            <button
              onClick={simulateIngestion}
              disabled={!file}
              className={cn("action-btn-primary w-full justify-center py-3 text-sm", !file && "opacity-50 cursor-not-allowed")}
            >
              <UploadIcon size={16} />
              Start Ingestion
            </button>
          </div>
        )}

        {/* Progress */}
        {(step === "uploading") && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-fade-in">
            <h2 className="text-sm font-semibold text-slate-800 mb-5">Ingesting {file?.name}…</h2>

            <div className="mb-5">
              <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                <span>Overall progress</span>
                <span className="font-semibold text-slate-700">{progressPct}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {PARSE_PROGRESS_STEPS.map((s, i) => (
                <div key={i} className={cn("flex items-center gap-3 py-2 px-3 rounded-lg text-sm", i < progressStep ? "text-emerald-700 bg-emerald-50" : i === progressStep ? "text-slate-800 bg-slate-50 font-medium" : "text-slate-400")}>
                  {i < progressStep ? (
                    <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
                  ) : i === progressStep ? (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin flex-shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-200 flex-shrink-0" />
                  )}
                  <div>
                    <span>{s.label}</span>
                    {i === progressStep && <span className="text-xs text-slate-500 ml-2">{s.detail}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Complete */}
        {step === "complete" && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-fade-in space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle size={20} className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">Ingestion Successful</h2>
                <p className="text-sm text-slate-500">{file?.name}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Total rows", value: "847", color: "text-slate-900" },
                { label: "Parsed", value: "835", color: "text-emerald-600" },
                { label: "Failed", value: "12", color: "text-red-600" },
              ].map((s) => (
                <div key={s.label} className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                <strong>7 records flagged for review</strong> — 2 suspicious anomalies, 3 validation errors, 2 warnings.
                These require analyst approval before inclusion in emissions totals.
              </p>
            </div>

            <div className="flex gap-3">
              <button onClick={() => navigate("/review")} className="action-btn-primary flex-1 justify-center">
                Review Flagged Records
              </button>
              <button onClick={reset} className="action-btn-secondary">
                Upload Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
