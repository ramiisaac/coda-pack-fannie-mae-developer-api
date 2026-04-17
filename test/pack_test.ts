import { expect } from 'chai';
import sinon from 'sinon';
import { pack } from '../src/pack';
import {
  executeFormulaFromPackDef,
  newMockExecutionContext,
  newJsonFetchResponse,
} from '@codahq/packs-sdk/dist/development';

describe('Fannie Mae Developer API Pack', () => {
  let context: ReturnType<typeof newMockExecutionContext>;

  beforeEach(() => {
    context = newMockExecutionContext();
  });

  afterEach(() => {
    sinon.restore();
  });

  // ── Pack structure validation ──────────────────────────────────────────

  describe('Pack structure', () => {
    it('should have the correct network domain', () => {
      expect(pack.networkDomains).to.include('api.fanniemae.com');
      expect(pack.networkDomains).to.include('fmsso-prod.fanniemae.com');
    });

    it('should use OAuth2ClientCredentials user authentication', () => {
      const auth = pack.defaultAuthentication;
      expect(auth).to.exist;
      expect(auth!.type).to.equal('OAuth2ClientCredentials');
    });

    it('should use HeaderBearerToken system authentication', () => {
      const sysAuth = pack.systemConnectionAuthentication;
      expect(sysAuth).to.exist;
      expect(sysAuth!.type).to.equal('HeaderBearerToken');
    });

    it('should define GetAllLoanLimits formula', () => {
      const formula = pack.formulas.find((f) => f.name === 'GetAllLoanLimits');
      expect(formula).to.exist;
      expect(formula!.description).to.include('loan limits');
    });

    it('should define GetCountyLoanLimits formula', () => {
      const formula = pack.formulas.find(
        (f) => f.name === 'GetCountyLoanLimits',
      );
      expect(formula).to.exist;
      expect(formula!.parameters).to.have.lengthOf(2);
    });

    it('should define GetIncomeLimitsByFips formula', () => {
      const formula = pack.formulas.find(
        (f) => f.name === 'GetIncomeLimitsByFips',
      );
      expect(formula).to.exist;
      expect(formula!.parameters).to.have.lengthOf(1);
    });

    it('should define GetIncomeLimitsByAddress formula', () => {
      const formula = pack.formulas.find(
        (f) => f.name === 'GetIncomeLimitsByAddress',
      );
      expect(formula).to.exist;
      expect(formula!.parameters).to.have.lengthOf(5);
    });
  });

  // ── Helper: stub token + API response ──────────────────────────────────

  function stubTokenAndApi(apiBody: unknown) {
    const tokenResponse = newJsonFetchResponse({
      access_token: 'mock-access-token-123',
      token_type: 'Bearer',
      expires_in: 3600,
    });
    const apiResponse = newJsonFetchResponse(apiBody);

    const fetchStub = context.fetcher.fetch as sinon.SinonStub;
    fetchStub.onFirstCall().resolves(tokenResponse);
    fetchStub.onSecondCall().resolves(apiResponse);
  }

  // ── GetCountyLoanLimits ────────────────────────────────────────────────

  describe('GetCountyLoanLimits', () => {
    const mockLoanLimitsResponse = {
      loanLimit: [
        {
          stateCode: 'VA',
          countyName: 'Arlington',
          reportingYear: 2024,
          cbsaNumber: '47894',
          fipsCode: '51013',
          issuers: [
            {
              issuerType: 'FNMA',
              oneUnitLimit: 766550,
              twoUnitLimit: 981500,
              threeUnitLimit: 1186350,
              fourUnitLimit: 1474400,
            },
          ],
        },
      ],
    };

    // The SDK normalizes schema property names to PascalCase
    const expectedLoanLimitsNormalized = {
      LoanLimit: [
        {
          StateCode: 'VA',
          CountyName: 'Arlington',
          ReportingYear: 2024,
          CbsaNumber: '47894',
          FipsCode: '51013',
          Issuers: [
            {
              IssuerType: 'FNMA',
              OneUnitLimit: 766550,
              TwoUnitLimit: 981500,
              ThreeUnitLimit: 1186350,
              FourUnitLimit: 1474400,
            },
          ],
        },
      ],
    };

    it('should fetch loan limits for a specific county with token', async () => {
      stubTokenAndApi(mockLoanLimitsResponse);

      const result = await executeFormulaFromPackDef(
        pack,
        'GetCountyLoanLimits',
        ['VA', 'Arlington'],
        context,
      );

      expect(result).to.deep.equal(expectedLoanLimitsNormalized);

      // Verify token call
      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      const firstCall = fetchStub.getCall(0);
      expect(firstCall.args[0].url).to.include('token.oauth2');
      expect(firstCall.args[0].method).to.equal('POST');

      // Verify API call
      const secondCall = fetchStub.getCall(1);
      expect(secondCall.args[0].url).to.include(
        '/v1/loan-limits/state/VA/county/Arlington',
      );
      expect(secondCall.args[0].headers).to.have.property(
        'x-public-access-token',
        'mock-access-token-123',
      );
    });

    it('should pass correct content-type headers on API call', async () => {
      stubTokenAndApi(mockLoanLimitsResponse);

      await executeFormulaFromPackDef(
        pack,
        'GetCountyLoanLimits',
        ['CA', 'Los Angeles'],
        context,
      );

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      const apiCall = fetchStub.getCall(1);
      expect(apiCall.args[0].headers).to.have.property(
        'Content-Type',
        'application/json',
      );
    });

    it('should reject invalid state codes before fetching', async () => {
      try {
        await executeFormulaFromPackDef(
          pack,
          'GetCountyLoanLimits',
          ['Virginia', 'Arlington'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('two-letter');
      }

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      expect(fetchStub.callCount).to.equal(0);
    });

    it('should reject blank county names before fetching', async () => {
      try {
        await executeFormulaFromPackDef(
          pack,
          'GetCountyLoanLimits',
          ['VA', '   '],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('County is required');
      }

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      expect(fetchStub.callCount).to.equal(0);
    });
  });

  // ── GetAllLoanLimits ───────────────────────────────────────────────────

  describe('GetAllLoanLimits', () => {
    const mockAllLoanLimits = {
      loanLimit: [
        {
          stateCode: 'VA',
          countyName: 'Arlington',
          reportingYear: 2024,
          cbsaNumber: '47894',
          fipsCode: '51013',
          issuers: [
            {
              issuerType: 'FNMA',
              oneUnitLimit: 766550,
              twoUnitLimit: 981500,
              threeUnitLimit: 1186350,
              fourUnitLimit: 1474400,
            },
          ],
        },
        {
          stateCode: 'CA',
          countyName: 'Los Angeles',
          reportingYear: 2024,
          cbsaNumber: '31080',
          fipsCode: '06037',
          issuers: [
            {
              issuerType: 'FNMA',
              oneUnitLimit: 1149825,
              twoUnitLimit: 1472250,
              threeUnitLimit: 1779525,
              fourUnitLimit: 2211600,
            },
          ],
        },
      ],
    };

    // SDK normalizes to PascalCase
    const expectedAllNormalized = {
      LoanLimit: [
        {
          StateCode: 'VA',
          CountyName: 'Arlington',
          ReportingYear: 2024,
          CbsaNumber: '47894',
          FipsCode: '51013',
          Issuers: [
            {
              IssuerType: 'FNMA',
              OneUnitLimit: 766550,
              TwoUnitLimit: 981500,
              ThreeUnitLimit: 1186350,
              FourUnitLimit: 1474400,
            },
          ],
        },
        {
          StateCode: 'CA',
          CountyName: 'Los Angeles',
          ReportingYear: 2024,
          CbsaNumber: '31080',
          FipsCode: '06037',
          Issuers: [
            {
              IssuerType: 'FNMA',
              OneUnitLimit: 1149825,
              TwoUnitLimit: 1472250,
              ThreeUnitLimit: 1779525,
              FourUnitLimit: 2211600,
            },
          ],
        },
      ],
    };

    it('should fetch all loan limits with token', async () => {
      stubTokenAndApi(mockAllLoanLimits);

      const result = await executeFormulaFromPackDef(
        pack,
        'GetAllLoanLimits',
        [],
        context,
      );

      expect(result).to.deep.equal(expectedAllNormalized);

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      const apiCall = fetchStub.getCall(1);
      expect(apiCall.args[0].url).to.include('/v1/loan-limits/all');
      expect(apiCall.args[0].method).to.equal('GET');
    });
  });

  // ── GetIncomeLimitsByFips ──────────────────────────────────────────────

  describe('GetIncomeLimitsByFips', () => {
    const mockIncomeLimitsResponse = {
      incomeLimitsList: [
        {
          dts_income_limit: 85000,
          hr_income_limit: 95000,
          vli_income_limit: 42500,
          rural_indicator: false,
          high_needs_rural_indicator: false,
          fips_code: '51013030102',
        },
      ],
    };

    // SDK normalizes to PascalCase
    const expectedIncomeNormalized = {
      IncomeLimitsList: [
        {
          DtsIncomeLimit: 85000,
          HrIncomeLimit: 95000,
          VliIncomeLimit: 42500,
          RuralIndicator: false,
          HighNeedsRuralIndicator: false,
          FipsCode: '51013030102',
        },
      ],
    };

    it('should fetch income limits by FIPS code with token', async () => {
      stubTokenAndApi(mockIncomeLimitsResponse);

      const result = await executeFormulaFromPackDef(
        pack,
        'GetIncomeLimitsByFips',
        ['51013030102'],
        context,
      );

      expect(result).to.deep.equal(expectedIncomeNormalized);

      // Verify token was fetched first
      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      const tokenCall = fetchStub.getCall(0);
      expect(tokenCall.args[0].body).to.include(
        'grant_type=client_credentials',
      );

      // Verify API call includes FIPS code
      const apiCall = fetchStub.getCall(1);
      expect(apiCall.args[0].url).to.include('/v1/income-limits/censustracts');
      expect(apiCall.args[0].url).to.include('fips_code=51013030102');
      expect(apiCall.args[0].headers).to.have.property(
        'x-public-access-token',
        'mock-access-token-123',
      );
    });

    it('should reject invalid FIPS codes before fetching', async () => {
      try {
        await executeFormulaFromPackDef(
          pack,
          'GetIncomeLimitsByFips',
          ['51013'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('exactly 11 digits');
      }

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      expect(fetchStub.callCount).to.equal(0);
    });
  });

  // ── GetIncomeLimitsByAddress ────────────────────────────────────────────

  describe('GetIncomeLimitsByAddress', () => {
    const mockAddressResponse = {
      incomeLimitsList: [
        {
          dts_income_limit: 90000,
          hr_income_limit: 102000,
          vli_income_limit: 45000,
          rural_indicator: false,
          high_needs_rural_indicator: false,
          fips_code: '51013030200',
        },
      ],
    };

    // SDK normalizes to PascalCase
    const expectedAddressNormalized = {
      IncomeLimitsList: [
        {
          DtsIncomeLimit: 90000,
          HrIncomeLimit: 102000,
          VliIncomeLimit: 45000,
          RuralIndicator: false,
          HighNeedsRuralIndicator: false,
          FipsCode: '51013030200',
        },
      ],
    };

    it('should fetch income limits by address with token', async () => {
      stubTokenAndApi(mockAddressResponse);

      const result = await executeFormulaFromPackDef(
        pack,
        'GetIncomeLimitsByAddress',
        ['1100', 'Wilson Blvd', 'Arlington', 'VA', '22209'],
        context,
      );

      expect(result).to.deep.equal(expectedAddressNormalized);

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      const apiCall = fetchStub.getCall(1);
      const url = apiCall.args[0].url as string;
      expect(url).to.include('/v1/income-limits/addresscheck');
      expect(url).to.include('number=1100');
      expect(url).to.include('city=Arlington');
      expect(url).to.include('state=VA');
      expect(url).to.include('zip=22209');
    });

    it('should include all address components in query params', async () => {
      stubTokenAndApi(mockAddressResponse);

      await executeFormulaFromPackDef(
        pack,
        'GetIncomeLimitsByAddress',
        ['500', 'Main St', 'Fairfax', 'VA', '22030'],
        context,
      );

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      const apiCall = fetchStub.getCall(1);
      const url = apiCall.args[0].url as string;
      expect(url).to.include('number=500');
      expect(url).to.include('street=Main');
      expect(url).to.include('city=Fairfax');
      expect(url).to.include('state=VA');
      expect(url).to.include('zip=22030');
    });

    it('should reject invalid ZIP codes before fetching', async () => {
      try {
        await executeFormulaFromPackDef(
          pack,
          'GetIncomeLimitsByAddress',
          ['500', 'Main St', 'Fairfax', 'VA', '22'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('valid US ZIP code');
      }

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      expect(fetchStub.callCount).to.equal(0);
    });
  });

  // ── Error handling ─────────────────────────────────────────────────────

  describe('Error handling', () => {
    it('should throw UserVisibleError when token fetch returns non-200', async () => {
      const failedTokenResponse = newJsonFetchResponse({
        error: 'invalid_client',
        error_description: 'Client authentication failed',
      });
      // Override the status to simulate a 401
      Object.defineProperty(failedTokenResponse, 'status', {
        value: 401,
        writable: true,
      });

      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      fetchStub.onFirstCall().resolves(failedTokenResponse);

      try {
        await executeFormulaFromPackDef(
          pack,
          'GetCountyLoanLimits',
          ['VA', 'Arlington'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('Failed to obtain access token');
      }
    });

    it('should propagate network errors from API call', async () => {
      const tokenResponse = newJsonFetchResponse({
        access_token: 'mock-access-token-123',
        token_type: 'Bearer',
        expires_in: 3600,
      });
      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      fetchStub.onFirstCall().resolves(tokenResponse);
      fetchStub
        .onSecondCall()
        .rejects(new Error('Network error: connection refused'));

      try {
        await executeFormulaFromPackDef(
          pack,
          'GetIncomeLimitsByFips',
          ['51013030102'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('Network error');
      }
    });

    it('should propagate errors when token endpoint is unreachable', async () => {
      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      fetchStub
        .onFirstCall()
        .rejects(new Error('ECONNREFUSED: connection refused'));

      try {
        await executeFormulaFromPackDef(pack, 'GetAllLoanLimits', [], context);
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('ECONNREFUSED');
      }
    });

    it('should throw UserVisibleError when token response omits access token', async () => {
      const fetchStub = context.fetcher.fetch as sinon.SinonStub;
      fetchStub.onFirstCall().resolves(
        newJsonFetchResponse({
          token_type: 'Bearer',
          expires_in: 3600,
        }),
      );

      try {
        await executeFormulaFromPackDef(pack, 'GetAllLoanLimits', [], context);
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('usable access token');
      }
    });

    it('should throw UserVisibleError on malformed loan limit responses', async () => {
      stubTokenAndApi({
        loanLimit: null,
      });

      try {
        await executeFormulaFromPackDef(
          pack,
          'GetCountyLoanLimits',
          ['VA', 'Arlington'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('Loan limits service returned');
      }
    });

    it('should throw UserVisibleError on malformed income limit responses', async () => {
      stubTokenAndApi({
        incomeLimitsList: null,
      });

      try {
        await executeFormulaFromPackDef(
          pack,
          'GetIncomeLimitsByAddress',
          ['1100', 'Wilson Blvd', 'Arlington', 'VA', '22209'],
          context,
        );
        expect.fail('Expected an error to be thrown');
      } catch (error: any) {
        expect(error.message).to.include('Income limits service returned');
      }
    });
  });
});
