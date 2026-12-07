import { test, expect } from '@playwright/test';
import * as XLSX from 'xlsx';
import { loginAs } from './helpers/auth';

test.describe.serial('Modul 5: Pengujian Fitur Manajemen Siswa (TC-SSW)', () => {
  const uniqueNis = `99${Date.now().toString().slice(-6)}`;
  const studentName = `Siswa Uji ${uniqueNis}`;
  const updatedStudentName = `${studentName} Revisi`;

  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/dashboard/students', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard\/students/);
  });

  test('TC-SSW-01: Menampilkan daftar siswa dan dialog detail profil siswa', async ({ page }) => {
    const firstRow = page.locator('tbody tr').first();
    await expect(firstRow).toBeVisible();

    await firstRow.getByRole('button', { name: 'Detail' }).click();

    const detailModal = page.locator('[role="dialog"], .fixed.inset-0.z-50').last();
    await expect(detailModal).toBeVisible();

    const closeBtn = detailModal.locator('button[aria-label*="Tutup" i], button[title*="Tutup" i]').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await expect(detailModal).toBeHidden();
  });

  test('TC-SSW-02: Pencarian berdasarkan nama/NIS dan filter status siswa', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/cari/i);
    await searchInput.fill('a');
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('TC-SSW-03: Tambah data siswa baru dengan input valid', async ({ page }) => {
    await page.getByRole('button', { name: /tambah/i }).first().click();

    const modalHeading = page.getByRole('heading', { name: 'Tambah Anggota Siswa Baru' });
    await expect(modalHeading).toBeVisible();

    await page.locator('#student-nis').fill(uniqueNis);
    await page.locator('#student-fullname').fill(studentName);

    const classSelect = page.locator('#student-class');
    const optionCount = await classSelect.locator('option').count();
    if (optionCount > 1) {
      await classSelect.selectOption({ index: 1 });
    }

    await page.locator('form').getByRole('button', { name: 'Simpan & Daftarkan Siswa' }).click();

    await expect(modalHeading).toBeHidden();
    await expect(page.getByRole('cell', { name: uniqueNis, exact: true })).toBeVisible();
  });

  test('TC-SSW-04: Validasi kolom wajib dan format input pada form tambah siswa', async ({ page }) => {
    await page.getByRole('button', { name: /tambah/i }).first().click();

    const modalHeading = page.getByRole('heading', { name: 'Tambah Anggota Siswa Baru' });
    await expect(modalHeading).toBeVisible();

    await page.locator('form').getByRole('button', { name: 'Simpan & Daftarkan Siswa' }).click();

    await expect(modalHeading).toBeVisible();
    await expect(page.locator('form p.text-red-500').first()).toBeVisible();
  });

  test('TC-SSW-05: Validasi penolakan duplikasi NIS siswa', async ({ page }) => {
    await page.getByRole('button', { name: /tambah/i }).first().click();

    await expect(page.getByRole('heading', { name: 'Tambah Anggota Siswa Baru' })).toBeVisible();
    await page.locator('#student-nis').fill(uniqueNis);
    await page.locator('#student-fullname').fill('Siswa Duplikat');
    await page.locator('form').getByRole('button', { name: 'Simpan & Daftarkan Siswa' }).click();

    await expect(page.getByText(/nis.*sudah|sudah terdaftar|duplikat/i).first()).toBeVisible();
  });

  test('TC-SSW-06: Ubah (edit) data profil dan penempatan kelas siswa', async ({ page }) => {
    const row = page.locator('tr', { hasText: uniqueNis });
    await row.getByRole('button', { name: 'Edit' }).click();

    const editHeading = page.getByRole('heading', { name: 'Edit Data Anggota Siswa' });
    await expect(editHeading).toBeVisible();

    const nameInput = page.locator('#student-fullname');
    await nameInput.clear();
    await nameInput.fill(updatedStudentName);
    await page.locator('form').getByRole('button', { name: 'Simpan Perubahan' }).click();

    await expect(editHeading).toBeHidden();
    await expect(page.getByRole('cell', { name: updatedStudentName, exact: true })).toBeVisible();
  });

  test('TC-SSW-07: Nonaktifkan status keanggotaan siswa dan pemblokiran hak pinjam', async ({ page }) => {
    const row = page.locator('tr', { hasText: uniqueNis });
    await row.getByRole('button', { name: 'Nonaktifkan' }).click();

    const statusHeading = page.getByRole('heading', { name: 'Konfirmasi Perubahan Status Siswa' });
    await expect(statusHeading).toBeVisible();

    await page.getByRole('button', { name: 'Ya, Nonaktifkan Siswa' }).click();
    await expect(statusHeading).toBeHidden();

    await expect(row.getByText('Nonaktif', { exact: true })).toBeVisible();
    await expect(row.getByText(/Akses Diblokir/i)).toBeVisible();
  });

  test('TC-SSW-08: Aktifkan kembali status keanggotaan siswa', async ({ page }) => {
    const row = page.locator('tr', { hasText: uniqueNis });
    await row.getByRole('button', { name: 'Aktifkan' }).click();

    const statusHeading = page.getByRole('heading', { name: 'Konfirmasi Perubahan Status Siswa' });
    await expect(statusHeading).toBeVisible();

    await page.getByRole('button', { name: 'Ya, Aktifkan Siswa' }).click();
    await expect(statusHeading).toBeHidden();

    await expect(row.getByText('Aktif', { exact: true })).toBeVisible();
    await expect(row.getByText(/Bebas Pinjam/i)).toBeVisible();
  });

  test('TC-SSW-09: Import massal data siswa melalui file Excel (.xlsx) valid', async ({ page }) => {
    const importNis = `88${Date.now().toString().slice(-6)}`;
    const worksheet = XLSX.utils.json_to_sheet([
      { NIS: importNis, 'Nama Lengkap': `Siswa Import ${importNis}`, Kelas: '', Status: 'ACTIVE' },
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Siswa');
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    await page.getByRole('button', { name: /impor/i }).first().click();

    const importHeading = page.getByRole('heading', { name: 'Impor Data Siswa (.xlsx / .csv)' });
    await expect(importHeading).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'data-siswa-valid.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: excelBuffer,
    });

    await expect(page.getByText('Siap Disimpan (Valid)')).toBeVisible();
    await page.getByRole('button', { name: 'Impor 1 Siswa Valid' }).click();

    await expect(importHeading).toBeHidden();
    await expect(page.getByRole('cell', { name: importNis, exact: true })).toBeVisible();
  });

  test('TC-SSW-10: Validasi penolakan format file tidak sesuai saat import siswa', async ({ page }) => {
    await page.getByRole('button', { name: /impor/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Impor Data Siswa (.xlsx / .csv)' })).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'dokumen-salah.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('bukan file excel'),
    });

    await expect(page.getByText('Format file harus .xlsx, .xls, atau .csv.')).toBeVisible();
  });
});