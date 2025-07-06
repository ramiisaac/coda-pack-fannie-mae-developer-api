# Fannie Mae Coda Pack

This Coda Pack integrates Fannie Mae's Income Limits and Loan Limits APIs into your Coda docs, allowing you to fetch and analyze mortgage-related data directly within your documents.

## Features

### Income Limits API
- **GetIncomeLimitsByFips**: Retrieve income limits by census tract (FIPS code).
- **GetIncomeLimitsByAddress**: Look up income limits based on a property address.
- **Access DTS, HomeReady, and VLI income limits**: Obtain various income thresholds.
- **Check rural and high-needs rural indicators**: Determine the rural status of a location.

### Loan Limits API
- **GetAllLoanLimits**: Fetch current loan limits for all US counties.
- **GetHistoricalLoanLimits**: Access historical loan limits from 2009 to 2019.
- **GetCountyLoanLimits**: Look up specific county loan limits.
- **View limits for 1-4 unit properties**: Retrieve loan limits based on property size.

## Setup

1. **Obtain API Credentials**
   - Contact your Fannie Mae representative to receive the necessary API credentials.

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Build the Pack**
   ```bash
   npm run build
   ```

4. **Upload the Pack to Coda**
   ```bash
   npm run upload
   ```

5. **Configure Authentication**
   - In your Coda doc, go to **Pack Studio** and configure the authentication settings using your Fannie Mae API credentials.

## Formulas

### Income Limits

#### `GetIncomeLimitsByFips(fipsCode: string): IncomeLimitsResult`
Returns income limits and rural indicators for a specific census tract.

#### `GetIncomeLimitsByAddress(number: string, street: string, city: string, state: string, zip: string): IncomeLimitsResult`
Looks up income limits based on a property address.

### Loan Limits

#### `GetAllLoanLimits(): LoanLimitsResult[]`
Returns current loan limits for all US counties.

#### `GetHistoricalLoanLimits(year: string): LoanLimitsResult[]`
Fetches historical loan limits for a specific year (2009-2019).

#### `GetCountyLoanLimits(state: string, county: string): LoanLimitsResult`
Retrieves loan limits for a specific county.

## Data Types

### Income Limits Response
