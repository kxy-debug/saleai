import { Inject, Injectable } from "@nestjs/common";
import { DataScope, UserRoleCode } from "@haojisong/shared";
import type { RequestUser } from "../../common/decorators/current-user.decorator";
import { DATA_STORE } from "../data/data.module";
import type { DataStore } from "../data/data-store";
import { cleanRecords, sanitizeSmokeFields } from "../../common/utils/smoke-filter";

@Injectable()
export class ChannelService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async list(user?: RequestUser) {
    const items = this.filterForUser(cleanRecords(await this.store.listChannels()).map(sanitizeSmokeFields), user);
    return {
      items,
      total: items.length,
      page: 1,
      pageSize: 20
    };
  }

  async exportCsv(user?: RequestUser) {
    const items = this.filterForUser(cleanRecords(await this.store.listChannels()).map(sanitizeSmokeFields), user);
    return toCsv(
      ["渠道名称", "渠道类型", "城市", "负责BD", "月目标", "月完成", "来源"],
      items.map((item) => [
        item.name ?? item.channelName ?? "",
        item.type ?? item.channelType ?? "",
        item.city ?? "",
        item.ownerBd ?? item.salesOwner ?? "",
        item.monthlyTarget ?? "",
        item.monthlyCompleted ?? "",
        item.sourceType ?? ""
      ])
    );
  }

  async create(dto: {
    name: string;
    type: string;
    city?: string;
    ownerBd?: string;
    monthlyTarget?: number;
    remark?: string;
  }) {
    const id = `channel-manual-${Date.now()}`;
    await this.store.upsertChannels([
      {
        id,
        name: dto.name,
        channelName: dto.name,
        type: dto.type,
        channelType: dto.type,
        city: dto.city,
        ownerBd: dto.ownerBd,
        salesOwner: dto.ownerBd,
        monthlyTarget: dto.monthlyTarget ?? 0,
        monthlyCompleted: 0,
        sourceType: "MANUAL",
        rawSnapshot: dto,
        remark: dto.remark
      }
    ]);
    const items = await this.store.listChannels();
    return items.find((item) => item.id === id) ?? { id, ...dto, sourceType: "MANUAL" };
  }

  async update(id: string, dto: {
    name: string;
    type: string;
    city?: string;
    ownerBd?: string;
    monthlyTarget?: number;
    remark?: string;
  }) {
    await this.store.upsertChannels([
      {
        id,
        name: dto.name,
        channelName: dto.name,
        type: dto.type,
        channelType: dto.type,
        city: dto.city,
        ownerBd: dto.ownerBd,
        salesOwner: dto.ownerBd,
        monthlyTarget: dto.monthlyTarget ?? 0,
        sourceType: "MANUAL",
        rawSnapshot: dto,
        remark: dto.remark
      }
    ]);
    await this.store.appendBusinessLog({
      id: `channel-edit-${Date.now()}`,
      type: "CHANNEL_EDIT",
      targetId: id,
      targetName: dto.name,
      operatorName: "后台",
      message: "编辑渠道信息",
      newData: dto,
      createdAt: new Date().toISOString()
    });
    const items = await this.store.listChannels();
    return items.find((item) => item.id === id) ?? { id, ...dto, sourceType: "MANUAL" };
  }

  async followUp(id: string, dto: { remark?: string }) {
    const channels = await this.store.listChannels();
    const current = channels.find((item) => item.id === id);
    const completed = Number(current?.monthlyCompleted ?? 0) + 1;
    const updated = await this.store.updateChannelFollowUp(id, {
      name: current?.name ?? current?.channelName,
      channelName: current?.channelName ?? current?.name,
      monthlyCompleted: completed,
      lastAction: dto.remark || "完成一次渠道跟进",
      rawSnapshot: {
        ...(typeof current?.rawSnapshot === "object" && current.rawSnapshot ? current.rawSnapshot : {}),
        lastAction: dto.remark || "完成一次渠道跟进",
        monthlyCompleted: completed
      }
    });
    await this.store.appendBusinessLog({
      id: `channel-log-${Date.now()}`,
      type: "CHANNEL_FOLLOW_UP",
      targetId: id,
      targetName: String(current?.name ?? current?.channelName ?? id),
      operatorName: String(current?.ownerBd ?? current?.salesOwner ?? "后台"),
      message: dto.remark || "完成一次渠道跟进",
      previousData: current,
      newData: updated,
      createdAt: new Date().toISOString()
    });
    return {
      accepted: true,
      message: "渠道跟进已记录",
      channel: updated
    };
  }

  async listIntended(user?: RequestUser) {
    const items = this.filterForUser(cleanRecords(await this.store.listIntendedChannels(), [
      "id",
      "name",
      "channelName",
      "targetName",
      "message",
      "operatorName",
      "batchId",
      "sourceSystem",
      "externalId",
      "nextStep",
      "followUpStatus"
    ]).map(sanitizeSmokeFields), user);
    return {
      items,
      total: items.length,
      page: 1,
      pageSize: 20
    };
  }

  async createIntended(dto: { name: string; city?: string; ownerBd?: string; level?: string; nextStep?: string; followAt?: string }) {
    const id = `intended-channel-manual-${Date.now()}`;
    await this.store.upsertIntendedChannels([
      {
        id,
        name: dto.name,
        channelName: dto.name,
        city: dto.city,
        ownerBd: dto.ownerBd,
        salesOwner: dto.ownerBd,
        intentLevel: dto.level || "B",
        followUpStatus: dto.nextStep || "待跟进",
        nextStep: dto.nextStep || "待跟进",
        followAt: dto.followAt,
        sourceType: "MANUAL"
      }
    ]);
    const items = await this.store.listIntendedChannels();
    return items.find((item) => item.id === id) ?? { id, ...dto, sourceType: "MANUAL" };
  }

  async followUpIntended(id: string, dto: { remark?: string; level?: string; followAt?: string }) {
    const items = await this.store.listIntendedChannels();
    const current = items.find((item) => item.id === id);
    const nextStep = dto.remark || "已记录一次意向跟进";
    await this.store.upsertIntendedChannels([
      {
        ...current,
        id,
        intentLevel: dto.level ?? current?.intentLevel ?? current?.level ?? "B",
        followUpStatus: nextStep,
        nextStep,
        followAt: dto.followAt ?? current?.followAt,
        sourceType: current?.sourceType ?? "MANUAL"
      }
    ]);
    await this.store.appendBusinessLog({
      id: `intended-follow-${Date.now()}`,
      type: "INTENDED_CHANNEL_FOLLOW_UP",
      targetId: id,
      targetName: String(current?.name ?? current?.channelName ?? id),
      operatorName: "后台",
      message: nextStep,
      createdAt: new Date().toISOString()
    });
    const refreshed = await this.store.listIntendedChannels();
    return {
      accepted: true,
      message: "意向渠道跟进已记录",
      intendedChannel: refreshed.find((item) => item.id === id)
    };
  }

  async convertIntended(id: string) {
    const items = await this.store.listIntendedChannels();
    const current = items.find((item) => item.id === id);
    if (!current) {
      return { accepted: false, message: "意向渠道不存在" };
    }
    const channel = await this.create({
      name: String(current.name ?? current.channelName ?? "未命名渠道"),
      type: "城市服务商",
      city: String(current.city ?? ""),
      ownerBd: String(current.ownerBd ?? current.salesOwner ?? ""),
      monthlyTarget: 0,
      remark: "由意向渠道转入签约进度"
    });
    await this.store.appendBusinessLog({
      id: `intended-convert-${Date.now()}`,
      type: "INTENDED_CHANNEL_CONVERT",
      targetId: id,
      targetName: String(current.name ?? current.channelName ?? id),
      operatorName: "后台",
      message: "意向渠道已转为签约渠道",
      newData: channel,
      createdAt: new Date().toISOString()
    });
    return {
      accepted: true,
      message: "已转为签约渠道",
      channel
    };
  }

  async listLogs(user?: RequestUser) {
    const items = cleanRecords(await this.store.listBusinessLogs("CHANNEL_FOLLOW_UP"));
    return this.filterLogsForUser(items, user).slice(0, 100);
  }

  async progressSummary(user?: RequestUser) {
    const [channels, stores] = await Promise.all([
      this.filterForUser(cleanRecords(await this.store.listChannels()), user),
      cleanRecords(await this.store.listStores(), ["id", "name", "storeName", "externalId"])
    ]);
    const scopedStores = user?.roleCode === UserRoleCode.Channel || user?.dataScope === DataScope.Channel
      ? stores.filter((item) => this.matchesChannel(item, user.channelId))
      : user?.roleCode === UserRoleCode.Bd || user?.dataScope === DataScope.Self
        ? stores.filter((item) => this.matchesOwner(item, user.displayName))
        : stores;
    return {
      signedChannels: channels.length,
      openedStores: scopedStores.filter((item) => ["已开业", "已上线"].includes(String(item.status ?? item.storeStatus ?? ""))).length,
      signedStores: scopedStores.filter((item) => String(item.status ?? item.storeStatus ?? "") !== "搁置").length,
      pendingTasks: scopedStores.filter((item) => !["已开业", "已上线", "搁置"].includes(String(item.status ?? item.storeStatus ?? ""))).length
    };
  }

  private filterForUser(items: Array<Record<string, unknown>>, user?: RequestUser) {
    if (!user || user.dataScope === DataScope.All || user.roleCode === UserRoleCode.SuperAdmin || user.roleCode === UserRoleCode.SalesLeader) {
      return items;
    }
    if (user.roleCode === UserRoleCode.Channel || user.dataScope === DataScope.Channel) {
      return items.filter((item) => {
        const id = String(item.id ?? item.channelId ?? "");
        const channelId = String(item.channelId ?? "");
        return Boolean(user.channelId && (id === user.channelId || channelId === user.channelId));
      });
    }
    if (user.roleCode === UserRoleCode.Bd || user.dataScope === DataScope.Self) {
      return items.filter((item) => this.matchesOwner(item, user.displayName));
    }
    return items;
  }

  private filterLogsForUser(items: Array<Record<string, unknown>>, user?: RequestUser) {
    if (!user || user.dataScope === DataScope.All || user.roleCode === UserRoleCode.SuperAdmin || user.roleCode === UserRoleCode.SalesLeader) {
      return items;
    }
    return items.filter((item) => {
      if (user.roleCode === UserRoleCode.Channel || user.dataScope === DataScope.Channel) {
        return String(item.targetId ?? "") === String(user.channelId ?? "");
      }
      return this.matchesOwner(item, user.displayName);
    });
  }

  private matchesOwner(item: Record<string, unknown>, displayName?: string) {
    const owner = String(item.ownerBd ?? item.salesOwner ?? item.responsibleBd ?? item.operatorName ?? "");
    return Boolean(displayName && owner === displayName);
  }

  private matchesChannel(item: Record<string, unknown>, channelId?: string) {
    const id = String(channelId ?? "");
    if (!id) return false;
    const raw = typeof item.rawSnapshot === "object" && item.rawSnapshot ? (item.rawSnapshot as Record<string, unknown>) : {};
    return [item.channelId, raw.channelId].some((value) => String(value ?? "") === id);
  }
}

function toCsv(headers: string[], rows: unknown[][]) {
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

function escapeCsvCell(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}
