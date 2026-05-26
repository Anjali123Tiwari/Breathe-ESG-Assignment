# TRADEOFFS — INTENTIONALLY NOT BUILT

## 1. Real-Time API Integrations (SAP OData, Concur Live API, Green Button)

**Not built because**: Real-time integrations require OAuth credentials, network access to client systems, and infrastructure for webhook receivers or polling workers. None of this can be meaningfully prototyped in a 4-day sprint without access to real client systems.

**What we built instead**: File upload with realistic parser that handles the exact quirks of real SAP/Concur exports (German decimal format, German date format, airport code resolution, duplicate detection). The ingestion pipeline logic is structurally identical whether triggered by file upload or an API pull — only the data acquisition step differs.

**Production path**: Replace `FileUploadIngestionTrigger` with `APIPullIngestionTrigger`. The normalization, validation, and review pipeline is unchanged. Estimated 2-3 sprint effort per integration.

**Why this matters**: The hard problems in ESG ingestion are normalization and validation, not data acquisition. The pipeline we've built is the defensible part.

---

## 2. Emission Factor Management UI

**Not built because**: Maintaining a versioned emission factor library (DEFRA, EPA, GHG Protocol, custom) with UI for updates, version history, and re-normalization triggers is a significant sub-product.

**What we built instead**: Emission factors are hardcoded in the parser service as a versioned Python dictionary. The `emission_factor_source` string on each record provides traceability. A re-normalization endpoint allows bulk re-processing with new factors.

**Production path**: Replace the factor dictionary with an `EmissionFactor` model (`source`, `version`, `activity_type`, `value`, `unit`, `valid_from`, `valid_to`). Build admin UI for uploads. Add a `re_normalize` management command that processes all records for a given factor + reporting period.

**Why this matters**: Factor management is a genuine product decision. Does Breathe own the factor library, or does the client? Different answer per enterprise customer. Premature to build without that clarity.

---

## 3. Report Generation & Export

**Not built because**: Generating TCFD disclosures, CDP questionnaire exports, or GRI standard tables requires detailed knowledge of which reporting framework the client is filing under, their baseline year, boundary methodology, and organizational structure. This is consulting work, not infrastructure work.

**What we built instead**: The data model is designed so that all data required for report generation is available and correctly structured. `NormalizedEmissionRecord` has scope, category, period, facility, cost center — all the dimensions needed for any standard report.

**Production path**: Build a `ReportingPeriod` model that aggregates approved records by scope/category. Connect to a template engine (WeasyPrint for PDF, openpyxl for Excel). Parameterize by reporting framework (TCFD, CDP, GRI, SECR).

**Why this matters**: This is the highest-value output of the platform, but it requires client co-design. Building a generic report builder without knowing what the client needs to file is building the wrong thing. Validate the data pipeline first; build reporting layer second.
