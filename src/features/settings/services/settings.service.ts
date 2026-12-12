import { prisma } from "@/lib/prisma";
import { DEFAULT_SETTINGS } from "../constants/settings.constants";
import type { SystemSettingsInput } from "../schemas/settings.schema";
import type { SystemSettingRecord, SystemSettingsValues } from "../types/settings.types";

export type SystemSettingsResult = {
  values: SystemSettingsValues;
  records: SystemSettingRecord[];
  lastUpdated: string | null;
};

const SETTING_DESCRIPTIONS: Record<keyof SystemSettingsValues, string> = {
  MAX_ACTIVE_LOANS: "Maksimal jumlah buku aktif yang dapat dipinjam siswa",
  DEFAULT_LOAN_DAYS: "Durasi default peminjaman dalam hari",
  MAX_LOAN_EXTENSIONS: "Maksimal jumlah perpanjangan per buku",
  DEFAULT_EXTENSION_DAYS: "Durasi default perpanjangan dalam hari",
};

function toSettingItems(values: SystemSettingsValues) {
  return (Object.keys(SETTING_DESCRIPTIONS) as Array<keyof SystemSettingsValues>).map((key) => ({
    settingKey: key,
    value: String(values[key]),
    description: SETTING_DESCRIPTIONS[key],
  }));
}

async function batchUpsertSettings(
  items: Array<{ settingKey: string; value: string; description: string }>,
) {
  return prisma.$transaction(
    items.map((item) =>
      prisma.systemSetting.upsert({
        where: { settingKey: item.settingKey },
        update: { value: item.value, description: item.description },
        create: {
          settingKey: item.settingKey,
          value: item.value,
          description: item.description,
        },
      }),
    ),
  );
}

export async function getSystemSettings(): Promise<SystemSettingsResult> {
  const records = await prisma.systemSetting.findMany({
    select: {
      id: true,
      settingKey: true,
      value: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { settingKey: "asc" },
  });

  const map = new Map<string, string>();
  let latestUpdatedAt: Date | null = null;

  for (const record of records) {
    map.set(record.settingKey, record.value);
    if (!latestUpdatedAt || record.updatedAt > latestUpdatedAt) {
      latestUpdatedAt = record.updatedAt;
    }
  }

  const parseSettingInt = (key: keyof SystemSettingsValues, fallback: number): number => {
    const raw = map.get(key);
    if (!raw) return fallback;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const values: SystemSettingsValues = {
    MAX_ACTIVE_LOANS: parseSettingInt("MAX_ACTIVE_LOANS", DEFAULT_SETTINGS.MAX_ACTIVE_LOANS),
    DEFAULT_LOAN_DAYS: parseSettingInt("DEFAULT_LOAN_DAYS", DEFAULT_SETTINGS.DEFAULT_LOAN_DAYS),
    MAX_LOAN_EXTENSIONS: parseSettingInt("MAX_LOAN_EXTENSIONS", DEFAULT_SETTINGS.MAX_LOAN_EXTENSIONS),
    DEFAULT_EXTENSION_DAYS: parseSettingInt(
      "DEFAULT_EXTENSION_DAYS",
      DEFAULT_SETTINGS.DEFAULT_EXTENSION_DAYS,
    ),
  };

  const formattedRecords: SystemSettingRecord[] = records.map((r) => ({
    id: r.id,
    settingKey: r.settingKey,
    value: r.value,
    description: r.description,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return {
    values,
    records: formattedRecords,
    lastUpdated: latestUpdatedAt ? latestUpdatedAt.toISOString() : null,
  };
}

export async function updateSystemSettings(
  input: SystemSettingsInput,
): Promise<SystemSettingsValues> {
  await batchUpsertSettings(toSettingItems(input));
  return input;
}

export async function resetSystemSettings(): Promise<SystemSettingsValues> {
  await batchUpsertSettings(toSettingItems(DEFAULT_SETTINGS));
  return DEFAULT_SETTINGS;
}
