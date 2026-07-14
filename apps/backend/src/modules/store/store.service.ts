import { Inject, Injectable } from "@nestjs/common";
import { DataScope, UserRoleCode } from "@haojisong/shared";
import type { RequestUser } from "../../common/decorators/current-user.decorator";
import { DATA_STORE } from "../data/data.module";
import type { DataStore } from "../data/data-store";
import { cleanRecords, sanitizeSmokeFields } from "../../common/utils/smoke-filter";

@Injectable()
export class StoreService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async list(user?: RequestUser) {
    const items = this.filterForUser(cleanRecords(await this.store.listStores(), ["id", "name", "storeName", "externalId"]).map(sanitizeSmokeFields), user);
    return {
      items,
      total: items.length,
      page: 1,
      pageSize: 20
    };
  }

  async exportCsv(user?: RequestUser) {
    const items = this.filterForUser(cleanRecords(await this.store.listStores(), ["id", "name", "storeName", "externalId"]).map(sanitizeSmokeFields), user);
    return toCsv(
      ["门店名称", "城市", "状态", "负责BD", "最近动作", "来源"],
      items.map((item) => [
        item.name ?? item.storeName ?? "",
        item.city ?? "",
        item.status ?? item.storeStatus ?? "",
        item.ownerBd ?? item.responsibleBd ?? "",
        item.lastAction ?? item.remark ?? "",
        item.sourceType ?? ""
      ])
    );
  }

  async create(dto: { name: string; city?: string; status?: string; responsibleBd?: string; remark?: string }) {
    const id = `store-manual-${Date.now()}`;
    await this.store.upsertStores([
      {
        id,
        name: dto.name,
        storeName: dto.name,
        city: dto.city,
        status: dto.status || "待签约",
        storeStatus: dto.status || "待签约",
        responsibleBd: dto.responsibleBd,
        ownerBd: dto.responsibleBd,
        remark: dto.remark,
        sourceType: "MANUAL",
        rawSnapshot: dto
      }
    ]);
    const items = await this.store.listStores();
    return items.find((item) => item.id === id) ?? { id, ...dto, sourceType: "MANUAL" };
  }

  async createLead(dto: { name: string; city?: string; contact?: string; remark?: string }, user?: RequestUser) {
    const item = await this.create({
      name: dto.name,
      city: dto.city,
      status: "待签约",
      responsibleBd: demoChannelOwner(user?.channelId) || user?.displayName || "李仪航",
      remark: `渠道侧线索：${dto.remark || dto.contact || "待BD跟进"}`
    });
    await this.store.appendBusinessLog({
      id: `store-lead-${Date.now()}`,
      type: "STORE_LEAD_CREATE",
      targetId: String(item.id),
      targetName: dto.name,
      operatorName: String(user?.displayName ?? user?.username ?? "渠道端"),
      message: "渠道侧新增门店线索",
      newData: { ...dto, channelId: user?.channelId },
      createdAt: new Date().toISOString()
    });
    return {
      accepted: true,
      message: "门店线索已提交，等待BD跟进",
      store: item
    };
  }

  async update(id: string, dto: { name: string; city?: string; status?: string; responsibleBd?: string; remark?: string }) {
    await this.store.upsertStores([
      {
        id,
        name: dto.name,
        storeName: dto.name,
        city: dto.city,
        status: dto.status || "待签约",
        storeStatus: dto.status || "待签约",
        responsibleBd: dto.responsibleBd,
        ownerBd: dto.responsibleBd,
        remark: dto.remark,
        sourceType: "MANUAL",
        rawSnapshot: dto
      }
    ]);
    await this.store.appendBusinessLog({
      id: `store-edit-${Date.now()}`,
      type: "STORE_EDIT",
      targetId: id,
      targetName: dto.name,
      operatorName: "后台",
      message: "编辑门店信息",
      newData: dto,
      createdAt: new Date().toISOString()
    });
    const items = await this.store.listStores();
    return items.find((item) => item.id === id) ?? { id, ...dto, sourceType: "MANUAL" };
  }

  async updateProgress(id: string, dto: { status: string; remark?: string }, user?: RequestUser) {
    const stores = await this.store.listStores();
    const current = stores.find((item) => item.id === id);
    const updated = await this.store.updateStoreProgress(id, {
      name: current?.name ?? current?.storeName,
      storeName: current?.storeName ?? current?.name,
      status: dto.status,
      remark: dto.remark || `进度更新为：${dto.status}`,
      lastAction: dto.remark || `进度更新为：${dto.status}`
    });
    await this.store.appendBusinessLog({
      id: `store-log-${Date.now()}`,
      type: "STORE_PROGRESS",
      targetId: id,
      targetName: String(current?.name ?? current?.storeName ?? id),
      operatorName: String(user?.displayName ?? current?.responsibleBd ?? current?.ownerBd ?? "后台"),
      message: dto.remark || `进度更新为：${dto.status}`,
      previousData: current,
      newData: updated,
      createdAt: new Date().toISOString()
    });
    return {
      accepted: true,
      message: "门店进度已更新",
      store: updated
    };
  }

  async listLogs(user?: RequestUser) {
    const items = cleanRecords(await this.store.listBusinessLogs("STORE_PROGRESS"));
    return this.filterLogsForUser(items, user).slice(0, 100);
  }

  async checklist(id: string, user?: RequestUser) {
    const stores = this.filterForUser(cleanRecords(await this.store.listStores(), ["id", "name", "storeName", "externalId"]).map(sanitizeSmokeFields), user);
    const item = stores.find((store) => store.id === id);
    const status = String(item?.status ?? item?.storeStatus ?? "待签约");
    const order = ["待签约", "收集建店资料", "收集商品资料", "资料全部收集", "已开业"].indexOf(status);
    const progressIndex = Math.max(0, order);
    return {
      storeId: id,
      storeName: item?.name ?? item?.storeName ?? id,
      status,
      items: [
        checklistItem("contract", "合同确认", progressIndex >= 1, "确认商家合同模板和签约信息"),
        checklistItem("setup_docs", "建店资料", progressIndex >= 1, "营业执照、门头、联系人和平台基础资料"),
        checklistItem("storefront_photo", "门头照片", progressIndex >= 1, "门头、收银台、货架等基础照片"),
        checklistItem("platform_setup", "平台配置", progressIndex >= 2, "门店账号、配送范围和基础配置"),
        checklistItem("product_setup", "商品资料", progressIndex >= 2, "商品表、价格、库存和爆品资料"),
        checklistItem("training", "培训完成", progressIndex >= 3, "老板和店员完成上线前培训"),
        checklistItem("opening", "上线开业", progressIndex >= 4, "门店正式上线并进入运营跟进")
      ]
    };
  }

  private filterForUser(items: Array<Record<string, unknown>>, user?: RequestUser) {
    if (!user || user.dataScope === DataScope.All || user.roleCode === UserRoleCode.SuperAdmin || user.roleCode === UserRoleCode.SalesLeader) {
      return items;
    }
    if (user.roleCode === UserRoleCode.Channel || user.dataScope === DataScope.Channel) {
      const directItems = items.filter((item) => this.matchesChannel(item, user.channelId));
      if (directItems.length) {
        return directItems;
      }
      const fallbackOwner = demoChannelOwner(user.channelId);
      return fallbackOwner ? items.filter((item) => this.matchesOwner(item, fallbackOwner)) : directItems;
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
    return items.filter((item) => this.matchesOwner(item, user.displayName));
  }

  private matchesOwner(item: Record<string, unknown>, displayName?: string) {
    const owner = String(item.responsibleBd ?? item.ownerBd ?? item.operatorName ?? "");
    return Boolean(displayName && owner === displayName);
  }

  private matchesChannel(item: Record<string, unknown>, channelId?: string) {
    const id = String(channelId ?? "");
    if (!id) return false;
    const raw = typeof item.rawSnapshot === "object" && item.rawSnapshot ? (item.rawSnapshot as Record<string, unknown>) : {};
    return [item.channelId, raw.channelId].some((value) => String(value ?? "") === id);
  }
}

function demoChannelOwner(channelId?: string) {
  return channelId === "channel-1" ? "李仪航" : "";
}

function checklistItem(key: string, label: string, done: boolean, description: string) {
  return {
    key,
    label,
    done,
    description,
    status: done ? "DONE" : "TODO"
  };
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
