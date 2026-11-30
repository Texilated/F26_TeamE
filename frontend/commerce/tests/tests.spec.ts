import { test, expect, type Page } from '@playwright/test';

const FIELD = {
  customerName: 'new-customer-name',
  customerEmail: 'new-customer-email',
  customerPhone: 'new-customer-phone',
  loanDate: 'new-loan-date',
  originalAmount: 'new-original-amount',
  annualInterestRate: 'new-interest-rate',
} as const;

type FieldId = (typeof FIELD)[keyof typeof FIELD];
type TestExpectation =
  | { kind: 'accepted'; message: 'Loan created successfully.' }
  | { kind: 'rejected'; message: string };

interface TestCase {
  id: string;
  caseName: string;
  partition: string;
  fieldId: FieldId;
  inputValue: string;
  expectation: TestExpectation;
}

//inputs and outputs for each test case
const cases: TestCase[] = [
  // CASE 1 — Customer Email Address
  { id: 'TC-1-01', caseName: 'Customer Email Address', partition: 'P1 — Valid email format', fieldId: FIELD.customerEmail, inputValue: '__UNIQUE_EMAIL__', expectation: { kind: 'accepted', message: 'Loan created successfully.' } },
  { id: 'TC-1-02', caseName: 'Customer Email Address', partition: 'P2 — Empty email', fieldId: FIELD.customerEmail, inputValue: '', expectation: { kind: 'rejected', message: 'Email address is required.' } },
  { id: 'TC-1-03', caseName: 'Customer Email Address', partition: 'P3 — Invalid email format', fieldId: FIELD.customerEmail, inputValue: 'not-an-email', expectation: { kind: 'rejected', message: 'Please enter a valid email address.' } },

  // CASE 2 — Customer Phone Number
  { id: 'TC-2-01', caseName: 'Customer Phone Number', partition: 'P1 — Non-empty phone number', fieldId: FIELD.customerPhone, inputValue: '(555) 555-0199', expectation: { kind: 'accepted', message: 'Loan created successfully.' } },
  { id: 'TC-2-02', caseName: 'Customer Phone Number', partition: 'P2 — Empty phone number', fieldId: FIELD.customerPhone, inputValue: '', expectation: { kind: 'rejected', message: 'Phone number is required.' } },

  // CASE 3 — Loan Date
  { id: 'TC-3-01', caseName: 'Loan Date', partition: 'P1 — Non-empty date', fieldId: FIELD.loanDate, inputValue: '2026-10-15', expectation: { kind: 'accepted', message: 'Loan created successfully.' } },
  { id: 'TC-3-02', caseName: 'Loan Date', partition: 'P2 — Empty date', fieldId: FIELD.loanDate, inputValue: '', expectation: { kind: 'rejected', message: 'Loan date is required.' } },

  // CASE 4 — Original Loan Amount
  { id: 'TC-4-01', caseName: 'Original Loan Amount', partition: 'P1 — Positive amount greater than $0.00', fieldId: FIELD.originalAmount, inputValue: '25000.00', expectation: { kind: 'accepted', message: 'Loan created successfully.' } },
  { id: 'TC-4-02', caseName: 'Original Loan Amount', partition: 'P2 — Empty amount', fieldId: FIELD.originalAmount, inputValue: '', expectation: { kind: 'rejected', message: 'Original loan amount is required.' } },
  { id: 'TC-4-03', caseName: 'Original Loan Amount', partition: 'P3 — Zero amount', fieldId: FIELD.originalAmount, inputValue: '0', expectation: { kind: 'rejected', message: 'Original amount must be greater than $0.00.' } },
  { id: 'TC-4-04', caseName: 'Original Loan Amount', partition: 'P4 — Negative amount', fieldId: FIELD.originalAmount, inputValue: '-10.00', expectation: { kind: 'rejected', message: 'Original amount must be greater than $0.00.' } },
  { id: 'TC-4-05', caseName: 'Original Loan Amount', partition: 'P5 — Non-numeric amount', fieldId: FIELD.originalAmount, inputValue: 'abc', expectation: { kind: 'rejected', message: 'Original amount must be greater than $0.00.' } },

  // CASE 5 — Annual Interest Rate
  { id: 'TC-5-01', caseName: 'Annual Interest Rate', partition: 'P1 — Rate from 0% through 100%', fieldId: FIELD.annualInterestRate, inputValue: '6.25', expectation: { kind: 'accepted', message: 'Loan created successfully.' } },
  { id: 'TC-5-02', caseName: 'Annual Interest Rate', partition: 'P2 — Empty rate', fieldId: FIELD.annualInterestRate, inputValue: '', expectation: { kind: 'rejected', message: 'Annual interest rate is required.' } },
  { id: 'TC-5-03', caseName: 'Annual Interest Rate', partition: 'P3 — Rate below 0%', fieldId: FIELD.annualInterestRate, inputValue: '-0.01', expectation: { kind: 'rejected', message: 'Interest rate must be between 0.00% and 100.00%.' } },
  { id: 'TC-5-04', caseName: 'Annual Interest Rate', partition: 'P4 — Rate above 100%', fieldId: FIELD.annualInterestRate, inputValue: '100.01', expectation: { kind: 'rejected', message: 'Interest rate must be between 0.00% and 100.00%.' } },
  { id: 'TC-5-05', caseName: 'Annual Interest Rate', partition: 'P5 — Non-numeric rate', fieldId: FIELD.annualInterestRate, inputValue: 'abc', expectation: { kind: 'rejected', message: 'Interest rate must be between 0.00% and 100.00%.' } },
];

const TEST_ENV = (globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
}).process?.env ?? {};

// Constants for test configuration, including the base URL for the application under test and admin credentials for logging in.
const BASE_URL = (TEST_ENV.TEST_BASE_URL ?? 'http://localhost:5173').replace(/\/$/, '');
const ADMIN_USERNAME = TEST_ENV.ADMIN_USERNAME ?? 'admin';
const ADMIN_PASSWORD = TEST_ENV.ADMIN_PASSWORD ?? 'admin123';
const createdLoanIds = new Set<string>();

// Cleanup function to delete any loans created during the test run. This ensures that each test case starts with a clean state and prevents leftover test data from affecting subsequent tests.
async function cleanupCreatedLoans(page: Page): Promise<void> {
  for (const loanId of createdLoanIds) {
    const status = await page.evaluate(async (id) => {
      const response = await fetch(`/api/admin/loans/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      return response.status;
    }, loanId);
    if (status !== 200) {
      throw new Error(`Failed to delete test loan ${loanId}: HTTP ${status}`);
    }
  }
  createdLoanIds.clear();
}

// After each test, clean up any loans that were created during the test run. This ensures that the database remains in a consistent state and prevents leftover test data from affecting subsequent tests.
test.afterEach(async ({ page }) => {
  await cleanupCreatedLoans(page);
});

// Helper function to fill a form field with a specified value. This function locates the input field by its ID and fills it with the provided value.
async function fill(page: Page, fieldId: FieldId, value: string): Promise<void> {
  await page.locator(`#${fieldId}`).fill(value);
}

// Ensure that the admin user is logged in before proceeding with the test. If the user is not logged in, this function will fill in the login form and submit it.
async function ensureAdminIsLoggedIn(page: Page): Promise<void> {
  await page.goto(`${BASE_URL}/admin/loans/new`);

  // The app may redirect unauthenticated users to the admin login screen.
  const loginUsername = page.locator('#admin-username');
  const loginRequired = await loginUsername.waitFor({ state: 'visible', timeout: 5_000 })
    .then(() => true)
    .catch(() => false);
  if (loginRequired) {
    await loginUsername.fill(ADMIN_USERNAME);
    await page.locator('#admin-password').fill(ADMIN_PASSWORD);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/admin\/loans(?:\/new)?$/, { timeout: 10_000 });
  }

  await page.goto(`${BASE_URL}/admin/loans/new`);
  await expect(page.locator(`#${FIELD.customerName}`)).toBeVisible();
}

// Open the "Create Loan" form and fill in all required fields with valid data, except for the field being tested. This function ensures that the form is in a valid state before testing the specific field's input value.
async function openCreateLoanForm(page: Page, uniqueEmail: string): Promise<void> {
  await page.goto(`${BASE_URL}/admin/loans/new`);
  await expect(page.locator(`#${FIELD.customerName}`)).toBeVisible();

  // Keep all non-target fields valid for each equivalence-partition test.
  await fill(page, FIELD.customerName, 'Test Customer');
  await fill(page, FIELD.customerEmail, uniqueEmail);
  await fill(page, FIELD.customerPhone, '(555) 555-0199');
  await fill(page, FIELD.loanDate, '2026-10-15');
  await fill(page, FIELD.originalAmount, '25000.00');
  await fill(page, FIELD.annualInterestRate, '6.25');
}

// Generate a test for each case in the equivalence-partitioning table. Each test will fill in the form with the specified input value for the field being tested and verify that the expected outcome occurs (either acceptance or rejection of the form submission).
for (const testCase of cases) {
  test(`${testCase.id}: ${testCase.caseName} — ${testCase.partition}`, async ({ page }, testInfo) => {
    await ensureAdminIsLoggedIn(page);

    // Unique address for each test run; avoids collisions when accepted cases
    // create records in the database.
    const uniqueEmail = `test-${Date.now()}-${testInfo.workerIndex}-${testInfo.retry}-${testCase.id}@example.com`;
    await openCreateLoanForm(page, uniqueEmail);

    const value = testCase.inputValue === '__UNIQUE_EMAIL__'
      ? uniqueEmail
      : testCase.inputValue;
    await fill(page, testCase.fieldId, value);
    const submitResponse = testCase.expectation.kind === 'accepted'
      ? page.waitForResponse((response) =>
        response.request().method() === 'POST'
        && response.url().endsWith('/api/admin/loans'))
      : null;
    await page.locator('button[type="submit"]').click();

    if (testCase.expectation.kind === 'rejected') {
      await expect(page.locator(`#${testCase.fieldId}-error`))
        .toHaveText(testCase.expectation.message);
      return;
    }

    const response = await submitResponse!;
    if (response.ok()) {
      const created = await response.json() as { id?: string; loanId?: number };
      if (created.id) {
        createdLoanIds.add(created.id);
      } else if (created.loanId) {
        createdLoanIds.add(String(created.loanId));
      }
    }

    await expect(page).toHaveURL(/\/admin\/loans\/[^/]+$/);
    await expect(page.getByText(testCase.expectation.message, { exact: false }))
      .toBeVisible();
  });
}
