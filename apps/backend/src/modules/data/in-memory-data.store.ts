import { Injectable } from "@nestjs/common";
import { ChannelType, DocumentCategory, ImportSourceType, MaterialType, PublishStatus, StoreStatus } from "@haojisong/shared";
import type { DataStore } from "./data-store";

@Injectable()
export class InMemoryDataStore implements DataStore {
  private readonly channels: Array<Record<string, unknown>> = [
    {
      id: "channel-1",
      name: "济南核心合伙人",
      type: ChannelType.CorePartner,
      channelType: ChannelType.CorePartner,
      city: "济南",
      ownerBd: "李仪航",
      totalTarget: 120,
      monthlyTarget: 30,
      monthlyCompleted: 18,
      sourceType: ImportSourceType.Excel
    }
  ];

  private readonly stores: Array<Record<string, unknown>> = [
    { id: "store-1", channelId: "channel-1", channelName: "济南核心合伙人", name: "鑫旺生活超市", city: "济南", status: StoreStatus.Opened, responsibleBd: "李仪航" },
    { id: "store-2", channelId: "channel-2", channelName: "青岛城市服务商", name: "金润汇生活馆", city: "青岛", status: StoreStatus.AllDocsCollected, responsibleBd: "陈子豪" }
  ];

  private readonly intendedChannels: Array<Record<string, unknown>> = [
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

  private readonly materials: Array<Record<string, unknown>> = [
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

  private readonly performanceLogs: Array<Record<string, unknown>> = [];
  private readonly importLogs: Array<Record<string, unknown>> = [];
  private readonly businessLogs: Array<Record<string, unknown>> = [
    {
      id: "business-log-seed",
      type: "STORE_PROGRESS",
      targetName: "鑫旺生活超市",
      operatorName: "李仪航",
      message: "门店已进入开业跟进阶段",
      createdAt: "2026-05-18T10:20:00.000Z"
    }
  ];
  private readonly materialLogs: Array<Record<string, unknown>> = [
    { id: "material-log-seed", operation: "SYNC", message: "渠道素材同步完成，新增商家合同模板 1 个版本", createdAt: "2026-05-18T09:40:00.000Z" }
  ];
  private readonly salesTargets: Array<Record<string, unknown>> = [];

  listChannels() {
    return this.channels;
  }

  updateChannelFollowUp(id: string, patch: Record<string, unknown>) {
    const index = this.channels.findIndex((item) => item.id === id);
    if (index < 0) {
      return { id, accepted: false, message: "渠道不存在" };
    }
    const current = this.channels[index];
    const updated = {
      ...current,
      ...patch,
      monthlyCompleted: Number(patch.monthlyCompleted ?? current.monthlyCompleted ?? 0),
      updatedAt: new Date().toISOString()
    };
    this.channels.splice(index, 1, updated);
    return updated;
  }

  listStores() {
    return this.stores;
  }

  updateStoreProgress(id: string, patch: Record<string, unknown>) {
    const index = this.stores.findIndex((item) => item.id === id);
    if (index < 0) {
      return { id, accepted: false, message: "门店不存在" };
    }
    const updated = {
      ...this.stores[index],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.stores.splice(index, 1, updated);
    return updated;
  }

  appendBusinessLog(log: Record<string, unknown>) {
    this.businessLogs.unshift(log);
  }

  listBusinessLogs(type?: string) {
    if (!type) {
      return this.businessLogs;
    }
    return this.businessLogs.filter((item) => item.type === type);
  }

  listIntendedChannels() {
    return this.intendedChannels;
  }

  listMaterials() {
    return this.materials;
  }

  createMaterial(item: Record<string, unknown>) {
    const material = {
      id: `material-${Date.now()}`,
      publishStatus: "DRAFT",
      status: "DRAFT",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...item
    };
    this.materials.unshift(material);
    return material;
  }

  updateMaterial(id: string, patch: Record<string, unknown>) {
    const index = this.materials.findIndex((item) => item.id === id);
    if (index < 0) {
      return { id, accepted: false, message: "素材不存在" };
    }
    const updated = {
      ...this.materials[index],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.materials.splice(index, 1, updated);
    return updated;
  }

  transitionMaterial(id: string, patch: Record<string, unknown>) {
    const index = this.materials.findIndex((item) => item.id === id);
    if (index < 0) {
      return { id, accepted: false, message: "素材不存在" };
    }
    const updated = {
      ...this.materials[index],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.materials.splice(index, 1, updated);
    return updated;
  }

  appendMaterialLog(log: Record<string, unknown>) {
    this.materialLogs.unshift(log);
  }

  listMaterialLogs() {
    return this.materialLogs;
  }

  listPerformanceLogs() {
    return this.performanceLogs;
  }

  prependPerformanceLog(log: Record<string, unknown>) {
    this.performanceLogs.unshift(log);
  }

  async upsertSalesTarget(target: Record<string, unknown>) {
    const key = `${target.periodType}:${target.periodKey}:${target.targetUserId ?? target.regionId ?? "all"}`;
    const existingIndex = this.salesTargets.findIndex((item) => item.key === key);
    const record = { key, id: key, updatedAt: new Date().toISOString(), ...target };
    if (existingIndex >= 0) {
      this.salesTargets.splice(existingIndex, 1, record);
    } else {
      this.salesTargets.unshift(record);
    }
    return record;
  }

  listSalesTargets() {
    return this.salesTargets;
  }

  async upsertChannels(items: Array<Record<string, unknown>>) {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const id = String(item.id ?? `channel-import-${Date.now()}-${created}`);
      const index = this.channels.findIndex((channel) => channel.id === id);
      const record = { id, ...item, updatedAt: new Date().toISOString() };
      if (index >= 0) {
        this.channels.splice(index, 1, { ...this.channels[index], ...record });
        updated += 1;
      } else {
        this.channels.unshift(record);
        created += 1;
      }
    }
    return { created, updated };
  }

  async upsertStores(items: Array<Record<string, unknown>>) {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const id = String(item.id ?? `store-import-${Date.now()}-${created}`);
      const index = this.stores.findIndex((store) => store.id === id);
      const record = { id, ...item, updatedAt: new Date().toISOString() };
      if (index >= 0) {
        this.stores.splice(index, 1, { ...this.stores[index], ...record });
        updated += 1;
      } else {
        this.stores.unshift(record);
        created += 1;
      }
    }
    return { created, updated };
  }

  async upsertIntendedChannels(items: Array<Record<string, unknown>>) {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const id = String(item.id ?? `intended-channel-import-${Date.now()}-${created}`);
      const record = {
        id,
        name: item.channelName ?? item.name,
        ownerBd: item.salesOwner ?? item.ownerBd,
        nextStep: item.followUpStatus ?? item.nextStep,
        updatedAt: new Date().toISOString(),
        ...item
      };
      const index = this.intendedChannels.findIndex((channel) => channel.id === id);
      if (index >= 0) {
        this.intendedChannels.splice(index, 1, { ...this.intendedChannels[index], ...record });
        updated += 1;
      } else {
        this.intendedChannels.unshift(record);
        created += 1;
      }
    }
    return { created, updated };
  }

  async appendImportLog(log: Record<string, unknown>) {
    this.importLogs.unshift(log);
  }

  listImportLogs() {
    return this.importLogs;
  }
}
