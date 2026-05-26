// ─── Tenant ───────────────────────────────────────────────────────────────────
export interface Tenant {
  id: string;
  company_name: string;
  industry: string;
  reporting_year: number;
}

// ─── Data Source ──────────────────────────────────────────────────────────────
export type SourceType = "SAP_FUEL" | "SAP_PROCUREMENT" | "UTILITY_ELECTRICITY" | "CORPORATE_TRAVEL";
export type IngestionMethod = "CSV_UPLOAD" | "API_PULL" | "SFTP" | "MANUAL";
export type SyncStatus = "IDLE" | "RUNNING" | "COMPLETED" | "FAILED";

export interface DataSource {
  id: string;
  tenant_id: string;
  source_type: SourceType;
  display_name: string;
  ingestion_method: IngestionMethod;
  last_sync: string | null;
  sync_status: SyncStatus;
  record_count: number;
  error_count: number;
  parser_version: string;
}

// ─── Raw Record ───────────────────────────────────────────────────────────────
export type ParseStatus = "PENDING" | "PARSED" | "PARSE_ERROR" | "SKIPPED";

export interface RawRecord {
  id: string;
  source_id: string;
  source_type: SourceType;
  original_payload: Record<string, unknown>;
  ingestion_timestamp: string;
  parse_status: ParseStatus;
  parser_version: string;
  ingestion_run_id: string;
  row_hash: string;
}

// ─── Validation ───────────────────────────────────────────────────────────────
export type ValidationStatus = "PASS" | "WARNING" | "ERROR";

export interface ValidationResult {
  rule_id: string;
  rule_name: string;
  status: ValidationStatus;
  message: string;
  field?: string;
  value?: string;
}

// ─── Anomaly ──────────────────────────────────────────────────────────────────
export interface AnomalyFlag {
  rule_id: string;
  description: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  detected_at: string;
}

// ─── Scope & Category ─────────────────────────────────────────────────────────
export type EmissionScope = "SCOPE_1" | "SCOPE_2" | "SCOPE_3";
export type ActivityType =
  | "STATIONARY_COMBUSTION"
  | "MOBILE_COMBUSTION"
  | "PURCHASED_ELECTRICITY"
  | "BUSINESS_TRAVEL_AIR"
  | "BUSINESS_TRAVEL_GROUND"
  | "BUSINESS_TRAVEL_HOTEL"
  | "PURCHASED_GOODS";

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPICIOUS" | "LOCKED";

// ─── Normalized Emission Record ───────────────────────────────────────────────
export interface NormalizedEmissionRecord {
  id: string;
  raw_record_id: string;
  source_id: string;
  source_type: SourceType;
  tenant_id: string;
  ingestion_run_id: string;

  // ESG Classification
  scope: EmissionScope;
  category: string;
  activity_type: ActivityType;

  // Activity Data
  amount: number;
  original_unit: string;
  normalized_unit: string;
  normalized_amount: number;
  emission_factor: number;
  emission_factor_source: string;
  emissions_kgco2e: number;

  // Source metadata
  reporting_period_start: string;
  reporting_period_end: string;
  source_reference: string;         // e.g. SAP document number, meter ID
  facility_code?: string;           // e.g. WERKS plant code
  cost_center?: string;             // e.g. SAP KOSTL

  // Derived / computed
  was_edited: boolean;
  edited_fields?: string[];
  edit_note?: string;

  // Review workflow
  review_status: ReviewStatus;
  reviewed_by?: string;
  reviewed_at?: string;
  locked_at?: string;

  // Validation
  validation_status: ValidationStatus;
  validation_results: ValidationResult[];

  // Anomaly
  anomaly_flags: AnomalyFlag[];
  is_suspicious: boolean;

  created_at: string;
  updated_at: string;
}

// ─── Review Task ──────────────────────────────────────────────────────────────
export interface ReviewTask {
  id: string;
  record_id: string;
  assigned_to?: string;
  created_at: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  reason: string;
}

// ─── Audit Log ────────────────────────────────────────────────────────────────
export type AuditAction =
  | "RECORD_CREATED"
  | "RECORD_UPDATED"
  | "RECORD_APPROVED"
  | "RECORD_REJECTED"
  | "RECORD_LOCKED"
  | "RECORD_EDITED"
  | "SOURCE_CREATED"
  | "INGESTION_STARTED"
  | "INGESTION_COMPLETED"
  | "INGESTION_FAILED";

export interface AuditLog {
  id: string;
  record_id?: string;
  source_id?: string;
  action: AuditAction;
  actor: string;
  actor_role: string;
  timestamp: string;
  before_value?: Record<string, unknown>;
  after_value?: Record<string, unknown>;
  ip_address: string;
  notes?: string;
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export interface DashboardStats {
  total_records: number;
  pending_review: number;
  approved_records: number;
  suspicious_flags: number;
  validation_errors: number;
  total_emissions_kgco2e: number;
  scope_1_kgco2e: number;
  scope_2_kgco2e: number;
  scope_3_kgco2e: number;
  ingestion_runs_this_month: number;
  coverage_percentage: number;
}

// ─── Ingestion Run ────────────────────────────────────────────────────────────
export type RunStatus = "RUNNING" | "COMPLETED" | "FAILED" | "PARTIAL";

export interface IngestionRun {
  id: string;
  source_id: string;
  source_type: SourceType;
  started_at: string;
  completed_at: string | null;
  status: RunStatus;
  records_total: number;
  records_parsed: number;
  records_failed: number;
  triggered_by: string;
  file_name?: string;
  file_size_bytes?: number;
}
