# Coda Fannie Mae Developer API Pack

An advanced Coda Pack that provides comprehensive integration with the Fannie Mae Developer API suite. This pack is designed for mortgage professionals, data scientists, and developers who need to access a wide range of housing finance data, including property details, mission-driven lending scores, and income/loan limits, directly within their Coda documents.

## Features

This pack integrates multiple Fannie Mae Developer APIs into a single, powerful toolset.

### Property Data API

- **Detailed Property Information**: Retrieve comprehensive data for a property, including sales history, tax assessments, and physical characteristics.
- **Address Standardization**: Verify and standardize property addresses using Fannie Mae's authoritative data.

### Mission Score API

- **Mission-Oriented Lending Analysis**: Assess how a loan aligns with Fannie Mae's mission-driven goals.
- **Score Calculation**: Generate a Mission Score based on loan characteristics to identify opportunities in underserved markets.

### Income & Loan Limits APIs

- **Income Limit Lookups**: Access Duty to Serve (DTS), HomeReady, and Very Low Income (VLI) limits by FIPS code or address.
- **Conforming Loan Limits**: Fetch current and historical conventional loan limits for all U.S. counties for 1-4 unit properties.

## Setup & Authentication

This pack requires an active subscription and credentials from the Fannie Mae Developer Portal.

### 1. Obtain API Credentials

1. Register and create an account on the [Fannie Mae Developer Portal](https://developer.fanniemae.com/).
2. Subscribe to the APIs you need (e.g., Property Data, Mission Score).
3. Retrieve your API Key and Secret from your developer dashboard.

### 2. Install the Pack

1. In your Coda document, click "Packs" in the left sidebar.
2. Search for "Fannie Mae Developer API" or install this pack directly.
3. Click "Install".

### 3. Configure Authentication

When prompted, enter the API Key and Secret you obtained from the Fannie Mae Developer Portal. The pack uses these credentials to securely authenticate your requests.

## Formulas

### Property Data API

#### GetPropertyData

Retrieves detailed property information for a given address.

**Syntax:** `GetPropertyData(street, city, state, zip)`

- **street**: The street address (e.g., "123 Main St").
- **city**: The city name.
- **state**: The two-letter state abbreviation.
- **zip**: The 5-digit ZIP code.

**Example:**

```
=GetPropertyData("123 Main St", "Anytown", "CA", "90210")
```

### Mission Score API

#### GetMissionScore

Calculates the Mission Score for a loan based on its characteristics.

**Syntax:** `GetMissionScore(loanAmount, propertyValue, borrowerIncome, fipsCode, ...)`

- **Note**: This formula accepts a variety of parameters that define the loan scenario. Please refer to the Fannie Mae Mission Score API documentation for a full list of required inputs.

### Income & Loan Limits

This pack includes all the formulas from the standard Fannie Mae pack for comprehensive analysis.

- **GetIncomeLimitsByFips(fipsCode)**: Returns income limits for an 11-digit FIPS code.
- **GetIncomeLimitsByAddress(number, street, city, state, zip)**: Returns income limits for a specific address.
- **GetAllLoanLimits()**: Returns current loan limits for all U.S. counties.
- **GetHistoricalLoanLimits(year)**: Fetches historical loan limits for a specific year.
- **GetCountyLoanLimits(state, county)**: Retrieves loan limits for a specific county.

## Use Cases

### Advanced Loan Underwriting

Enrich loan application files by pulling detailed property data directly into your Coda-based underwriting workflow, verifying property characteristics, and checking sales history.

### Portfolio Analysis & Risk Management

Analyze a portfolio of properties by fetching up-to-date data on each asset, helping to assess risk and identify market trends.

### Mission-Driven Lending Strategy

Use the Mission Score API to identify and prioritize loans that align with your organization's mission to serve low-to-moderate-income borrowers and underserved communities.

### Automated Data Verification

Build workflows in Coda that automatically verify property addresses, check income eligibility, and confirm that loan amounts are within conforming limits, reducing manual data entry and errors.

## Error Handling

- **Authentication Errors**: Ensure your API Key and Secret are correct and that your subscription to the specific API is active in the Fannie Mae Developer Portal.
- **Invalid Input**: Check that addresses are correctly formatted and that all required parameters for formulas are provided.
- **API Rate Limits**: The Fannie Mae Developer APIs have rate limits. If you encounter errors related to too many requests, consider spacing out your formula calls.

## Author

Created by **Rami Isaac**  
GitHub: [github.com/ramiisaac](https://github.com/ramiisaac)

## License

ISC License
