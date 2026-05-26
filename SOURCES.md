# SOURCE RESEARCH NOTES

## SOURCE 1 — SAP Fuel & Combustion (MB51 CSV Export)

### Researched Format

SAP transaction MB51 ("Material Document List") exports a flat CSV with these key fields:

| SAP Field | Meaning | Type |
|-----------|---------|------|
| WERKS     | Plant code (Werk = German for "plant/factory") | char(4) |
| MATNR     | Material number — identifies the fuel material | char(18) |
| MENGE     | Quantity (Menge = German for "quantity") | decimal |
| MEINS     | Base unit of measure (L=litres, KG=kilograms, M3=cubic metres) | char(3) |
| BUDAT     | Posting date (Buchungsdatum) in DD.MM.YYYY | date |
| KOSTL     | Cost center (Kostenstelle) | char(10) |
| BWART     | Movement type (Bewegungsart) — 261 = goods issue for production | char(3) |
| MBLNR     | Material document number — unique transaction identifier | char(10) |
| LIFNR     | Vendor number — empty for internal transfers | char(10) |

### What We Learned

1. **German locale is the SAP default**. European SAP installations export numbers in German format: `4.250,00` = 4250.00. This is a known pain point for any SAP integration.

2. **Unit diversity**. SAP tracks material master data, not fuel-specific data. A natural gas material might be recorded in KG in one plant and M3 in another, depending on how the material master was configured. You cannot assume unit consistency across plants.

3. **Movement type 261** (goods issue for production order) is the standard fuel consumption posting. Movement type 201 (goods issue for cost center) is also common. An ingestion that only captures 261 will miss direct cost center fuel consumption.

4. **MBLNR is your deduplication key**. Each material document has a unique number within a company code. Cross-run deduplication should check MBLNR + company code.

5. **KOSTL is often blank**. Cost centers are not mandatory in SAP goods movements. If KOSTL is blank, the record falls back to plant-level reporting only.

### Fabricated Sample Rationale

The sample data uses:
- `WERKS: "1010"` (Hamburg), `"1020"` (Manchester) — four-digit plant codes are standard SAP convention
- `MENGE: "4.250,00"` — demonstrates German decimal format issue
- `BUDAT: "31.10.2024"` — demonstrates German date format
- `MATNR: "B2000-DIESEL-L"` — demonstrates material number encodes the material type (non-standard but common in well-maintained SAP systems)

### Real Deployment Risks

1. **Plant code to facility mapping gap**: WERKS `1010` means nothing to an ESG platform. You need a mapping table (WERKS → address, region, building) that the client must provide and maintain.

2. **Material master is not ESG-ready**: SAP doesn't know that B2000-DIESEL-L is a Scope 1 fuel. You need a `material → emission category` mapping table. Gaps in this table silently produce uncategorized records.

3. **Authorization issues**: The client's SAP team may need to grant specific authorizations for the MB51 export. In large enterprises, this can take weeks and require Change Advisory Board approval.

4. **Retroactive postings**: SAP allows backdated postings. An October 2024 export run in November may not include all October documents if some were posted in December. Run timing strategy matters.

---

## SOURCE 2 — Utility Electricity (E.ON UK Portal Export)

### Researched Format

UK utility portal exports (E.ON, British Gas, Centrica) follow a broadly similar CSV structure:

| Field | Meaning |
|-------|---------|
| Account Number | Utility account identifier |
| Meter MPAN | Unique meter identifier (13-digit, Meter Point Administration Number) |
| Meter Serial | Physical meter serial number |
| Supply Address | Site address — unreliable for cross-system matching |
| Billing Period Start/End | Monthly billing window — may not align with calendar months |
| Consumption (kWh) | Usage in that period |
| Consumption (MWh) | Same data — portals often export both |
| Read Type | Actual vs Estimated — Estimated reads must be flagged |
| Renewable % | Renewable generation percentage — needed for market-based Scope 2 |

### What We Learned

1. **Billing periods are not calendar months**. E.ON bills from the 15th to the 14th. SSE bills from the 1st to the 31st. This creates period alignment issues when aggregating across meters.

2. **Duplicate kWh/MWh columns**. Utility portals frequently export both units for the same consumption figure. Parser must treat these as duplicates, cross-validate, and select one as authoritative (we use MWh when present).

3. **Estimated reads must be flagged**. When the meter couldn't be read physically, the utility estimates consumption. Including estimated reads in ESG reports without disclosure is a methodology gap.

4. **MPAN is the canonical identifier**, not address. Addresses contain typos, abbreviations, and formatting differences across billing periods. MPAN is stable.

5. **Half-hourly (HH) metering** is mandatory for UK sites consuming > 100 kWh/h. HH data is exported as 48 rows per day instead of one row per month — completely different format.

### Fabricated Sample Rationale

Sample uses UK-format MPAN (`1012345678901`), UK invoice number pattern, realistic unit rate (22.5p/kWh, within normal UK industrial tariff range for 2024), and 82% renewable percentage.

### Real Deployment Risks

1. **Period overlap on re-uploads**: If a bill is amended (utility corrections happen), the client may re-upload a CSV for a period already ingested. Deduplication by MPAN + billing period must flag this for analyst review, not silently create duplicates.

2. **Multi-meter sites**: Large facilities may have 10-30 MPANs. You need a site → [MPAN list] mapping to aggregate to facility level for reporting.

3. **Smart meter vs interval data**: Future-proofing requires support for 30-minute interval data. Model must accommodate.

---

## SOURCE 3 — Corporate Travel (SAP Concur API v4)

### Researched Format

Concur Expense API v4 returns expense reports as JSON. Key fields for travel emission calculation:

| Field | Meaning |
|-------|---------|
| reportId | Expense report identifier |
| expenseId | Individual line item |
| transactionDate | Date of expense |
| expenseType | Human-readable type (e.g. "Airfare") |
| expenseTypeMappingCode | Concur internal code (e.g. "AIRFR", "HTLUK", "GRDTR") |
| travelOriginAirportCode | IATA departure airport code (NOT city code) |
| travelDestinationAirportCode | IATA arrival airport code |
| cabinClass | Economy / Business / First — affects emission factor |
| tripType | ONEWAY / ROUNDTRIP |
| amount + currencyCode | Cost — NOT used for emissions, but useful for spend analysis |

### What We Learned

1. **No distance field**. Concur does not provide flight distance. Distance must be computed from IATA airport code pairs using a great circle distance formula, then adjusted for routing uplift (DEFRA recommends 8% domestic, 17% international).

2. **Radiative Forcing Index (RFI)**. DEFRA recommends multiplying air travel emissions by 1.9 to account for non-CO₂ warming effects at altitude. Many companies omit this. It must be a documented methodology choice.

3. **expenseTypeMappingCode is unreliable**. Concur customers can customize their expense categories. `HTLUK` in one client means UK hotel; in another it means something else. You need a `client-specific expenseTypeMappingCode → canonical_category` mapping configured per tenant.

4. **CSV export vs API**: Concur CSV export drops nested fields. The JSON API payload is richer but requires OAuth 2.0 (`grant_type=client_credentials` for system access). Both formats supported in our parser.

5. **Ground transport category is imprecise**: "Ground transport" in Concur covers taxi, hire car, and personal car. Each has different emission factors. Without a subcategory, you must either use a blended factor or request clients reconfigure their Concur expense categories.

### Fabricated Sample Rationale

Sample uses real IATA codes (LHR=Heathrow, JFK=JFK), realistic Concur report ID format, GBP as reporting currency, and demonstrates the expenseTypeMappingCode gap that analysts encounter in practice.

### Real Deployment Risks

1. **Concur OAuth client credentials require IT setup**: Enterprise Concur instances require admin approval to create API credentials. This is a 2-4 week procurement process at large firms.

2. **Expense report approval state**: Should we ingest unapproved expenses? Concur has a multi-level approval workflow. Ingesting pre-approval creates a discrepancy between expenses as submitted and as approved. Design choice: ingest only approved reports.

3. **Personal vehicle mileage claims**: Employees claiming mileage submit miles (UK) or km (EU). This is a Scope 3 Category 6 source that's structurally different from flight data. Requires separate handling.

4. **International Concur instances**: US Concur data uses miles, Fahrenheit, USD. European instances use km, EUR. Parser must handle unit localization per tenant configuration.
