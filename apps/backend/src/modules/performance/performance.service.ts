import { Inject, Injectable } from "@nestjs/common";
import { DataScope, StoreStatus, UserRoleCode } from "@haojisong/shared";
import type { RequestUser } from "../../common/decorators/current-user.decorator";
import { DATA_STORE } from "../data/data.module";
import type { DataStore } from "../data/data-store";

@Injectable()
export class PerformanceService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async overview(user?: RequestUser) {
    const [rawLogs, rawTargets, rawStores] = await Promise.all([
      this.store.listPerformanceLogs(),
      this.store.listSalesTargets(),
      this.store.listStores()
    ]);
    const logs = rawLogs.filter((item) => !isSmokeRecord(item));
    const targets = rawTargets.filter((item) => !isSmokeRecord(item));
    const stores = rawStores.filter((item) => !isSmokeRecord(item, ["id", "name", "storeName", "externalId"]));
    if (user?.roleCode === UserRoleCode.Channel || user?.dataScope === DataScope.Channel) {
      return this.storeOverview(this.filterStoresForUser(stores, user), 1, []);
    }
    if (user?.roleCode === UserRoleCode.Bd || user?.dataScope === DataScope.Self) {
      const scopedLogs = logs.filter((item) => this.matchesUser(item, user));
      const scopedTargets = targets.filter((item) => this.matchesUser(item, user));
      if (!scopedLogs.length) {
        return this.storeOverview(this.filterStoresForUser(stores, user), 0, []);
      }
      return this.performanceOverview(scopedLogs, scopedTargets);
    }
    return logs.length ? this.performanceOverview(logs, targets) : this.storeOverview(stores, 0, []);
  }

  private performanceOverview(logs: Array<Record<string, unknown>>, targets: Array<Record<string, unknown>>) {
    const submissions = logs.filter((item) => String(item.operationType) === "SUBMIT");
    if (!submissions.length) {
      return {
        monthGoalRate: 0,
        openedStores: 0,
        signedStores: 0,
        signedChannels: 0,
        paybackAmountWan: 0,
        ranking: []
      };
    }
    const monthlySubmissions = this.filterCurrentMonth(submissions);
    const effectiveSubmissions = monthlySubmissions.length ? monthlySubmissions : submissions;
    const totals = sumPerformanceData(effectiveSubmissions);
    const monthlyTargets = targets.filter((item) => String(item.periodType) === "MONTH");
    const targetTotals = sumTargetData(monthlyTargets.length ? monthlyTargets : targets);
    const signedStoreTarget = targetTotals.signedStores || 100;
    return {
      monthGoalRate: Math.min(999, Math.round((totals.signedStores / signedStoreTarget) * 100)),
      openedStores: totals.openedStores,
      signedStores: totals.signedStores,
      signedChannels: totals.signedChannels,
      paybackAmountWan: totals.paybackAmountWan,
      ranking: buildRanking(effectiveSubmissions)
    };
  }

  private storeOverview(stores: Array<Record<string, unknown>>, signedChannels: number, ranking: Array<Record<string, unknown>>) {
    const openedStores = stores.filter((item) => String(item.status) === StoreStatus.Opened || String(item.status) === "已上线").length;
    const signedStores = stores.filter((item) => String(item.status) !== StoreStatus.Suspended && String(item.status) !== "搁置").length;
    return {
      monthGoalRate: signedStores ? Math.min(999, Math.round((openedStores / Math.max(signedStores, 1)) * 100)) : 0,
      openedStores,
      signedStores,
      signedChannels,
      paybackAmountWan: 0,
      ranking
    };
  }

  private filterStoresForUser(stores: Array<Record<string, unknown>>, user?: RequestUser) {
    if (!user || user.dataScope === DataScope.All || user.roleCode === UserRoleCode.SuperAdmin || user.roleCode === UserRoleCode.SalesLeader) {
      return stores;
    }
    if (user.roleCode === UserRoleCode.Channel || user.dataScope === DataScope.Channel) {
      return stores.filter((item) => String(item.channelId ?? "") === String(user.channelId ?? ""));
    }
    if (user.roleCode === UserRoleCode.Bd || user.dataScope === DataScope.Self) {
      const names = this.userAliases(user);
      return stores.filter((item) => names.has(String(item.responsibleBd ?? "")));
    }
    return stores;
  }

  private matchesUser(item: Record<string, unknown>, user?: RequestUser) {
    const aliases = this.userAliases(user);
    return [item.targetUserId, item.operatorId, item.createdById].some((value) => aliases.has(String(value ?? "")));
  }

  private userAliases(user?: RequestUser) {
    return new Set([user?.id, user?.username, user?.displayName].filter(Boolean).map(String));
  }

  private filterCurrentMonth(logs: Array<Record<string, unknown>>) {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return logs.filter((item) => String(item.periodKey ?? "").startsWith(monthKey));
  }

  async submit(dto: {
    periodType: string;
    periodKey: string;
    targetUserId: string;
    data: Record<string, number>;
    remark?: string;
  }) {
    const record = {
      id: `perf-${Date.now()}`,
      operationType: "SUBMIT",
      operatorId: "dev-user",
      targetUserId: dto.targetUserId,
      periodType: dto.periodType,
      periodKey: dto.periodKey,
      previousData: null,
      newData: dto.data,
      remark: dto.remark,
      createdAt: new Date().toISOString()
    };
    await this.store.prependPerformanceLog(record);
    return {
      accepted: true,
      submissionId: record.id,
      effectiveImmediately: true,
      log: record
    };
  }

  async logs() {
    const logs = await this.store.listPerformanceLogs();
    return logs.filter((item) => !isSmokeRecord(item));
  }

  async confirmSubmissions(submissionIds: string[]) {
    const uniqueIds = Array.from(new Set(submissionIds.filter(Boolean)));
    const createdAt = new Date().toISOString();
    await Promise.all(
      uniqueIds.map((submissionId) =>
        this.store.prependPerformanceLog({
          id: `perf-confirm-${submissionId}-${Date.now()}`,
          operationType: "CONFIRM",
          operatorId: "sales-leader",
          targetUserId: "",
          periodType: "",
          periodKey: "",
          previousData: null,
          newData: { submissionId },
          remark: `销售负责人确认填报：${submissionId}`,
          createdAt
        })
      )
    );
    return {
      accepted: true,
      confirmedCount: uniqueIds.length,
      submissionIds: uniqueIds
    };
  }

  async upsertTarget(dto: {
    periodType: string;
    periodKey: string;
    targetUserId?: string;
    regionId?: string;
    targetScope?: string;
    targetName?: string;
    targetData: Record<string, number>;
  }) {
    const targetScope = dto.targetScope ?? (dto.regionId ? "REGION" : "BD");
    const targetName = dto.targetName ?? dto.targetUserId ?? dto.regionId ?? "未命名目标";
    const target = await this.store.upsertSalesTarget({
      ...dto,
      targetScope,
      targetName,
      createdById: "dev-user"
    });
    await this.store.prependPerformanceLog({
      id: `perf-target-${Date.now()}`,
      operationType: "TARGET_UPSERT",
      operatorId: "sales-leader",
      targetUserId: dto.targetUserId ?? "",
      regionId: dto.regionId ?? "",
      targetScope,
      targetName,
      periodType: dto.periodType,
      periodKey: dto.periodKey,
      previousData: null,
      newData: dto.targetData,
      remark: `销售负责人调整${targetScope === "REGION" ? "区域" : "BD"}目标：${targetName}`,
      createdAt: new Date().toISOString()
    });
    return target;
  }

  async targets() {
    return this.store.listSalesTargets();
  }

  async channelProgress() {
    const channels = (await this.store.listChannels()).filter((item) => !isSmokeRecord(item));
    const totals = channels.reduce<ChannelProgressSummary>(
      (summary, item) => {
        const totalTarget = Number(item.totalTarget ?? item.target ?? item.monthlyTarget ?? 0);
        const monthlyTarget = Number(item.monthlyTarget ?? 0);
        const totalCompleted = Number(item.totalCompleted ?? item.completed ?? item.monthlyCompleted ?? 0);
        const monthlyCompleted = Number(item.monthlyCompleted ?? 0);
        summary.totalTarget += totalTarget;
        summary.monthlyTarget += monthlyTarget;
        summary.totalCompleted += totalCompleted;
        summary.monthlyCompleted += monthlyCompleted;
        summary.items.push({
          id: item.id,
          name: item.name ?? item.channelName,
          type: item.type ?? item.channelType,
          ownerBd: item.ownerBd ?? item.salesOwner,
          city: item.city,
          totalTarget,
          monthlyTarget,
          totalCompleted,
          monthlyCompleted,
          totalGap: Math.max(0, totalTarget - totalCompleted),
          monthlyGap: Math.max(0, monthlyTarget - monthlyCompleted)
        });
        return summary;
      },
      { totalTarget: 0, monthlyTarget: 0, totalCompleted: 0, monthlyCompleted: 0, items: [] }
    );
    return {
      ...totals,
      totalGap: Math.max(0, totals.totalTarget - totals.totalCompleted),
      monthlyGap: Math.max(0, totals.monthlyTarget - totals.monthlyCompleted),
      completionRate: totals.totalTarget ? Math.round((totals.totalCompleted / totals.totalTarget) * 100) : 0,
      monthlyCompletionRate: totals.monthlyTarget ? Math.round((totals.monthlyCompleted / totals.monthlyTarget) * 100) : 0
    };
  }
}

function sumPerformanceData(logs: Array<Record<string, unknown>>) {
  return logs.reduce<PerformanceSummary>(
    (summary, item) => {
      const data = objectRecord(item.newData);
      summary.openedStores += Number(data.openedStores ?? 0);
      summary.signedStores += Number(data.signedStores ?? 0);
      summary.signedChannels += Number(data.signedChannels ?? 0);
      summary.paybackAmountWan += Number(data.paybackAmountWan ?? data.amount ?? 0);
      return summary;
    },
    { openedStores: 0, signedStores: 0, signedChannels: 0, paybackAmountWan: 0 }
  );
}

function sumTargetData(targets: Array<Record<string, unknown>>) {
  return targets.reduce<TargetSummary>(
    (summary, item) => {
      const data = objectRecord(item.targetData);
      summary.openedStores += Number(data.openedStores ?? 0);
      summary.signedStores += Number(data.signedStores ?? 0);
      summary.signedChannels += Number(data.signedChannels ?? 0);
      return summary;
    },
    { openedStores: 0, signedStores: 0, signedChannels: 0 }
  );
}

function buildRanking(logs: Array<Record<string, unknown>>) {
  const byUser = new Map<string, ReturnType<typeof emptyRankingRow>>();
  logs.forEach((item) => {
    const name = String(item.targetUserId || item.operatorId || "未命名BD");
    const data = objectRecord(item.newData);
    const row = byUser.get(name) ?? emptyRankingRow(name);
    row.openedStores += Number(data.openedStores ?? 0);
    row.signedStores += Number(data.signedStores ?? 0);
    row.signedChannels += Number(data.signedChannels ?? 0);
    row.amount += Number(data.paybackAmountWan ?? data.amount ?? 0);
    byUser.set(name, row);
  });
  return Array.from(byUser.values())
    .sort((left, right) => right.signedStores - left.signedStores || right.openedStores - left.openedStores)
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

function emptyRankingRow(name: string) {
  return { rank: 0, name, openedStores: 0, signedStores: 0, signedChannels: 0, amount: 0 };
}

function objectRecord(value: unknown) {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : {};
}

function isSmokeRecord(item: Record<string, unknown>, keys?: string[]) {
  if (String(item.operationType ?? "") === "CONFIRM" && /销售负责人确认填报：perf-/.test(String(item.remark ?? ""))) {
    return true;
  }
  const scopedKeys = keys ?? [
    "id",
    "targetUserId",
    "operatorId",
    "createdById",
    "remark",
    "targetName",
    "name",
    "channelName",
    "storeName",
    "externalId"
  ];
  return scopedKeys.some((key) =>
    /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|测试BD|bd-demo|百佳便利店|本周手动填报/i.test(String(item[key] ?? ""))
  );
}

type PerformanceSummary = {
  openedStores: number;
  signedStores: number;
  signedChannels: number;
  paybackAmountWan: number;
};

type TargetSummary = {
  openedStores: number;
  signedStores: number;
  signedChannels: number;
};

type ChannelProgressSummary = {
  totalTarget: number;
  monthlyTarget: number;
  totalCompleted: number;
  monthlyCompleted: number;
  items: Array<Record<string, unknown>>;
};
