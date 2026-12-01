import { test, expect } from '@playwright/test';
import { waitForLoginHydration, fillLoginForm, loginAs } from './helpers/auth';

test.describe('Modul 1: Pengujian Fitur Autentikasi (TC-AUTH)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await waitForLoginHydration(page);
  });

  test('TC-AUTH-01: Validasi form login kosong', async ({ page }) => {
    const submitBtn = page.getByRole('button', { name: /Masuk ke Sistem/i });
    await submitBtn.click();

    const usernameError = page.locator('#username-error');
    const passwordError = page.locator('#password-error');

    await expect(usernameError).toBeVisible();
    await expect(usernameError).toContainText('Username atau NIP wajib diisi');

    await expect(passwordError).toBeVisible();
    await expect(passwordError).toContainText('Kata sandi wajib diisi');
  });

  test('TC-AUTH-02: Login dengan username tidak terdaftar', async ({ page }) => {
    await fillLoginForm(page, 'pengguna_asing', 'password123');
    await page.getByRole('button', { name: /Masuk ke Sistem/i }).click();

    await expect(
      page.getByText('Username atau kata sandi tidak sesuai.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC-AUTH-03: Login dengan kata sandi salah', async ({ page }) => {
    await fillLoginForm(page, 'admin', 'passwordsalah');
    await page.getByRole('button', { name: /Masuk ke Sistem/i }).click();

    await expect(
      page.getByText('Username atau kata sandi tidak sesuai.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC-AUTH-04: Login dengan akun berstatus Nonaktif', async ({ page }) => {
    await fillLoginForm(page, 'petugas_nonaktif', 'petugas123');
    await page.getByRole('button', { name: /Masuk ke Sistem/i }).click();

    await expect(
      page.getByText('Akun Anda dinonaktifkan. Silakan hubungi Administrator.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC-AUTH-05: Login berhasil tanpa fitur Remember Me', async ({ page, context }) => {
    await fillLoginForm(page, 'admin', 'admin123');

    const rememberMeInput = page.locator('#rememberMe');
    if (await rememberMeInput.isChecked()) {
      await page.getByText('Ingat sesi di perangkat ini').click();
    }

    await page.getByRole('button', { name: /Masuk ke Sistem/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'simpus_access_token');
    expect(sessionCookie).toBeDefined();
  });

  test('TC-AUTH-06: Login berhasil dengan fitur Remember Me', async ({ page, context }) => {
    await fillLoginForm(page, 'petugas', 'petugas123');

    await page.getByText('Ingat sesi di perangkat ini').click();

    await page.getByRole('button', { name: /Masuk ke Sistem/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    const cookies = await context.cookies();
    const refreshTokenCookie = cookies.find((c) => c.name === 'simpus_refresh_token');
    expect(refreshTokenCookie).toBeDefined();
  });

  test('TC-AUTH-07: Pengujian tombol sembunyikan/tampilkan kata sandi', async ({ page }) => {
    const passwordInput = page.locator('#password');
    await passwordInput.fill('admin123');

    await expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = page.getByRole('button', { name: /Tampilkan kata sandi/i });
    await toggleBtn.click();

    await expect(passwordInput).toHaveAttribute('type', 'text');

    const hideBtn = page.getByRole('button', { name: /Sembunyikan kata sandi/i });
    await hideBtn.click();

    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('TC-AUTH-08: Pembatalan modal logout', async ({ page }) => {
    await loginAs(page, 'admin');

    const logoutBtn = page.locator('button[aria-label="Keluar dari Sistem"]');
    await logoutBtn.click();

    const dialogTitle = page.getByText('Konfirmasi Keluar');
    await expect(dialogTitle).toBeVisible();

    const cancelBtn = page.getByRole('button', { name: 'Batal' });
    await cancelBtn.click();

    await expect(dialogTitle).toBeHidden();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('TC-AUTH-09: Konfirmasi logout dan pencabutan sesi', async ({ page, context }) => {
    await loginAs(page, 'admin');

    const logoutBtn = page.locator('button[aria-label="Keluar dari Sistem"]');
    await logoutBtn.click();

    const confirmLogoutBtn = page.getByRole('button', { name: 'Ya, Keluar' });
    await confirmLogoutBtn.click();

    await expect(page).toHaveURL(/\/login/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});
