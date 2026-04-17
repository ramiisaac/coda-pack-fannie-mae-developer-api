# Fannie Mae Developer API

A Coda Pack for the Fannie Mae Developer API with advanced features for property data and mission score analysis

## Status

This repository should be treated as an implementation under active maintenance.

Validate the current formulas, outputs, and integrations before relying on the pack for operational or production-facing workflows.

## Requirements

- A Coda account with permission to install and use packs
- Any credentials required by the specific formulas or integrations you use
- Review of formula behavior before using outputs in production or customer-facing workflows

## Reference documentation

Official Fannie Mae developer documentation (not redistributed in this repository; links below point to Fannie Mae's developer portal):

- Fannie Mae Developer Portal: <https://developer.fanniemae.com/>
- Property Data API technical specifications: <https://developer.fanniemae.com/apis/property-data-api>
- MissionScore API user guide: <https://developer.fanniemae.com/apis/missionscore-api>
- Consolidated technology guide: <https://developer.fanniemae.com/>

Consult the current versions on Fannie Mae's site; revisions supersede any PDFs previously bundled with this repository.

## What this pack does

This pack is intended to support tasks such as:

- domain-specific calculations and transformations
- structured workflows inside Coda
- automation or integration tasks related to the pack's data sources
- analysis and operational support relevant to the pack's scope

## What this pack does not do

This pack does not:

- replace a full production system for the broader domain
- provide legal, tax, compliance, or policy advice
- guarantee correctness for every external rule set or edge case
- eliminate the need to independently validate important outputs
- guarantee production readiness without testing the current code and formulas

## Architecture

The repository should keep pack-facing code and supporting domain logic separated when the pack is large enough to justify it.

### Library layer

The library layer contains shared domain logic, utilities, calculations, or adapters.

### Pack layer

The pack layer contains the Coda-facing implementation, including pack registration, schemas, formulas, sync tables, actions, and helper code used by the pack surface.

## Typical use cases

Examples of intended use include:

- internal operational workflows in Coda
- domain-specific calculations or analysis
- document automation and data enrichment
- structured use of external APIs or datasets inside Coda

## Limitations

- Outputs depend on the correctness and completeness of the inputs
- External APIs, schemas, or source systems may change over time
- Some scenarios may require assumptions that are not enforced by the pack
- Results should be reviewed before they are used in high-stakes workflows

## Development

Install dependencies:

```bash
pnpm install
```

Build the project:

```bash
pnpm run build
```

Run tests:

```bash
pnpm run test
```

Run linting:

```bash
pnpm run lint
```

Run type checking:

```bash
pnpm run typecheck
```

Format files:

```bash
pnpm run format
```

Upload the pack:

```bash
pnpm run upload
```

## Development notes

- Entry point: `src/pack.ts`
- Build: `pnpm run build`
- Lint: `pnpm run lint`
- Typecheck: `pnpm run typecheck`
- Test: `pnpm run test` (mocha)
- Upload: `pnpm run upload`

## Repository

- Source: https://github.com/ramiisaac/coda_fannie-mae-developer-api
- Issue tracking: https://github.com/ramiisaac/coda_fannie-mae-developer-api/issues

## License

[MIT](LICENSE). Copyright (c) 2026 Rami Isaac.

## Author

Author: Rami Isaac <https://github.com/ramiisaac>

Last Edited: 2026-03-26
