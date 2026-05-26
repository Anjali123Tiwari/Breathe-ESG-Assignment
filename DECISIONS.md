# ARCHITECTURAL DECISIONS

## D-001: SAP Source Format — CSV Export (MB51)

**Decision**: Use SAP CSV export from transaction MB51 (Material Document List).

**Rationale**:
- SAP IDoc and BAPI require middleware (SAP PI/PO or direct RFC connection), which is not realistic for a new vendor integration with an enterprise client in a 4-day sprint.
- SAP OData (via Fiori/S4HANA) requires the customer to expose APIs that most SAP ECC6 shops don't have configured.
- CSV export is the **universal lowest-common-denominator** that every SAP installation supports, regardless of version (ECC, S4HANA).
- Real-world observation: 80%+ of initial ESG data collection from SAP starts with CSV extracts. API integration comes in phase 2.

**Known issues with SAP CSV**:
- German locale formatting: `4.250,00` means 4250.00 (period = thousands, comma = decimal)
- Date format: `31.10.2024` not ISO 8601
- MENGE (quantity) field truncates precision beyond 3 decimal places in some exports
- No consistent encoding — ANSI, UTF-8, or CP1252 depending on SAP installation

**PM Questions**:
- Does the client run ECC 6.0 or S4HANA? S4HANA may support Fiori OData — enables real-time pull.
- Who has authorization to run MB51? Some clients require IT ticket for each export.
- Is KOSTL (cost center) reliably populated, or will we need a Plant → Business Unit mapping table?

---

## D-002: Electricity Source — Portal CSV Export

**Decision**: Accept CSV from utility portal (e.g., E.ON, Centrica BusinessEnergy).

**Rationale**:
- PDF parsing is brittle (layout changes break extractors), requires OCR, and is hard to validate.
- Most UK/EU utility portals offer CSV download of billing history. This is well-understood.
- Real-time API connections require EDC (Energy Data Connector) or Green Button integration — overkill for V1.

**Design choices**:
- Support both kWh and MWh columns (portals are inconsistent). Prefer MWh as authoritative when both present.
- Store MPAN (Meter Point Administration Number) as the canonical meter identifier — not address string.
- Detect billing period overlaps across runs (e.g., if October was uploaded twice with different invoice numbers).

**PM Questions**:
- Does the client use half-hourly metering (HH)? This changes billing format significantly.
- Multiple sites? Need MPAN → facility/building mapping table.
- Is the client claiming market-based Scope 2 (renewable certificates)? Need tariff and renewable % data.

---

## D-003: Travel Source — Concur API / CSV Export

**Decision**: Support both Concur Expense API v4 JSON and CSV export. Same parser handles both.

**Rationale**:
- Many Concur enterprise customers have API access via OAuth 2.0. This is more reliable than CSVs.
- But Concur CSV exports are widely used in finance teams that don't interact with the API.
- The data shape is similar enough that one normalizer handles both.

**Known issues**:
- Concur provides airport codes (IATA), NOT distances. Distance must be inferred.
- Cabin class can be wrong (Concur auto-fills from booking tool; real class may differ).
- No passenger count field — assume 1 unless explicitly provided.
- Non-travel expenses (meals, etc.) may appear in travel reports — need expenseTypeMappingCode filter.

**PM Questions**:
- Does the client use Navan (TripActions) instead of Concur? Different API structure.
- Scope 3 Category 6 (Business Travel) vs Category 7 (Employee Commuting) — which does client want?
- International travel: apply DEFRA UK factors or local country factors?

---

## D-004: Review Workflow — Explicit Approval, Not Auto-Approval

**Decision**: All normalized records require explicit analyst approval before inclusion in emissions totals.

**Rationale**:
- ESG data is used for regulatory disclosures, investor reporting, and potentially financial audits.
- Auto-approval of "clean" records risks including wrong emission factors, duplicate records, or misclassified scopes.
- The human-in-the-loop model is slower but defensible under ISAE 3410 / GHG Protocol.

**Tradeoff**:
- High volume clients (thousands of records/month) will find the per-record approval flow painful.
- Mitigation: Implement bulk-approve for records with PASS validation + no anomaly flags.

---

## D-005: Rule-Based Anomaly Detection, Not ML

**Decision**: Use statistical rule-based detection rather than ML models.

**Rationale**:
- ML models require training data. A new client has no baseline to train on for months.
- Rule-based detection is explainable — analysts can understand and dispute a flag.
- Rules like "MoM increase > 300%" are auditable and can be referenced in methodology documents.
- False positive rate is higher with rules, but false negatives (missed anomalies) are more dangerous.

**Current rules**:
1. Electricity MoM spike > 300%
2. Fuel quantity > 3× rolling 6-month average
3. SAP duplicate document number (MBLNR)
4. Flight distance physically impossible (>20,000 km one-way)
5. Emission factor outside expected range for activity type

---

## D-006: Locked Records Are Immutable

**Decision**: Once approved and locked, records cannot be modified through the API.

**Rationale**:
- Approved records may be included in published reports. Retroactive modification without trace is a compliance risk.
- Unlock flow requires two-step authorization (request + approval) and creates audit entries before and after.
- Django returns HTTP 423 Locked for any PUT/PATCH on locked records.

---

## D-007: Emission Factor Versioning

**Decision**: Store emission_factor_source (string) on every normalized record, not a FK to an emission factor table.

**Rationale**:
- Simple and readable for analysts.
- Avoids join complexity in the API layer.
- Downside: If DEFRA 2024 factors are updated mid-year, we can't bulk-update by changing one row.
- Mitigation: IngestionRun tracks parser_version. A re-normalization API endpoint can re-process all records for a given run with updated factors.

**Future PM Question**: How does the client handle DEFRA factor updates mid-reporting-year? Do they retroactively restate prior months?
