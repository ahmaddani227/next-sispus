import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole } from "./generated/prisma/client";

const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

function ymdToUtc(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
}

function getJakartaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function addDaysYmd(ymd: string, days: number): string {
  const dt = ymdToUtc(ymd);
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function main() {
  console.log("Start seed database...\n");

  // 1. Initial System Settings
  const defaultSettings = [
    {
      settingKey: "MAX_ACTIVE_LOANS",
      value: "2",
      description: "Maksimal jumlah buku aktif yang dapat dipinjam siswa",
    },
    {
      settingKey: "DEFAULT_LOAN_DAYS",
      value: "7",
      description: "Durasi default peminjaman dalam hari",
    },
    {
      settingKey: "MAX_LOAN_EXTENSIONS",
      value: "1",
      description: "Maksimal jumlah perpanjangan per buku",
    },
    {
      settingKey: "DEFAULT_EXTENSION_DAYS",
      value: "7",
      description: "Durasi default perpanjangan dalam hari",
    },
  ];

  for (const setting of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { settingKey: setting.settingKey },
      update: {},
      create: setting,
    });
  }
  console.log("System Settings default created.");

  // 2. Data Pengguna (2 Role: ADMIN & PETUGAS)
  const defaultUsers: Array<{
    username: string;
    fullName: string;
    passwordPlain: string;
    role: UserRole;
    roleDescription: string;
    status?: "ACTIVE" | "INACTIVE";
  }> = [
    {
      username: "admin",
      fullName: "Drs. H. Ahmad Dahlan, M.Pd",
      passwordPlain: "admin123",
      role: "ADMIN",
      roleDescription: "Admin / Kepala Perpustakaan",
      status: "ACTIVE",
    },
    {
      username: "petugas",
      fullName: "Ustadzah Siti Rahmawati, S.Pd",
      passwordPlain: "petugas123",
      role: "PETUGAS",
      roleDescription: "Petugas Perpustakaan",
      status: "ACTIVE",
    },
    {
      username: "petugas_nonaktif",
      fullName: "Staf Perpustakaan Nonaktif",
      passwordPlain: "petugas123",
      role: "PETUGAS",
      roleDescription: "Petugas Nonaktif (Testing)",
      status: "INACTIVE",
    },
  ];

  let petugasUserId: string | null = null;
  
  console.log("\n Create test users:");

  for (const user of defaultUsers) {
    const passwordHash = await bcrypt.hash(user.passwordPlain, 10);
    const userStatus = user.status || "ACTIVE";

    const createdOrUpdatedUser = await prisma.user.upsert({
      where: { username: user.username },
      update: {
        fullName: user.fullName,
        role: user.role,
        status: userStatus,
      },
      create: {
        username: user.username,
        passwordHash,
        fullName: user.fullName,
        role: user.role,
        status: userStatus,
      },
    });

    console.log(
      `   ✔ [${createdOrUpdatedUser.role}] ${createdOrUpdatedUser.fullName} (${user.roleDescription})`
    );
  }

  // 3. Classes
  const classSeedData = [
    { name: "VII-A MTs", academicYear: "2026/2027" },
    { name: "VIII-B MTs", academicYear: "2026/2027" },
    { name: "V-A MI", academicYear: "2026/2027" },
    { name: "IX-A MTs", academicYear: "2026/2027" },
  ];

  const classMap = new Map<string, string>();
  for (const c of classSeedData) {
    const cls = await prisma.class.upsert({
      where: {
        name_academicYear: {
          name: c.name,
          academicYear: c.academicYear,
        },
      },
      update: { isActive: true },
      create: {
        name: c.name,
        academicYear: c.academicYear,
        isActive: true,
      },
    });
    classMap.set(c.name, cls.id);
  }
  console.log("Classes seeded.");

  // 4. Students
  const studentSeedData = [
    {
      nis: "202407001",
      fullName: "Ahmad Fauzi Ridwan",
      className: "VII-A MTs",
    },
    {
      nis: "202405014",
      fullName: "Muhammad Zaki",
      className: "V-A MI",
    },
    {
      nis: "202407018",
      fullName: "Fatimah Azzahra",
      className: "VIII-B MTs",
    },
    {
      nis: "202407029",
      fullName: "Rayhan Putra Pratama",
      className: "VIII-B MTs",
    },
    {
      nis: "202407033",
      fullName: "Hasan Basri",
      className: "VII-A MTs",
    },
    {
      nis: "202409005",
      fullName: "Muhammad Faiz Zaki",
      className: "IX-A MTs",
    },
  ];

  const studentMap = new Map<string, string>();
  for (const s of studentSeedData) {
    const stu = await prisma.student.upsert({
      where: { nis: s.nis },
      update: {},
      create: {
        nis: s.nis,
        fullName: s.fullName,
        classId: classMap.get(s.className) ?? null,
        status: "ACTIVE",
      },
    });
    studentMap.set(s.nis, stu.id);
  }
  console.log("Students seeded.");

  // 5. Shelves
  const shelfSeedData = [
    {
      code: "RAK-A1",
      name: "Agama & Fiqih",
      description: "Koleksi fiqih ibadah, aqidah akhlak, dan kajian Islam",
    },
    {
      code: "RAK-B2",
      name: "Tematik & Sains",
      description: "Buku paket tematik MI dan IPA/Matematika MTs",
    },
    {
      code: "RAK-C1",
      name: "Bahasa & Kisah Islami",
      description: "Kamus bahasa Arab/Indonesia dan kisah nabi/rasul",
    },
  ];

  const shelfMap = new Map<string, string>();
  for (const sh of shelfSeedData) {
    const shelf = await prisma.shelf.upsert({
      where: { code: sh.code },
      update: {},
      create: sh,
    });
    shelfMap.set(sh.code, shelf.id);
  }
  console.log("Shelves seeded.");

  // 6. Books & Book Copies (Idempotent berdasarkan copyCode)
  const bookCopySeedData = [
    {
      title: "Fiqih Ibadah Praktis MTs",
      author: "Drs. H. Ahmad Muhaimin",
      edition: "Edisi Revisi Kemenag",
      publicationYear: 2023,
      shelfCode: "RAK-A1",
      copies: ["BC-0182-03", "BC-0182-04"],
    },
    {
      title: "Tematik Terpadu 5B: Udara Bersih",
      author: "Tim Kemendikbud",
      edition: "Kurikulum Merdeka",
      publicationYear: 2022,
      shelfCode: "RAK-B2",
      copies: ["BC-0419-01"],
    },
    {
      title: "Kisah 25 Nabi & Rasul Bergambar",
      author: "Abu Haidar",
      edition: "Cetakan ke-4",
      publicationYear: 2021,
      shelfCode: "RAK-C1",
      copies: ["BC-0211-02"],
    },
    {
      title: "IPA Terpadu MTs Kelas VIII",
      author: "Prof. Dr. Ir. Wahyudi",
      edition: "Edisi ke-3",
      publicationYear: 2022,
      shelfCode: "RAK-B2",
      copies: ["BC-0098-02"],
    },
    {
      title: "Kamus Al-Munawwir Arab-Indonesia",
      author: "KH. Ahmad Warson Munawwir",
      edition: "Edisi ke-3",
      publicationYear: 2020,
      shelfCode: "RAK-C1",
      copies: ["BC-0012-01"],
    },
  ];

  for (const b of bookCopySeedData) {
    const existingBook = await prisma.book.findFirst({
      where: { title: b.title },
      select: { id: true },
    });

    const bookId = existingBook
      ? existingBook.id
      : (
          await prisma.book.create({
            data: {
              title: b.title,
              author: b.author,
              edition: b.edition,
              publicationYear: b.publicationYear,
              shelfId: shelfMap.get(b.shelfCode) ?? null,
            },
            select: { id: true },
          })
        ).id;

    for (const copyCode of b.copies) {
      await prisma.bookCopy.upsert({
        where: { copyCode },
        update: {},
        create: {
          bookId,
          copyCode,
          status: "AVAILABLE",
        },
      });
    }
  }
  console.log("Books and Book Copies seeded.");

  // 7. Initial Sample Loan Transactions (Hanya jika tabel loan_transactions masih kosong)
  const existingLoans = await prisma.loanTransaction.count();
  if (existingLoans === 0 && petugasUserId) {
    const todayYmd = getJakartaToday();
    const stuFatimahId = studentMap.get("202407018");
    const stuRayhanId = studentMap.get("202407029");
    const copyKisah = await prisma.bookCopy.findUnique({
      where: { copyCode: "BC-0211-02" },
    });
    const copyIpa = await prisma.bookCopy.findUnique({
      where: { copyCode: "BC-0098-02" },
    });

    if (
      stuFatimahId &&
      copyKisah &&
      copyKisah.status === "AVAILABLE"
    ) {
      const loanDate = ymdToUtc(addDaysYmd(todayYmd, -5));
      const dueDate = ymdToUtc(addDaysYmd(todayYmd, 2)); // H-2 mendekati tempo
      await prisma.$transaction(async (tx) => {
        await tx.bookCopy.update({
          where: { id: copyKisah.id },
          data: { status: "BORROWED" },
        });
        await tx.loanTransaction.create({
          data: {
            studentId: stuFatimahId,
            processedBy: petugasUserId!,
            loanDate,
            status: "ACTIVE",
            details: {
              create: {
                bookCopyId: copyKisah.id,
                dueDate,
                lateDays: 0,
                status: "BORROWED",
              },
            },
          },
        });
      });
    }

    if (stuRayhanId && copyIpa && copyIpa.status === "AVAILABLE") {
      const loanDate = ymdToUtc(addDaysYmd(todayYmd, -7));
      const dueDate = ymdToUtc(todayYmd); // Jatuh tempo hari ini!
      await prisma.$transaction(async (tx) => {
        await tx.bookCopy.update({
          where: { id: copyIpa.id },
          data: { status: "BORROWED" },
        });
        await tx.loanTransaction.create({
          data: {
            studentId: stuRayhanId,
            processedBy: petugasUserId!,
            loanDate,
            status: "ACTIVE",
            details: {
              create: {
                bookCopyId: copyIpa.id,
                dueDate,
                lateDays: 0,
                status: "BORROWED",
              },
            },
          },
        });
      });
    }
    console.log("Sample active loan transactions seeded.");
  }

  console.log("\nSeeding process completed!");
}

main()
  .catch((e) => {
    console.error("Error on seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
