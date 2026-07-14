import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ChannelType, StoreStatus } from "@haojisong/shared";
import * as XLSX from "xlsx";
import { DATA_STORE } from "../data/data.module";
import type { DataStore } from "../data/data-store";

const STORE_SHEET = "🔥🔥🔥【门店】门店目标进度表";
const CHANNEL_SHEET = "💥💥💥【渠道】代理商目标";
const INTENT_CHANNEL_SHEET = "💥💥💥意向渠道";

@Injectable()
export class ImportService {
  private readonly batches = new Map<
    string,
    {
      stores: Array<Record<string, unknown>>;
      channels: Array<Record<string, unknown>>;
      intendedChannels: Array<Record<string, unknown>>;
    }
  >();

  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  previewChannelSigningProgress(buffer?: Buffer) {
    if (!buffer?.length) {
      throw new BadRequestException("请上传 Excel 文件");
    }

    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
    const batchId = `import-${Date.now()}`;
    const stores = this.parseSheet(workbook, STORE_SHEET).map((row) => this.mapStore(row)).slice(0, 2000);
    const channels = this.parseSheet(workbook, CHANNEL_SHEET).map((row) => this.mapChannel(row)).slice(0, 2000);
    const intendedChannels = this.parseSheet(workbook, INTENT_CHANNEL_SHEET)
      .map((row) => this.mapIntendedChannel(row))
      .slice(0, 2000);
    this.batches.set(batchId, { stores, channels, intendedChannels });

    return {
      batchId,
      sheets: workbook.SheetNames,
      summary: {
        stores: stores.length,
        channels: channels.length,
        intendedChannels: intendedChannels.length
      },
      stores: stores.slice(0, 20),
      channels: channels.slice(0, 20),
      intendedChannels: intendedChannels.slice(0, 20)
    };
  }

  async commitChannelSigningProgress(dto: { batchId?: string; strategy?: string }) {
    if (!dto.batchId) {
      throw new BadRequestException("缺少导入批次 ID");
    }
    const batch = this.batches.get(dto.batchId);
    if (!batch) {
      throw new NotFoundException("导入批次不存在或已过期，请重新预览");
    }
    const [channels, stores, intendedChannels] = await Promise.all([
      this.store.upsertChannels(batch.channels),
      this.store.upsertStores(batch.stores),
      this.store.upsertIntendedChannels(batch.intendedChannels)
    ]);
    this.batches.delete(dto.batchId);

    const result = {
      batchId: dto.batchId,
      strategy: dto.strategy ?? "manual_review",
      accepted: true,
      created: {
        channels: channels.created,
        stores: stores.created,
        intendedChannels: intendedChannels.created
      },
      updated: {
        channels: channels.updated,
        stores: stores.updated,
        intendedChannels: intendedChannels.updated
      },
      conflicts: [],
      message: "导入已提交，后续可在同步日志中查看结果。"
    };
    await this.store.appendImportLog({
      id: `import-log-${Date.now()}`,
      operation: "COMMIT",
      operatorId: "dev-user",
      ...result,
      createdAt: new Date().toISOString()
    });
    return result;
  }

  async logs() {
    return this.store.listImportLogs();
  }

  private parseSheet(workbook: XLSX.WorkBook, sheetName: string) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      return [];
    }
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  }

  private mapStore(row: Record<string, unknown>) {
    return {
      registeredAt: this.value(row, "登记日期"),
      province: this.value(row, "省份"),
      city: this.value(row, "城市"),
      channelName: this.value(row, "渠道信息"),
      storeName: this.value(row, "门店名称"),
      storeStatus: this.normalizeStoreStatus(this.value(row, "门店状态")),
      setupDocsCompletedAt: this.value(row, "建店收集完成时间"),
      allDocsCompletedAt: this.value(row, "全部资料收集完成时间"),
      responsibleBd: this.value(row, "负责销售"),
      referrer: this.value(row, "推荐人"),
      paymentStatus: this.value(row, "付费情况"),
      remark: this.value(row, "备注"),
      sourceType: "EXCEL",
      conflictStatus: "NONE"
    };
  }

  private mapChannel(row: Record<string, unknown>) {
    const totalTarget = this.numberValue(row, "总目标");
    const monthlyTarget = this.numberValue(row, "5月目标");
    const totalCompleted = this.numberValue(row, "总目标完成");
    const monthlyCompleted = this.numberValue(row, "5月目标完成");
    return {
      date: this.value(row, "日期"),
      salesOwner: this.value(row, "销售负责人"),
      region: this.value(row, "区域"),
      province: this.value(row, "省份"),
      city: this.value(row, "城市"),
      channelName: this.value(row, "渠道信息"),
      channelType: this.normalizeChannelType(this.value(row, "渠道类型")),
      contactName: this.value(row, "渠道对接人"),
      sampleStore: this.value(row, "样板店"),
      started: this.booleanValue(row, "是否启动"),
      signingAmount: this.numberValue(row, "签约金额"),
      totalTarget,
      monthlyTarget,
      totalCompleted,
      monthlyCompleted,
      totalGap: totalTarget - totalCompleted,
      monthlyGap: monthlyTarget - monthlyCompleted,
      needsAuthorizationBoard: this.booleanValue(row, "是否需要授权牌"),
      referrer: this.value(row, "推荐人"),
      sourceType: "EXCEL",
      conflictStatus: "NONE"
    };
  }

  private mapIntendedChannel(row: Record<string, unknown>) {
    return {
      date: this.value(row, "日期"),
      salesOwner: this.value(row, "销售负责人"),
      region: this.value(row, "区域"),
      province: this.value(row, "省份"),
      city: this.value(row, "城市"),
      channelName: this.value(row, "渠道信息"),
      contactName: this.value(row, "渠道对接人"),
      intentLevel: this.value(row, "意向度"),
      followUpStatus: this.value(row, "跟进情况"),
      sourceType: "EXCEL",
      conflictStatus: "NONE"
    };
  }

  private normalizeChannelType(value: string) {
    if (Object.values(ChannelType).includes(value as ChannelType)) {
      return value;
    }
    return ChannelType.CityServiceProvider;
  }

  private normalizeStoreStatus(value: string) {
    if (Object.values(StoreStatus).includes(value as StoreStatus)) {
      return value;
    }
    return StoreStatus.PendingSign;
  }

  private booleanValue(row: Record<string, unknown>, key: string) {
    const value = this.value(row, key);
    return ["是", "已启动", "true", "1"].includes(value);
  }

  private numberValue(row: Record<string, unknown>, key: string) {
    const value = Number(this.value(row, key));
    return Number.isFinite(value) ? value : 0;
  }

  private value(row: Record<string, unknown>, key: string) {
    const value = row[key];
    if (value instanceof Date) {
      return value.toISOString();
    }
    return String(value ?? "").trim();
  }
}
