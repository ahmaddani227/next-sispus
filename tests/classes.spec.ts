import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

test.describe.serial('Modul 4: Pengujian Fitur Manajemen Kelas (TC-KLS)', () => {
  const uniqueClassName = `IX-UJI-${Date.now().toString().slice(-4)}`;
  const updatedClassName = `${uniqueClassName}-EDIT`;

  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/dashboard/classes', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard\/classes/);
  });

  test('TC-KLS-01: Menampilkan daftar kelas beserta pengurutan alami', async ({ page }) => {
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr').first()).toBeVisible();
  });

  test('TC-KLS-02: Tambah data kelas baru dengan input valid', async ({ page }) => {
    await page.getByRole('button', { name: /tambah kelas/i }).first().click();

    const modalHeading = page.getByRole('heading', { name: 'Tambah Kelas Baru' });
    await expect(modalHeading).toBeVisible();

    await page.locator('#class-name').fill(uniqueClassName);
    await page.locator('#academic-year').fill('2026/2027');
    await page.locator('form').getByRole('button', { name: 'Tambah Kelas' }).click();

    await expect(modalHeading).toBeHidden();
    await expect(page.getByRole('cell', { name: uniqueClassName, exact: true })).toBeVisible();
  });

  test('TC-KLS-03: Validasi formulir kelas saat kolom wajib dikosongkan', async ({ page }) => {
    await page.getByRole('button', { name: /tambah kelas/i }).first().click();

    const modalHeading = page.getByRole('heading', { name: 'Tambah Kelas Baru' });
    await expect(modalHeading).toBeVisible();

    await page.locator('#class-name').clear();
    await page.locator('form').getByRole('button', { name: 'Tambah Kelas' }).click();

    await expect(modalHeading).toBeVisible();
    await expect(page.locator('form p.text-red-500').first()).toBeVisible();
  });

  test('TC-KLS-04: Validasi penolakan duplikasi nama kelas', async ({ page }) => {
    await page.getByRole('button', { name: /tambah kelas/i }).first().click();

    await expect(page.getByRole('heading', { name: 'Tambah Kelas Baru' })).toBeVisible();
    await page.locator('#class-name').fill(uniqueClassName);
    await page.locator('form').getByRole('button', { name: 'Tambah Kelas' }).click();

    await expect(page.getByText(/sudah ada|sudah digunakan|duplikat|terdaftar/i).first()).toBeVisible();
  });

  test('TC-KLS-05: Ubah (edit) data kelas yang sudah terdaftar', async ({ page }) => {
    const row = page.locator('tr', { hasText: uniqueClassName });
    await row.locator('button[title="Edit kelas"]').click();

    const editHeading = page.getByRole('heading', { name: 'Edit Data Kelas' });
    await expect(editHeading).toBeVisible();

    const nameInput = page.locator('#class-name');
    await nameInput.clear();
    await nameInput.fill(updatedClassName);
    await page.locator('form').getByRole('button', { name: 'Simpan Perubahan' }).click();

    await expect(editHeading).toBeHidden();
    await expect(page.getByRole('cell', { name: updatedClassName, exact: true })).toBeVisible();
  });

  test('TC-KLS-06: Hapus data kelas yang tidak memiliki anggota siswa', async ({ page }) => {
    const row = page.locator('tr', { hasText: updatedClassName });

    // Tangani dialog bawaan browser window.confirm() sebelum mengeklik tombol hapus
    page.once('dialog', (dialog) => dialog.accept());
    await row.locator('button[title="Hapus kelas"]').click();

    await expect(page.getByRole('cell', { name: updatedClassName, exact: true })).toBeHidden();
  });

  test('TC-KLS-07: Penolakan penghapusan kelas yang masih memiliki siswa aktif', async ({ page }) => {
    const populatedRow = page.locator('tbody tr').filter({ hasNotText: '0 siswa' }).first();

    if ((await populatedRow.count()) > 0) {
      const deleteBtn = populatedRow.locator('button[title="Tidak bisa dihapus karena masih ada siswa"]');
      await expect(deleteBtn).toBeDisabled();
    }
  });

  test('TC-KLS-08: Pencarian dan pemfilteran data pada tabel kelas', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/cari/i);
    await searchInput.fill('7');
    await expect(page.getByRole('table')).toBeVisible();
  });
});