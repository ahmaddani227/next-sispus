import { Page, expect } from '@playwright/test';

/**
 * Helper untuk menunggu hidrasi form login Next.js selesai secara deterministik.
 */
export async function waitForLoginHydration(page: Page) {
  await page.locator('form[data-hydrated="true"]').waitFor({ timeout: 15000 });
}

/**
 * Helper untuk mengisi form login setelah hidrasi selesai.
 */
export async function fillLoginForm(page: Page, username: string, password?: string) {
  await waitForLoginHydration(page);

  const usernameInput = page.locator('#username');
  await usernameInput.fill(username);
  await expect(usernameInput).toHaveValue(username);

  if (password !== undefined) {
    const passwordInput = page.locator('#password');
    await passwordInput.fill(password);
    await expect(passwordInput).toHaveValue(password);
  }
}

/**
 * Helper untuk login aman dan menunggu redirect dashboard.
 */
export async function loginAs(page: Page, username: string, password?: string) {
  const pwd = password ?? (username === 'admin' ? 'admin123' : 'petugas123');

  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await fillLoginForm(page, username, pwd);

  const submitBtn = page.getByRole('button', { name: /Masuk ke Sistem/i });
  await submitBtn.click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
}
