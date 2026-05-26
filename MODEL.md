# DATA MODEL

## Overview

The Breathe ESG ingestion platform uses a **layered data model** that separates:

1. **Raw ingestion** — untouched source payload
2. **Normalized emission records** — canonical ESG data
3. **Review state** — analyst workflow layer
4. **Audit trail** — immutable change log

This separation is deliberate. It allows re-processing of raw records when emission factors change, without losing the original source data. It also enables traceability from a CO₂e value all the way back to the source system document.

---

## Multi-Tenancy

The platform uses **schema-per-tenant isolation** in production (PostgreSQL schemas).

Every model carries a `tenant_id` foreign key. Django middleware injects the tenant from the authenticated JWT. No cross-tenant queries are possible at the ORM level — a custom manager filters all querysets automatically.

Tenant isolation checklist:
- All views use `get_queryset()` scoped to `request.tenant`
- RLS (Row Level Security) enabled on all tables as defense-in-depth
- Separate API keys per tenant, rotated quarterly
- Audit logs include `tenant_id` on every row

---

## Core Models

### Tenant
```
id                  UUID PK
company_name        str
industry            str
reporting_year      int
created_at          timestamp
```

### DataSource
One per ingestion integration per tenant.

```
id                  UUID PK
tenant_id           FK → Tenant
source_type         enum [SAP_FUEL, SAP_PROCUREMENT, UTILITY_ELECTRICITY, CORPORATE_TRAVEL]
display_name        str
ingestion_method    enum [CSV_UPLOAD, API_PULL, SFTP, MANUAL]
parser_version      str          # e.g. 'sap_fuel_v2.3'
last_sync           timestamp?
sync_status         enum [IDLE, RUNNING, COMPLETED, FAILED]
config_json         jsonb        # Encrypted credentials / endpoint config
```

### IngestionRun
One row per file upload or API pull. Provides replay capability.

```
id                  UUID PK
source_id           FK → DataSource
started_at          timestamp
completed_at        timestamp?
status              enum [RUNNING, COMPLETED, FAILED, PARTIAL]
records_total       int
records_parsed      int
records_failed      int
triggered_by        str          # 'system' | username
file_name           str?
file_size_bytes     int?
checksum_sha256     str?         # File integrity check
```

### RawRecord
Immutable. Stores the **exact** payload as received. Never modified post-insert.

```
id                  UUID PK
source_id           FK → DataSource
ingestion_run_id    FK → IngestionRun
original_payload    jsonb        # Untouched source data
ingestion_timestamp timestamp
parse_status        enum [PENDING, PARSED, PARSE_ERROR, SKIPPED]
parser_version      str
row_hash            str          # SHA-256 of original_payload for dedup
row_number          int          # Position in source file
```

### NormalizedEmissionRecord
The canonical emission record. This is what analysts review.

```
id                      UUID PK
raw_record_id           FK → RawRecord (nullable for manually entered records)
source_id               FK → DataSource
ingestion_run_id        FK → IngestionRun
tenant_id               FK → Tenant

# ESG Classification
scope                   enum [SCOPE_1, SCOPE_2, SCOPE_3]
category                str          # Human-readable GHG Protocol category
activity_type           enum [STATIONARY_COMBUSTION, MOBILE_COMBUSTION, ...]

# Activity Quantities
amount                  decimal(15,4)
original_unit           str
normalized_unit         str
normalized_amount       decimal(15,4)
emission_factor         decimal(12,6)
emission_factor_source  str          # e.g. 'DEFRA 2024 — Diesel'
emissions_kgco2e        decimal(15,4)

# Source Metadata
reporting_period_start  date
reporting_period_end    date
source_reference        str          # SAP doc number, meter ID, Concur report ID
facility_code           str?
cost_center             str?

# Edit Tracking
was_edited              bool default false
edited_fields           text[]
edit_note               str?

# Review Workflow
review_status           enum [PENDING, APPROVED, REJECTED, SUSPICIOUS, LOCKED]
reviewed_by             str?
reviewed_at             timestamp?
locked_at               timestamp?   # Once set, record becomes immutable

# Validation
validation_status       enum [PASS, WARNING, ERROR]
validation_results      jsonb        # Array of ValidationResult objects

# Anomaly
anomaly_flags           jsonb        # Array of AnomalyFlag objects
is_suspicious           bool default false
```

### AuditLog
Append-only. Never updated, never deleted.

```
id                  UUID PK
tenant_id           FK → Tenant
record_id           FK → NormalizedEmissionRecord (nullable)
source_id           FK → DataSource (nullable)
action              enum [RECORD_CREATED, RECORD_UPDATED, RECORD_APPROVED, ...]
actor               str          # Username or 'System'
actor_role          str
timestamp           timestamp    # Server-generated, NOT client-provided
before_value        jsonb?
after_value         jsonb?
ip_address          inet
session_id          str?
notes               str?
```

---

## Normalization Strategy

All activity data passes through a unit normalization layer before storage.

| Source       | Input Unit      | Normalized Unit | Method |
|-------------|----------------|----------------|--------|
| SAP Diesel  | L               | L              | 1:1    |
| SAP Gas     | KG              | kWh            | × DEFRA calorific value (11.03 kWh/kg) |
| SAP Gas     | M3              | kWh            | × volumetric calorific value |
| Electricity | MWh             | kWh            | × 1000 |
| Electricity | GJ              | kWh            | ÷ 0.0036 |
| Travel Air  | trip (airports) | km             | Great circle distance + routing uplift |
| Travel Rail | trip            | km             | Rail distance lookup or proxy |
| Travel Hotel| nights          | nights         | 1:1 (factor per region) |

Emission factors are versioned. Changing DEFRA version requires a **re-normalization run** on all records in the affected period. The raw record is preserved; a new normalized record is created with `emission_factor_source` updated.

---

## Audit Strategy

Every mutation to NormalizedEmissionRecord triggers an AuditLog write via Django signals.

Approved records (`review_status=APPROVED`, `locked_at IS NOT NULL`) are checked in the API layer — any attempt to modify returns HTTP 423 Locked.

Unlocking requires:
1. Analyst submits unlock request
2. Senior reviewer approves
3. Both actions logged before unlock
4. Re-lock required after amendment

This supports financial audit requirements (e.g., ISAE 3410, GHG Protocol verification).
