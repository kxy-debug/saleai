import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SyncService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly dataSources: Array<Record<string, unknown>> = [
    {
      id: "ds-channel-progress-api",
      name: "渠道签约进度 API",
      sourceSystem: "channel_progress",
      sourceType: "API",
      endpoint: "",
      enabled: false,
      targetTypes: ["channels", "stores", "intendedChannels"],
      mappingMode: "same_as_excel"
    }
  ];

  private readonly jobs: Array<Record<string, unknown>> = [];

  async listDataSources() {
    const items = await this.prisma.externalDataSource.findMany({ orderBy: { updatedAt: "desc" }, take: 100 });
    return items.length ? items.map(normalizeDataSource) : this.dataSources;
  }

  async createDataSource(input: {
    name: string;
    sourceSystem: string;
    sourceType: string;
    endpoint?: string;
    mappingConfig?: Record<string, unknown>;
    enabled?: boolean;
  }) {
    const item = await this.prisma.externalDataSource.create({
      data: {
        name: input.name,
        sourceSystem: input.sourceSystem,
        sourceType: input.sourceType,
        endpoint: input.endpoint || "",
        mappingConfig: (input.mappingConfig || { mode: "same_as_excel" }) as never,
        enabled: input.enabled ?? true,
        createdById: "admin"
      }
    });
    return normalizeDataSource(item);
  }

  async trigger(dataSourceId: string) {
    const dataSource = await this.prisma.externalDataSource.findUnique({ where: { id: dataSourceId } });
    const fallback = this.dataSources.find((item) => item.id === dataSourceId);
    const source = (dataSource ? normalizeDataSource(dataSource) : fallback) as Record<string, unknown> | undefined;
    const resultSummary = {
      mappingMode: String(source?.mappingMode ?? "same_as_excel"),
      targetTypes: source?.targetTypes ?? ["channels", "stores", "intendedChannels"],
      strategy: "manual_data_priority",
      message: "外部 API 使用与 Excel 相同字段映射；人工修改字段优先，冲突进入冲突清单。"
    };
    const job = await this.prisma.syncJob.create({
      data: {
        dataSourceId,
        sourceSystem: String(source?.sourceSystem ?? "unknown"),
        targetType: "channel_signing_progress",
        status: source?.enabled ? "QUEUED" : "DISABLED",
        requestSnapshot: (source ?? undefined) as never,
        resultSummary: resultSummary as never,
        createdById: "admin"
      }
    });
    return normalizeSyncJob(job);
  }

  async conflicts() {
    const [channels, stores] = await Promise.all([
      this.prisma.channel.findMany({ where: { conflictStatus: { not: null } }, take: 50 }).catch(() => []),
      this.prisma.store.findMany({ where: { conflictStatus: { not: null } }, take: 50 }).catch(() => [])
    ]);
    const mapped = [
      ...channels.map((item) => ({
        id: item.id,
        targetType: "CHANNEL",
        targetName: item.name,
        conflictStatus: item.conflictStatus || "NONE",
        sourceSystem: item.sourceSystem,
        lastSyncAt: item.lastSyncAt
      })),
      ...stores.map((item) => ({
        id: item.id,
        targetType: "STORE",
        targetName: item.name,
        conflictStatus: item.conflictStatus || "NONE",
        sourceSystem: item.sourceSystem,
        lastSyncAt: item.lastSyncAt
      }))
    ];
    return mapped.length
      ? mapped
      : [
          {
            id: "conflict-demo-1",
            targetType: "STORE",
            targetName: "鑫旺生活超市",
            conflictStatus: "NONE",
            sourceSystem: "channel_signing_progress",
            rule: "人工数据优先，外部数据进入 rawSnapshot"
          }
        ];
  }

  async listJobs() {
    const jobs = await this.prisma.syncJob.findMany({ orderBy: { startedAt: "desc" }, take: 100 });
    return jobs.length ? jobs.map(normalizeSyncJob) : this.jobs;
  }
}

function normalizeDataSource(item: Record<string, unknown>) {
  return {
    ...item,
    mappingMode: (item.mappingConfig as { mode?: string } | undefined)?.mode || "same_as_excel",
    targetTypes: (item.mappingConfig as { targetTypes?: string[] } | undefined)?.targetTypes || ["channels", "stores", "intendedChannels"]
  };
}

function normalizeSyncJob(item: Record<string, unknown>) {
  return {
    ...item,
    startedAt: String(item.startedAt ?? "")
  };
}
