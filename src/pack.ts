import * as coda from '@codahq/packs-sdk';
import { IncomeLimitsResponseSchema, LoanLimitsResponseSchema } from './types';

export const pack = coda.newPack();

pack.addNetworkDomain('fanniemae.com');

const BASE_URL = 'https://api.fanniemae.com';

pack.setUserAuthentication({
  type: coda.AuthenticationType.OAuth2ClientCredentials,
  tokenUrl: 'https://fmsso-prod.fanniemae.com/as/token.oauth2',
  scopes: ['clientcredential'],
});

pack.setSystemAuthentication({
  type: coda.AuthenticationType.HeaderBearerToken,
});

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

  return response.body.access_token;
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
    return response.body;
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
    const accessToken = await getAccessToken(context);
    const response = await context.fetcher.fetch({
      method: 'GET',
      url: `${BASE_URL}/v1/loan-limits/state/${state}/county/${county}`,
      headers: {
        'Content-Type': 'application/json',
        'x-public-access-token': accessToken,
      },
    });
    return response.body;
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
    const accessToken = await getAccessToken(context);
    const url = `${BASE_URL}/v1/income-limits/censustracts?fips_code=${encodeURIComponent(fips_code)}`;
    const response = await context.fetcher.fetch({
      method: 'GET',
      url: url,
      headers: {
        'Content-Type': 'application/json',
        'x-public-access-token': accessToken,
      },
    });
    return response.body;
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
    const accessToken = await getAccessToken(context);
    const queryParams = Object.entries({
      number,
      street,
      city,
      state: state || '',
      zip,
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
    return response.body;
  },
});
