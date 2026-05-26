import { test, expect } from '@playwright/test';

const uid = () => Date.now().toString(36);

test('register, manage members, update preferences and verify table', async ({ page }) => {
  const id = uid();
  const admin = {
    firstName: 'Alice',
    lastName: 'Zimmer',
    email: `alice.${id}@example.com`,
    org: `Org ${id}`,
    password: 'password123',
  };
  const member = {
    firstName: 'Bob',
    lastName: 'Adams',
    email: `bob.${id}@example.com`,
    password: 'password123',
  };

  // ── 1. Register admin ────────────────────────────────────────────────────
  await page.goto('/register');
  await page.getByLabel('First name').fill(admin.firstName);
  await page.getByLabel('Last name').fill(admin.lastName);
  await page.getByLabel('Email').fill(admin.email);
  await page.getByLabel('Organization name').fill(admin.org);
  await page.getByLabel('Password').fill(admin.password);
  await page.getByRole('button', { name: 'Register' }).click();

  await expect(page).toHaveURL('/members');

  // ── 2. Admin is visible in the members list ──────────────────────────────
  const adminRow = page.getByRole('row', { name: new RegExp(admin.firstName) });
  await expect(adminRow).toBeVisible();
  await expect(adminRow).toContainText('admin');

  // ── 3. Add a member via the add-user form ────────────────────────────────
  await page.getByLabel('First name').fill(member.firstName);
  await page.getByLabel('Last name').fill(member.lastName);
  await page.getByLabel('Email').fill(member.email);
  await page.getByLabel('Password').fill(member.password);
  await page.getByLabel('Role').selectOption('member');
  await page.getByRole('button', { name: 'Add user' }).click();

  // New member appears without page reload
  const memberRow = page.getByRole('row', { name: new RegExp(member.firstName) });
  await expect(memberRow).toBeVisible();
  await expect(memberRow).toContainText('member');

  // ── 4. Edit preferences ──────────────────────────────────────────────────
  await page.getByRole('link', { name: 'Preferences' }).click();

  // Switch theme to dark
  await page.getByRole('radio', { name: 'Dark' }).click();

  // Set default sort to Last Name
  await page.getByLabel('Default sort').selectOption('lastName');

  // Hide the Role column
  await page.getByRole('checkbox', { name: 'Role' }).uncheck();

  await page.getByRole('button', { name: 'Save' }).click();

  // Last saved at updates after save
  await expect(page.getByText(/Last saved at/)).toBeVisible();

  // Dark theme applied to document
  await expect(page.locator('html')).toHaveClass(/dark/);

  // ── 5. Navigate back to members and verify preference effects ────────────
  await page.getByRole('link', { name: 'Members' }).click();
  await expect(page).toHaveURL('/members');

  // Role column should no longer be visible
  await expect(page.getByRole('columnheader', { name: 'Role' })).not.toBeVisible();

  // Table is sorted by last name — Adams (Bob) sorts before Zimmer (Alice)
  const firstDataRow = page.locator('tbody tr').first();
  await expect(firstDataRow).toContainText(member.lastName);
});
