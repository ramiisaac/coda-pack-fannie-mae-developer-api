import * as coda from "@codahq/packs-sdk";

// Income Limits Types
export const IncomeLimitsResponseSchema = coda.makeObjectSchema({
  properties: {
    incomeLimitsList: {
      type: coda.ValueType.Array,
      items: coda.makeObjectSchema({
        properties: {
          dts_income_limit: { type: coda.ValueType.Number, description: "Duty to Serve income limit" },
          hr_income_limit: { type: coda.ValueType.Number, description: "HomeReady income limit" },
          vli_income_limit: { type: coda.ValueType.Number, description: "Very Low Income limit" },
          rural_indicator: { type: coda.ValueType.Boolean, description: "Indicates if area is rural" },
          high_needs_rural_indicator: { type: coda.ValueType.Boolean, description: "Indicates if area is high-needs rural" },
          fips_code: { type: coda.ValueType.String, description: "11-digit FIPS code" }
        },
        displayProperty: "fips_code",
      }),
      description: "List of income limits"
    }
  },
  displayProperty: "incomeLimitsList",
});

// Loan Limits Types
export const IssuerSchema = coda.makeObjectSchema({
  properties: {
    issuerType: { type: coda.ValueType.String, description: "Type of issuer" },
    oneUnitLimit: { type: coda.ValueType.Number, description: "Limit for one-unit properties" },
    twoUnitLimit: { type: coda.ValueType.Number, description: "Limit for two-unit properties" },
    threeUnitLimit: { type: coda.ValueType.Number, description: "Limit for three-unit properties" },
    fourUnitLimit: { type: coda.ValueType.Number, description: "Limit for four-unit properties" }
  },
  displayProperty: "issuerType",
});

export const LoanLimitsResponseSchema = coda.makeObjectSchema({
  properties: {
    loanLimit: {
      type: coda.ValueType.Array,
      items: coda.makeObjectSchema({
        properties: {
          stateCode: { type: coda.ValueType.String, description: "Two-letter state code" },
          countyName: { type: coda.ValueType.String, description: "County name" },
          reportingYear: { type: coda.ValueType.Number, description: "Reporting year" },
          cbsaNumber: { type: coda.ValueType.String, description: "CBSA number" },
          fipsCode: { type: coda.ValueType.String, description: "FIPS code" },
          issuers: { type: coda.ValueType.Array, items: IssuerSchema, description: "List of issuers" }
        },
        displayProperty: "countyName",
      }),
      description: "List of loan limits"
    }
  },
  displayProperty: "loanLimit",
});