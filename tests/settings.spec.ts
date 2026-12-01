import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

test.describe('Modul 3: Pengujian Fitur Sistem Manajemen & Konfigurasi (TC-SET)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'admin');

    await page.goto('/dashboard/settings');
    await expect(page).toHaveURL(/\/dashboard\/settings/);
    await page.locator('form[data-hydrated="true"]').waitFor({ timeout: 15000 });
  });

  test('TC-SET-01: Pemuatan data aturan aktif dari database PostgreSQL', async ({ page }) => {
    await expect(
      page.getByText('Sistem Manajemen & Konfigurasi Aturan')
    ).toBeVisible();

    const maxLoansInput = page.locator('#f-max-loans');
    const loanDaysInput = page.locator('#f-loan-days');
    const maxExtensionsInput = page.locator('#f-max-ext');
    const extensionDaysInput = page.locator('#f-ext-days');

    await expect(maxLoansInput).toBeVisible();
    await expect(loanDaysInput).toBeVisible();
    await expect(maxExtensionsInput).toBeVisible();
    await expect(extensionDaysInput).toBeVisible();

    const maxLoansVal = await maxLoansInput.inputValue();
    expect(parseInt(maxLoansVal, 10)).toBeGreaterThanOrEqual(1);
  });

  test('TC-SET-02: Penggunaan tombol pintas (Quick Preset Buttons)', async ({ page }) => {
    await page.getByRole('button', { name: '3 Buku' }).click();
    await expect(page.locator('#f-max-loans')).toHaveValue('3');

    await page.getByRole('button', { name: '14 Hari' }).first().click();
    await expect(page.locator('#f-loan-days')).toHaveValue('14');

    await page.getByRole('button', { name: '2x' }).click();
    await expect(page.locator('#f-max-ext')).toHaveValue('2');

    await page.getByRole('button', { name: '+14 Hari' }).click();
    await expect(page.locator('#f-ext-days')).toHaveValue('14');
  });

  test('TC-SET-03: Perhitungan simulasi aturan transaksi sirkulasi', async ({ page }) => {
    await page.getByRole('button', { name: '14 Hari' }).first().click();

    await expect(page.getByText('14 Hari Kalender')).toBeVisible();

    await page.getByRole('button', { name: '3 Buku' }).click();
    await expect(page.getByText('3 Buku / Siswa')).toBeVisible();
  });

  test('TC-SET-04: Pengujian batas nilai minimum (Boundary Value - Lower Limit)', async ({ page }) => {
    const maxLoansInput = page.locator('#f-max-loans');
    await maxLoansInput.click();
    await maxLoansInput.fill('0');

    const saveBtn = page.getByRole('button', { name: /Simpan Perubahan/i });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    await expect(
      page.getByText(/Minimal kuota buku yang dapat dipinjam adalah 1 eksemplar/i)
    ).toBeVisible();
  });

  test('TC-SET-05: Pengujian batas nilai maksimum (Boundary Value - Upper Limit)', async ({ page }) => {
    const loanDaysInput = page.locator('#f-loan-days');
    await loanDaysInput.click();
    await loanDaysInput.fill('65');

    const saveBtn = page.getByRole('button', { name: /Simpan Perubahan/i });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    await expect(
      page.getByText(/Maksimal durasi peminjaman adalah 60 hari/i)
    ).toBeVisible();
  });

  test('TC-SET-06: Deteksi form belum berubah (Dirty State Check)', async ({ page }) => {
    await page.reload();

    const saveBtn = page.locator('button:has-text("Tersimpan"), button:has-text("Simpan Perubahan")');
    await expect(saveBtn).toBeDisabled();
  });

  test('TC-SET-07: Pengujian penyimpanan konfigurasi baru (Batch Upsert Transaction)', async ({ page }) => {
    const maxLoansInput = page.locator('#f-max-loans');
    const currentVal = parseInt(await maxLoansInput.inputValue(), 10) || 2;
    const newVal = currentVal === 3 ? 4 : 3;

    await maxLoansInput.click();
    await maxLoansInput.fill(String(newVal));

    const saveBtn = page.getByRole('button', { name: 'Simpan Perubahan' });
    await expect(saveBtn).toBeEnabled();

    await saveBtn.click();
    await expect(
      page.locator('[data-sonner-toast]').filter({ hasText: /berhasil/i })
    ).toBeVisible();
  });

  test('TC-SET-08: Pembatalan modal pemulihan default (Reset Defaults Dialog)', async ({ page }) => {
    const resetTrigger = page.getByRole('button', { name: 'Kembalikan ke Default' });
    await resetTrigger.click();

    const dialogTitle = page.getByText('Pulihkan Konfigurasi ke Default');
    await expect(dialogTitle).toBeVisible();

    const cancelBtn = page.getByRole('button', { name: 'Batal' });
    await cancelBtn.click();

    await expect(dialogTitle).toBeHidden();
  });

  test('TC-SET-09: Pemulihan aturan sistem ke acuan standar PRD', async ({ page }) => {
    const resetTrigger = page.getByRole('button', { name: 'Kembalikan ke Default' });
    await resetTrigger.click();

    const confirmResetBtn = page.getByRole('button', { name: 'Ya, Pulihkan Default' });
    await confirmResetBtn.click();

    await expect(
      page.locator('[data-sonner-toast]').filter({ hasText: /berhasil/i })
    ).toBeVisible();

    await expect(page.locator('#f-max-loans')).toHaveValue('2');
    await expect(page.locator('#f-loan-days')).toHaveValue('7');
    await expect(page.locator('#f-max-ext')).toHaveValue('1');
    await expect(page.locator('#f-ext-days')).toHaveValue('7');
  });
});
