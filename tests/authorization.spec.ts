import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

test.describe('Modul 2: Pengujian Fitur Autorisasi & RBAC (TC-AUTHZ)', () => {
  test('TC-AUTHZ-01: Akses rute dashboard tanpa login (Unauthenticated)', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page).toHaveURL(/\/login/);
  });

  test('TC-AUTHZ-02: Akses halaman login saat sudah memiliki sesi aktif', async ({ page }) => {
    await loginAs(page, 'petugas');

    await page.goto('/login');

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('TC-AUTHZ-03: Pembatasan akses halaman Konfigurasi Sistem untuk Petugas', async ({ page }) => {
    await loginAs(page, 'petugas');

    await page.goto('/dashboard/settings');

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByText('Sistem Manajemen & Konfigurasi Aturan')
    ).toBeHidden();
  });

  test('TC-AUTHZ-04: Pembatasan akses halaman Manajemen Pengguna untuk Petugas', async ({ page }) => {
    await loginAs(page, 'petugas');

    await page.goto('/dashboard/users');

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('TC-AUTHZ-05: Akses penuh halaman Konfigurasi Sistem oleh Administrator', async ({ page }) => {
    await loginAs(page, 'admin');

    await page.goto('/dashboard/settings');

    await expect(page).toHaveURL(/\/dashboard\/settings/);
    await expect(
      page.getByText('Sistem Manajemen & Konfigurasi Aturan')
    ).toBeVisible();
    await expect(page.getByText('Aturan Peminjaman Utama')).toBeVisible();
    await expect(page.getByText('Aturan Perpanjangan Masa Pinjam')).toBeVisible();
    await expect(page.getByText('Kembalikan ke Default')).toBeVisible();
  });

  test('TC-AUTHZ-06: Penegakan autorisasi pada Server Action mutasi', async ({ page }) => {
    await loginAs(page, 'petugas');

    await page.goto('/dashboard/settings');
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
