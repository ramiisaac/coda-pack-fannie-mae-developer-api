import * as coda from '@codahq/packs-sdk';
import { IncomeLimitsResponseSchema, LoanLimitsResponseSchema } from './types';

export const pack = coda.newPack();

pack.addNetworkDomain('api.fanniemae.com');
pack.addNetworkDomain('fmsso-prod.fanniemae.com');

const BASE_URL = 'https://api.fanniemae.com';

const STATE_CODE_REGEX = /^[A-Z]{2}$/;
const ZIP_CODE_REGEX = /^\d{5}(?:-\d{4})?$/;
const FIPS_CODE_REGEX = /^\d{11}$/;

pack.setUserAuthentication({
  type: coda.AuthenticationType.OAuth2ClientCredentials,
  networkDomain: 'fmsso-prod.fanniemae.com',
  tokenUrl: 'https://fmsso-prod.fanniemae.com/as/token.oauth2',
  scopes: ['clientcredential'],
});

pack.setSystemAuthentication({
  type: coda.AuthenticationType.HeaderBearerToken,
  networkDomain: 'api.fanniemae.com',
});

function requireNonEmptyString(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new coda.UserVisibleError(`${label} is required.`);
  }
  return trimmed;
}

function requireStateCode(state: string): string {
  const normalized = requireNonEmptyString(state, 'State').toUpperCase();
  if (!STATE_CODE_REGEX.test(normalized)) {
    throw new coda.UserVisibleError(
      'State must be a two-letter US state or territory code.',
    );
  }
  return normalized;
}

function requireZipCode(zip: string): string {
  const normalized = requireNonEmptyString(zip, 'ZIP code');
  if (!ZIP_CODE_REGEX.test(normalized)) {
    throw new coda.UserVisibleError(
      'ZIP code must be a valid US ZIP code.',
    );
  }
  return normalized;
}

function requireFipsCode(fipsCode: string): string {
  const normalized = requireNonEmptyString(fipsCode, 'FIPS code');
  if (!FIPS_CODE_REGEX.test(normalized)) {
    throw new coda.UserVisibleError('FIPS code must be exactly 11 digits.');
  }
  return normalized;
}

function requireLoanLimitsResponse(body: unknown) {
  if (
    !body ||
    typeof body !== 'object' ||
    !Array.isArray((body as { loanLimit?: unknown }).loanLimit)
  ) {
    throw new coda.UserVisibleError(
      'Loan limits service returned an invalid response.',
    );
  }
  return body;
}

function requireIncomeLimitsResponse(body: unknown) {
  if (
    !body ||
    typeof body !== 'object' ||
    !Array.isArray((body as { incomeLimitsList?: unknown }).incomeLimitsList)
  ) {
    throw new coda.UserVisibleError(
      'Income limits service returned an invalid response.',
    );
  }
  return body;
}

async function getAccessToken(context: coda.ExecutionContext): Promise<string> {
  const response = await context.fetcher.fetch({
    method: 'POST',
    url: 'https://fmsso-prod.fanniemae.com/as/token.oauth2',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (response.status !== 200) {
    throw new coda.UserVisibleError(
      `Failed to obtain access token: ${response.status}`,
    );
  }

  const accessToken =
    response.body &&
    typeof response.body === 'object' &&
    typeof (response.body as { access_token?: unknown }).access_token ===
      'string'
      ? (response.body as { access_token: string }).access_token.trim()
      : '';

  if (!accessToken) {
    throw new coda.UserVisibleError(
      'Access token response did not include a usable access token.',
    );
  }

  return accessToken;
}

// Loan Limits Formulas
pack.addFormula({
  name: 'GetAllLoanLimits',
  description: 'Get current loan limits for all US counties',
  examples: [
    {
      params: [],
      result: 'Current loan limit data for all supported US counties.',
    },
  ],
  parameters: [],
  resultType: coda.ValueType.Object,
  schema: LoanLimitsResponseSchema,
  execute: async (_params, context) => {
    const accessToken = await getAccessToken(context);
    const response = await context.fetcher.fetch({
      method: 'GET',
      url: `${BASE_URL}/v1/loan-limits/all`,
      headers: {
        'Content-Type': 'application/json',
        'x-public-access-token': accessToken,
      },
    });
    return requireLoanLimitsResponse(response.body);
  },
});

pack.addFormula({
  name: 'GetCountyLoanLimits',
  description: 'Get loan limits for a specific county',
  examples: [
    {
      params: ['VA', 'Arlington'],
      result: 'Loan limit details for Arlington County, Virginia.',
    },
  ],
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'state',
      description: 'Two-letter state code (e.g., VA)',
      required: true,
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'county',
      description: 'County name (e.g., Arlington)',
      required: true,
    }),
  ],
  resultType: coda.ValueType.Object,
  schema: LoanLimitsResponseSchema,
  execute: async ([state, county], context) => {
    const normalizedState = requireStateCode(state);
    const normalizedCounty = requireNonEmptyString(county, 'County');
    const accessToken = await getAccessToken(context);
    const response = await context.fetcher.fetch({
      method: 'GET',
      url: `${BASE_URL}/v1/loan-limits/state/${encodeURIComponent(normalizedState)}/county/${encodeURIComponent(normalizedCounty)}`,
      headers: {
        'Content-Type': 'application/json',
        'x-public-access-token': accessToken,
      },
    });
    return requireLoanLimitsResponse(response.body);
  },
});

// Income Limits Formulas
pack.addFormula({
  name: 'GetIncomeLimitsByFips',
  description: 'Get income limits for a specific census tract',
  examples: [
    {
      params: ['51013061000'],
      result: 'Income limit details for the specified census tract FIPS code.',
    },
  ],
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'fips_code',
      description: '11-digit FIPS code',
      required: true,
    }),
  ],
  resultType: coda.ValueType.Object,
  schema: IncomeLimitsResponseSchema,
  execute: async ([fips_code], context) => {
    const normalizedFipsCode = requireFipsCode(fips_code);
    const accessToken = await getAccessToken(context);
    const url = `${BASE_URL}/v1/income-limits/censustracts?fips_code=${encodeURIComponent(normalizedFipsCode)}`;
    const response = await context.fetcher.fetch({
      method: 'GET',
      url: url,
      headers: {
        'Content-Type': 'application/json',
        'x-public-access-token': accessToken,
      },
    });
    return requireIncomeLimitsResponse(response.body);
  },
});

pack.addFormula({
  name: 'GetIncomeLimitsByAddress',
  description: 'Get income limits for a specific address',
  examples: [
    {
      params: ['1100', '15th St NW', 'Washington', 'DC', '20005'],
      result: 'Income limit details for the specified property address.',
    },
  ],
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'number',
      description: 'Building number',
      required: true,
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'street',
      description: 'Street name',
      required: true,
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'city',
      description: 'City name',
      required: true,
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'state',
      description: 'Two-letter state code',
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'zip',
      description: 'ZIP code',
      required: true,
    }),
  ],
  resultType: coda.ValueType.Object,
  schema: IncomeLimitsResponseSchema,
  execute: async ([number, street, city, state, zip], context) => {
    const normalizedNumber = requireNonEmptyString(number, 'Building number');
    const normalizedStreet = requireNonEmptyString(street, 'Street');
    const normalizedCity = requireNonEmptyString(city, 'City');
    const normalizedState = state ? requireStateCode(state) : '';
    const normalizedZip = requireZipCode(zip);
    const accessToken = await getAccessToken(context);
    const queryParams = Object.entries({
      number: normalizedNumber,
      street: normalizedStreet,
      city: normalizedCity,
      state: normalizedState,
      zip: normalizedZip,
    })
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
      )
      .join('&');
    const url = `${BASE_URL}/v1/income-limits/addresscheck?${queryParams}`;
    const response = await context.fetcher.fetch({
      method: 'GET',
      url: url,
      headers: {
        'Content-Type': 'application/json',
        'x-public-access-token': accessToken,
      },
    });
    return requireIncomeLimitsResponse(response.body);
  },
});
