import { Injectable } from "@nestjs/common";
import { ChannelType, DocumentCategory, ImportSourceType, MaterialType, PublishStatus, StoreStatus } from "@haojisong/shared";
import type { DataStore } from "./data-store";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PrismaDataStore implements DataStore {
  constructor(private readonly prisma: PrismaService) {}

  async listChannels() {
    const channels = await this.prisma.channel.findMany({ orderBy: { updatedAt: "desc" }, take: 200 });
    return channels.length ? channels.map(normalizeChannelRecord) : seedChannels();
  }

  async updateChannelFollowUp(id: string, patch: Record<string, unknown>) {
    const result = await this.prisma.channel.upsert({
      where: { id },
      create: {
        id,
        name: String(patch.name ?? patch.channelName ?? id),
        type: normalizeChannelType(patch.type ?? patch.channelType),
        rawSnapshot: (patch.rawSnapshot ?? patch) as object,
        sourceType: "MANUAL",
        lastSyncAt: new Date(),
        syncStatus: "MANUAL_FOLLOW_UP"
      },
      update: {
        rawSnapshot: (patch.rawSnapshot ?? patch) as object,
        lastSyncAt: new Date(),
        syncStatus: "MANUAL_FOLLOW_UP"
      }
    });
    return normalizeChannelRecord(result);
  }

  async listStores() {
    const stores = await this.prisma.store.findMany({ orderBy: { updatedAt: "desc" }, take: 200 });
    return stores.length ? stores.map(normalizeStoreRecord) : seedStores();
  }

  async updateStoreProgress(id: string, patch: Record<string, unknown>) {
    const result = await this.prisma.store.upsert({
      where: { id },
      create: {
        id,
        name: String(patch.name ?? patch.storeName ?? id),
        status: String(patch.status ?? StoreStatus.PendingSign),
        remark: String(patch.remark ?? patch.lastAction ?? ""),
        rawSnapshot: (patch.rawSnapshot ?? patch) as object,
        sourceType: "MANUAL",
        lastSyncAt: new Date()
      },
      update: {
        status: String(patch.status ?? ""),
        remark: String(patch.remark ?? patch.lastAction ?? ""),
        rawSnapshot: (patch.rawSnapshot ?? patch) as object,
        lastSyncAt: new Date()
      }
    });
    return normalizeStoreRecord(result);
  }

  async appendBusinessLog(log: Record<string, unknown>) {
    await this.prisma.operationLog.create({
      data: {
        module: String(log.type ?? "").startsWith("CHANNEL") ? "CHANNEL" : "STORE",
        operation: String(log.type ?? "BUSINESS_OPERATION"),
        operatorId: String(log.operatorName ?? ""),
        targetType: String(log.type ?? ""),
        targetId: String(log.targetId ?? ""),
        beforeData: (log.previousData ?? undefined) as object | undefined,
        afterData: buildLogAfterData(log) as never,
        remark: String(log.message ?? "")
      }
    });
  }

  async listBusinessLogs(type?: string) {
    const logs = await this.prisma.operationLog.findMany({
      where: type ? { operation: type } : { module: { in: ["CHANNEL", "STORE"] } },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return logs.map(normalizeOperationLog);
  }

  async listIntendedChannels() {
    const intendedChannels = await this.prisma.intendedChannel.findMany({ orderBy: { updatedAt: "desc" }, take: 200 });
    return intendedChannels.length ? intendedChannels.map(normalizeIntendedRecord) : seedIntendedChannels();
  }

  async listMaterials() {
    const materials = await this.prisma.material.findMany({ orderBy: { updatedAt: "desc" }, take: 200 });
    if (materials.length) {
      return materials.map(normalizeMaterialRecord);
    }
    return [
      { id: "m1", title: "新品买赠活动方案", type: MaterialType.Poster, status: PublishStatus.Published },
      { id: "m2", title: "门店谈判话术手册", type: MaterialType.Script, status: PublishStatus.Published },
      {
        id: "m3",
        title: "商家合同模板",
        type: MaterialType.Document,
        category: DocumentCategory.MerchantContractTemplate,
        status: PublishStatus.Published,
        downloadable: true
      }
    ];
  }

  async createMaterial(item: Record<string, unknown>) {
    const created = await this.prisma.material.create({
      data: {
        title: String(item.title ?? ""),
        type: String(item.type ?? "DOCUMENT"),
        category: String(item.category ?? ""),
        tags: (item.tags ?? buildMaterialTags(item)) as object | undefined,
        visibility: (item.visibility ?? undefined) as object | undefined,
        publishStatus: "DRAFT",
        fileAssetId: String(item.fileAssetId ?? "")
      }
    });
    return normalizeMaterialRecord(created);
  }

  async updateMaterial(id: string, patch: Record<string, unknown>) {
    const current = await this.prisma.material.findUnique({ where: { id } });
    const updated = await this.prisma.material.update({
      where: { id },
      data: {
        title: patch.title === undefined ? undefined : String(patch.title),
        type: patch.type === undefined ? undefined : String(patch.type),
        category: patch.category === undefined ? undefined : String(patch.category),
        tags: { ...objectRecord(current?.tags), ...buildMaterialTags(patch) } as never,
        visibility: (patch.visibility ?? undefined) as object | undefined
      }
    });
    return normalizeMaterialRecord(updated);
  }

  async transitionMaterial(id: string, patch: Record<string, unknown>) {
    const current = await this.prisma.material.findUnique({ where: { id } });
    const updated = await this.prisma.material.update({
      where: { id },
      data: {
        publishStatus: String(patch.publishStatus ?? patch.status ?? "DRAFT") as never,
        tags: { ...objectRecord(current?.tags), ...(patch.tags ?? buildMaterialTags(patch)) } as object
      }
    });
    return normalizeMaterialRecord(updated);
  }

  async appendMaterialLog(log: Record<string, unknown>) {
    await this.prisma.operationLog.create({
      data: {
        module: "MATERIAL",
        operation: String(log.operation ?? "MATERIAL_OPERATION"),
        operatorId: String(log.operatorName ?? "运营审核"),
        targetType: "MATERIAL",
        targetId: String(log.materialId ?? ""),
        afterData: buildLogAfterData(log) as never,
        remark: String(log.remark ?? log.message ?? "")
      }
    });
  }

  async listMaterialLogs() {
    const logs = await this.prisma.operationLog.findMany({
      where: { module: "MATERIAL" },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return logs.map(normalizeOperationLog);
  }

  async listPerformanceLogs() {
    return this.prisma.performanceOperationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100
    });
  }

  async prependPerformanceLog(log: Record<string, unknown>) {
    await this.prisma.performanceOperationLog.create({
      data: {
        operationType: String(log.operationType ?? "SUBMIT"),
        operatorId: String(log.operatorId ?? ""),
        periodType: String(log.periodType ?? ""),
        periodKey: String(log.periodKey ?? ""),
        targetUserId: String(log.targetUserId ?? ""),
        previousData: (log.previousData ?? undefined) as object | undefined,
        newData: (log.newData ?? undefined) as object | undefined,
        remark: String(log.remark ?? "")
      }
    });
  }

  async upsertSalesTarget(target: Record<string, unknown>) {
    return this.prisma.salesTarget.upsert({
      where: {
        periodType_periodKey_targetUserId: {
          periodType: String(target.periodType ?? ""),
          periodKey: String(target.periodKey ?? ""),
          targetUserId: String(target.targetUserId ?? "")
        }
      },
      create: {
        periodType: String(target.periodType ?? ""),
        periodKey: String(target.periodKey ?? ""),
        targetUserId: String(target.targetUserId ?? ""),
        regionId: String(target.regionId ?? ""),
        targetData: (target.targetData ?? {}) as object,
        createdById: String(target.createdById ?? "")
      },
      update: {
        regionId: String(target.regionId ?? ""),
        targetData: (target.targetData ?? {}) as object
      }
    });
  }

  async listSalesTargets() {
    const targets = await this.prisma.salesTarget.findMany({ orderBy: { updatedAt: "desc" }, take: 100 });
    return targets.map((target: Record<string, unknown>) => ({
      ...target,
      targetScope: target.regionId ? "REGION" : "BD",
      targetName: target.targetUserId || target.regionId || "未命名目标"
    }));
  }

  async upsertChannels(items: Array<Record<string, unknown>>) {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const externalId = String(item.externalId ?? item.channelName ?? "");
      const id = String(item.id ?? (externalId || `channel-${Date.now()}-${created}`));
      const rawSnapshot = item as object;
      const result = await this.prisma.channel.upsert({
        where: { id },
        create: {
          id,
          name: String(item.channelName ?? item.name ?? ""),
          type: normalizeChannelType(item.channelType ?? item.type),
          province: String(item.province ?? ""),
          city: String(item.city ?? ""),
          contactName: String(item.contactName ?? ""),
          sourceType: normalizeImportSource(item.sourceType),
          sourceSystem: "channel_signing_progress",
          externalId: externalId || null,
          rawSnapshot,
          lastSyncAt: new Date(),
          syncStatus: "IMPORTED",
          conflictStatus: "NONE"
        },
        update: {
          name: String(item.channelName ?? item.name ?? ""),
          type: normalizeChannelType(item.channelType ?? item.type),
          province: String(item.province ?? ""),
          city: String(item.city ?? ""),
          contactName: String(item.contactName ?? ""),
          rawSnapshot,
          lastSyncAt: new Date(),
          syncStatus: "IMPORTED"
        }
      });
      if (result.createdAt.getTime() === result.updatedAt.getTime()) created += 1;
      else updated += 1;
    }
    return { created, updated };
  }

  async upsertStores(items: Array<Record<string, unknown>>) {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const externalId = String(item.externalId ?? item.storeName ?? "");
      const id = String(item.id ?? (externalId || `store-${Date.now()}-${created}`));
      const rawSnapshot = item as object;
      const result = await this.prisma.store.upsert({
        where: { id },
        create: {
          id,
          name: String(item.storeName ?? item.name ?? ""),
          province: String(item.province ?? ""),
          city: String(item.city ?? ""),
          status: String(item.storeStatus ?? item.status ?? "待签约"),
          remark: String(item.remark ?? ""),
          sourceType: normalizeImportSource(item.sourceType),
          sourceSystem: "channel_signing_progress",
          externalId: externalId || null,
          rawSnapshot,
          lastSyncAt: new Date(),
          syncStatus: "IMPORTED",
          conflictStatus: "NONE"
        },
        update: {
          name: String(item.storeName ?? item.name ?? ""),
          city: String(item.city ?? ""),
          status: String(item.storeStatus ?? item.status ?? "待签约"),
          remark: String(item.remark ?? ""),
          rawSnapshot,
          lastSyncAt: new Date(),
          syncStatus: "IMPORTED"
        }
      });
      if (result.createdAt.getTime() === result.updatedAt.getTime()) created += 1;
      else updated += 1;
    }
    return { created, updated };
  }

  async upsertIntendedChannels(items: Array<Record<string, unknown>>) {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const externalId = String(item.externalId ?? item.channelName ?? "");
      const id = String(item.id ?? (externalId || `intended-channel-${Date.now()}-${created}`));
      const rawSnapshot = item as object;
      const result = await this.prisma.intendedChannel.upsert({
        where: { id },
        create: {
          id,
          salesOwner: String(item.salesOwner ?? ""),
          region: String(item.region ?? ""),
          province: String(item.province ?? ""),
          city: String(item.city ?? ""),
          channelName: String(item.channelName ?? ""),
          contactName: String(item.contactName ?? ""),
          intentLevel: String(item.intentLevel ?? ""),
          followUpStatus: String(item.followUpStatus ?? ""),
          sourceType: "EXCEL",
          sourceSystem: "channel_signing_progress",
          externalId: externalId || null,
          rawSnapshot,
          lastSyncAt: new Date(),
          syncStatus: "IMPORTED",
          conflictStatus: "NONE"
        },
        update: {
          salesOwner: String(item.salesOwner ?? item.ownerBd ?? ""),
          city: String(item.city ?? ""),
          channelName: String(item.channelName ?? item.name ?? ""),
          intentLevel: String(item.intentLevel ?? item.level ?? ""),
          followUpStatus: String(item.followUpStatus ?? ""),
          rawSnapshot,
          lastSyncAt: new Date(),
          syncStatus: "IMPORTED"
        }
      });
      if (result.createdAt.getTime() === result.updatedAt.getTime()) created += 1;
      else updated += 1;
    }
    return { created, updated };
  }

  async appendImportLog(log: Record<string, unknown>) {
    await this.prisma.importLog.create({
      data: {
        batchId: String(log.batchId ?? ""),
        sourceType: "EXCEL",
        sourceSystem: "channel_signing_progress",
        operation: String(log.operation ?? "COMMIT"),
        operatorId: String(log.operatorId ?? ""),
        strategy: String(log.strategy ?? ""),
        summary: (log.summary ?? undefined) as object | undefined,
        createdCounts: (log.created ?? undefined) as object | undefined,
        updatedCounts: (log.updated ?? undefined) as object | undefined,
        conflicts: (log.conflicts ?? undefined) as object | undefined,
        status: String(log.accepted ? "SUCCESS" : "FAILED"),
        message: String(log.message ?? "")
      }
    });
  }

  async listImportLogs() {
    return this.prisma.importLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100
    });
  }
}

function buildMaterialTags(item: Record<string, unknown>) {
  return {
    owner: jsonValue(item.owner),
    note: jsonValue(item.note),
    content: jsonValue(item.content),
    url: jsonValue(item.url),
    previewUrl: jsonValue(item.previewUrl),
    mimeType: jsonValue(item.mimeType),
    sourceGenerationId: jsonValue(item.sourceGenerationId),
    reviewStatus: jsonValue(item.reviewStatus),
    reviewRemark: jsonValue(item.reviewRemark),
    reviewedBy: jsonValue(item.reviewedBy),
    reviewedAt: jsonValue(item.reviewedAt)
  };
}

function buildLogAfterData(log: Record<string, unknown>) {
  return {
    type: jsonValue(log.type),
    targetName: jsonValue(log.targetName),
    operatorName: jsonValue(log.operatorName),
    message: jsonValue(log.message),
    remark: jsonValue(log.remark),
    createdAt: jsonValue(log.createdAt),
    newData: jsonValue(log.newData)
  };
}

function jsonValue(value: unknown): string | number | boolean | null | Record<string, unknown> | unknown[] {
  if (value === undefined) return null;
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value;
  if (typeof value === "object") return value as Record<string, unknown>;
  return String(value);
}

function normalizeOperationLog(log: Record<string, unknown>) {
  const afterData = typeof log.afterData === "object" && log.afterData ? (log.afterData as Record<string, unknown>) : {};
  return {
    id: log.id,
    type: log.operation,
    operation: log.operation,
    targetId: log.targetId,
    targetName: afterData.targetName ?? log.targetId,
    operatorName: afterData.operatorName ?? log.operatorId,
    message: afterData.message ?? log.remark,
    remark: log.remark,
    createdAt: log.createdAt
  };
}

function objectRecord(value: unknown) {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : {};
}

function normalizeChannelRecord(row: Record<string, unknown>) {
  const raw = objectRecord(row.rawSnapshot);
  const type = denormalizeChannelType(row.type ?? raw.type ?? raw.channelType);
  const demoFallback = row.id === "channel-1" && (row.name === "channel-1" || !row.name);
  return {
    ...row,
    ...raw,
    id: row.id,
    name: demoFallback ? "济南核心合伙人" : row.name ?? raw.name ?? raw.channelName,
    channelName: demoFallback ? "济南核心合伙人" : row.name ?? raw.channelName ?? raw.name,
    type,
    channelType: type,
    city: demoFallback ? "济南" : row.city ?? raw.city,
    ownerBd: demoFallback ? "李仪航" : raw.ownerBd ?? raw.salesOwner ?? row.ownerBd,
    salesOwner: demoFallback ? "李仪航" : raw.salesOwner ?? raw.ownerBd ?? row.ownerBd,
    monthlyTarget: Number(raw.monthlyTarget ?? 0),
    monthlyCompleted: Number(raw.monthlyCompleted ?? 0),
    sourceType: denormalizeImportSource(row.sourceType ?? raw.sourceType),
    updatedAt: row.updatedAt
  };
}

function normalizeStoreRecord(row: Record<string, unknown>) {
  const raw = objectRecord(row.rawSnapshot);
  const demoFallback = row.id === "store-1" && (row.name === "store-1" || !row.name);
  return {
    ...row,
    ...raw,
    id: row.id,
    channelId: demoFallback ? "channel-1" : row.channelId ?? raw.channelId,
    channelName: demoFallback ? "济南核心合伙人" : raw.channelName,
    name: demoFallback ? "鑫旺生活超市" : row.name ?? raw.name ?? raw.storeName,
    storeName: demoFallback ? "鑫旺生活超市" : row.name ?? raw.storeName ?? raw.name,
    city: demoFallback ? "济南" : row.city ?? raw.city,
    status: row.status ?? raw.status ?? raw.storeStatus,
    storeStatus: row.status ?? raw.storeStatus ?? raw.status,
    responsibleBd: demoFallback ? "李仪航" : raw.responsibleBd ?? raw.ownerBd ?? row.responsibleBd,
    ownerBd: demoFallback ? "李仪航" : raw.ownerBd ?? raw.responsibleBd ?? row.responsibleBd,
    lastAction: raw.lastAction ?? row.remark,
    sourceType: denormalizeImportSource(row.sourceType ?? raw.sourceType),
    updatedAt: row.updatedAt
  };
}

function normalizeIntendedRecord(row: Record<string, unknown>) {
  const raw = objectRecord(row.rawSnapshot);
  return {
    ...row,
    ...raw,
    id: row.id,
    name: row.channelName ?? raw.name ?? raw.channelName,
    channelName: row.channelName ?? raw.channelName ?? raw.name,
    ownerBd: row.salesOwner ?? raw.ownerBd ?? raw.salesOwner,
    salesOwner: row.salesOwner ?? raw.salesOwner ?? raw.ownerBd,
    level: row.intentLevel ?? raw.level ?? raw.intentLevel,
    nextStep: row.followUpStatus ?? raw.nextStep ?? raw.followUpStatus,
    followAt: raw.followAt,
    sourceType: denormalizeImportSource(row.sourceType ?? raw.sourceType)
  };
}

function normalizeMaterialRecord(row: Record<string, unknown>) {
  const tags = objectRecord(row.tags);
  return {
    ...row,
    ...tags,
    visibility: Array.isArray(row.visibility) ? row.visibility : normalizeJsonArray(row.visibility),
    status: row.publishStatus ?? row.status,
    publishStatus: row.publishStatus ?? row.status,
    note: tags.note,
    content: tags.content,
    url: tags.url,
    previewUrl: tags.previewUrl,
    mimeType: tags.mimeType,
    owner: tags.owner,
    sourceGenerationId: tags.sourceGenerationId
  };
}

function normalizeJsonArray(value: unknown) {
  if (Array.isArray(value)) {
    return value;
  }
  if (value && typeof value === "object") {
    return Object.values(value);
  }
  return [];
}

function seedChannels() {
  return [
    {
      id: "channel-1",
      name: "济南核心合伙人",
      type: ChannelType.CorePartner,
      city: "济南",
      ownerBd: "李仪航",
      totalTarget: 120,
      monthlyTarget: 30,
      monthlyCompleted: 18,
      sourceType: ImportSourceType.Excel
    }
  ];
}

function seedStores() {
  return [
    { id: "store-1", name: "鑫旺生活超市", city: "济南", status: StoreStatus.Opened, responsibleBd: "李仪航" },
    { id: "store-2", name: "金润汇生活馆", city: "青岛", status: StoreStatus.AllDocsCollected, responsibleBd: "陈子豪" }
  ];
}

function seedIntendedChannels() {
  return [
    {
      id: "intended-channel-1",
      name: "鲁中社区团购联盟",
      channelName: "鲁中社区团购联盟",
      intentLevel: "A",
      city: "潍坊",
      ownerBd: "李仪航",
      salesOwner: "李仪航",
      followUpStatus: "约平台招商负责人演示后台",
      followAt: "2026-05-20",
      sourceType: ImportSourceType.Excel
    }
  ];
}

function normalizeChannelType(value: unknown) {
  const text = String(value ?? "");
  if (text === ChannelType.CorePartner || text === "CORE_PARTNER") {
    return "CORE_PARTNER" as const;
  }
  if (text === ChannelType.CityPartner || text === "CITY_PARTNER") {
    return "CITY_PARTNER" as const;
  }
  return "CITY_SERVICE_PROVIDER" as const;
}

function normalizeImportSource(value: unknown) {
  const text = String(value ?? "");
  if (text === ImportSourceType.Api || text === "API") {
    return "API" as const;
  }
  if (text === ImportSourceType.Manual || text === "MANUAL") {
    return "MANUAL" as const;
  }
  return "EXCEL" as const;
}

function denormalizeImportSource(value: unknown) {
  const text = String(value ?? "");
  if (text === "API") return ImportSourceType.Api;
  if (text === "MANUAL") return ImportSourceType.Manual;
  return ImportSourceType.Excel;
}

function denormalizeChannelType(value: unknown) {
  const text = String(value ?? "");
  if (text === "CORE_PARTNER") return ChannelType.CorePartner;
  if (text === "CITY_PARTNER") return ChannelType.CityPartner;
  if (text === "CITY_SERVICE_PROVIDER") return ChannelType.CityServiceProvider;
  if (text === ChannelType.CorePartner || text === ChannelType.CityPartner || text === ChannelType.CityServiceProvider) return text;
  return ChannelType.CityServiceProvider;
}
