# Fannie Mae Developer API

Fannie Mae Developer API is the developer-portal-grade Coda pack for the Fannie Mae public APIs. It runs the official OAuth 2.0 client-credentials flow against `fmsso-prod.fanniemae.com`, attaches the resulting access token as `x-public-access-token` to calls against `api.fanniemae.com`, and returns the developer-portal envelopes (`loanLimit`, `incomeLimitsList`) so clients can rely on the official response shape.

## Overview

- Purpose: Call the Fannie Mae developer-portal income-limits and loan-limits endpoints from Coda using OAuth client credentials.
- Inputs: Two-letter state codes, county names, US property addresses, or 11-digit FIPS census-tract codes.
- Outputs: Developer-portal response envelopes -- `LoanLimitsResponseSchema` (with `loanLimit` array) and `IncomeLimitsResponseSchema` (with `incomeLimitsList` array).
- Audience: Mortgage analysts and Coda authors with Fannie Mae developer-portal credentials who want production-ready access against the official OAuth flow.

## Family

This pack lives in `groups/coda-fannie-mae/` next to `coda-pack-fannie-mae-loan-limits`. They wrap overlapping endpoints but differ on auth and response shape:

- **`coda-pack-fannie-mae-developer-api`** (this pack): OAuth 2.0 client-credentials against `fmsso-prod.fanniemae.com`; calls API with `x-public-access-token` header; returns developer-portal envelopes; production-oriented.
- **`coda-pack-fannie-mae-loan-limits`** (sibling): user pastes a static bearer token; sends `Authorization: Bearer …`; returns the lighter-weight raw response shapes.

If you have developer-portal client credentials, prefer this pack. Use `coda-pack-fannie-mae-loan-limits` only when you have a pre-issued bearer token and no client credentials.

## Requirements

- Coda account with permission to install packs.
- Fannie Mae developer-portal application with **client credentials** (client ID + secret) authorized for the income-limits and loan-limits APIs.
- For address lookups: a US street address with a two-letter state code and 5- or 9-digit ZIP.
- For FIPS lookups: an 11-digit FIPS census-tract code.
- Standard Fannie Mae API quotas apply.

## Installation

1. Open the Coda doc where you want the pack installed.
2. Open the Pack panel and search for **Fannie Mae Developer API**.
3. Install the pack and connect an account with your Fannie Mae developer-portal client ID and secret.
4. Reference any formula by name -- for example `=GetCountyLoanLimits("VA", "Arlington")`.

## Authentication

The pack uses Coda's `OAuth2ClientCredentials` flow against `fmsso-prod.fanniemae.com/as/token.oauth2` and a `SystemAuthentication` shim with `HeaderBearerToken` for the API domain. Internally, every formula exchanges credentials for an access token via the token endpoint and forwards it as the `x-public-access-token` header to `api.fanniemae.com`.

- Method: `OAuth2ClientCredentials` (user) + `HeaderBearerToken` (system, for `api.fanniemae.com`).
- Required scopes or permissions: `clientcredential` (per the pack's `setUserAuthentication`).
- Where credentials are entered in Coda: Pack settings → Add account → enter the client ID and secret issued by the Fannie Mae developer portal. Coda runs the token exchange automatically.

Network domains: `api.fanniemae.com` and `fmsso-prod.fanniemae.com` (token endpoint).

## Formulas

| Name                       | Type    | Description                                                                 | Inputs                                                | Returns                                                   |
| -------------------------- | ------- | --------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------- |
| `GetAllLoanLimits`         | Formula | Returns current loan limits for every supported US county (entire dataset). | (none)                                                | `LoanLimitsResponseSchema` (`{ loanLimit: [] }`)          |
| `GetCountyLoanLimits`      | Formula | Returns loan limits for a specific county.                                  | `state` (two-letter), `county`                        | `LoanLimitsResponseSchema`                                |
| `GetIncomeLimitsByFips`    | Formula | Returns income limits for a single census tract.                            | `fips_code` (11 digits)                               | `IncomeLimitsResponseSchema` (`{ incomeLimitsList: [] }`) |
| `GetIncomeLimitsByAddress` | Formula | Returns income limits for a property looked up by address.                  | `number`, `street`, `city`, `state` (optional), `zip` | `IncomeLimitsResponseSchema`                              |

## Example usage

### Pull current loan limits into a doc

1. Connect your Fannie Mae client credentials in pack settings.
2. Call `=GetAllLoanLimits()` from a formula column or button. The pack runs the OAuth handshake, attaches the access token, and returns the developer-portal `loanLimit` array.
3. Pipe that into a sync table or formula to slice by state, county, or CBSA.

### Income eligibility for a single address

1. Call `=GetIncomeLimitsByAddress("1100", "15th St NW", "Washington", "DC", "20005")`.
2. The result's `incomeLimitsList` array contains the matching record(s); read `dts_income_limit`, `hr_income_limit`, `vli_income_limit`, and rural indicators per record.

## Limitations

- Both client credentials _and_ the system bearer-token shim are required by Coda's auth model -- you cannot remove either without redesigning the pack.
- The pack only whitelists the Fannie Mae production domains; sandbox/test environments are not reachable.
- Inputs must conform to the underlying API's expectations (state two-letter, ZIP 5 or 5+4, FIPS 11 digits) or the pack throws a user-visible error before calling the API.
- Responses are returned with the shapes defined in `src/types.ts`; if Fannie Mae changes the envelope, the formulas raise a `… service returned an invalid response.` error.
- For lighter-weight, single-token usage prefer the sibling `coda-pack-fannie-mae-loan-limits` pack.

## Troubleshooting

| Problem                                                                                                     | Likely cause                                                          | Resolution                                                                           |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `Failed to obtain access token: <status>`                                                                   | Client credentials wrong, revoked, or token endpoint returned non-200 | Re-issue credentials in the Fannie Mae developer portal and reconnect.               |
| `Access token response did not include a usable access token.`                                              | Token endpoint returned an unexpected payload                         | Check Fannie Mae status; verify the application is approved for the requested scope. |
| `State must be a two-letter US state or territory code.`                                                    | State passed lowercase or as a full name                              | Use the two-letter uppercase USPS code.                                              |
| `ZIP code must be a valid US ZIP code.`                                                                     | ZIP not in `12345` or `12345-6789` form                               | Reformat the ZIP before calling.                                                     |
| `FIPS code must be exactly 11 digits.`                                                                      | FIPS input wrong length or contains non-digit chars                   | Pad / trim to exactly 11 digits.                                                     |
| `Loan limits service returned an invalid response.` / `Income limits service returned an invalid response.` | Upstream returned a payload without the expected envelope             | Retry; if persistent, file an issue with the request/response details.               |

## Development notes

- Entry point: `src/pack.ts` with shared response types in `src/types.ts`.
- Build: `pnpm run build` (writes `dist/pack.js` via `coda build`); `pnpm run coda:build` is the thin pass-through equivalent.
- Validate: `pnpm run coda:validate`.
- Lint: `pnpm run lint` / `pnpm run lint:fix`.
- Typecheck: `pnpm run typecheck`.
- Test: `pnpm run test` (Mocha).
- Format: `pnpm run format` / `pnpm run format:check`.
- An OpenAPI spec for the wrapped endpoints lives in `openapi/`.

## Repository

- Source: <https://github.com/ramiisaac/coda-pack-fannie-mae-developer-api>
- Issue tracking: <https://github.com/ramiisaac/coda-pack-fannie-mae-developer-api/issues>

## License

MIT -- see [LICENSE](LICENSE).

## Author

Rami Isaac <raisaac@icloud.com> -- <https://github.com/ramiisaac>
