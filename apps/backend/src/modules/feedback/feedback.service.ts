import { Inject, Injectable } from "@nestjs/common";
import { DataScope, FeedbackStatus, UserRoleCode } from "@haojisong/shared";
import type { RequestUser } from "../../common/decorators/current-user.decorator";
import { DATA_STORE } from "../data/data.module";
import type { DataStore } from "../data/data-store";
import { cleanRecords, isSmokeRecord } from "../../common/utils/smoke-filter";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService, @Inject(DATA_STORE) private readonly store: DataStore) {}

  private readonly ratings: Array<Record<string, unknown>> = [];
  private readonly faqs: Array<Record<string, unknown>> = [
    {
      id: "faq-seed-1",
      question: "门店物料缺失怎么办？",
      answer: "先在问题反馈提交门店名称和缺失物料，BD 核实后由运营补齐素材或线下物料。",
      sourceFeedbackId: "f1",
      createdAt: "2026-05-18T09:00:00.000Z"
    }
  ];
  private readonly cases: Array<Record<string, unknown>> = [
    {
      id: "case-seed-1",
      type: "STORE_CASE",
      title: "鑫旺生活超市 30 天游稳上线",
      store: "鑫旺生活超市",
      bd: "李仪航",
      summary: "围绕资料收集、培训和上线节奏沉淀的门店案例，可转素材或海报。",
      sourceFeedbackId: "",
      createdAt: "2026-05-18T09:30:00.000Z"
    }
  ];

  async recent(user?: RequestUser) {
    const items = await this.prisma.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
    const normalized = cleanRecords(items.map((item) => normalizeFeedback(item)));
    return this.scopeFeedback(normalized, user);
  }

  async list(user?: RequestUser) {
    const items = await this.prisma.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    const normalized = cleanRecords(items.map((item) => normalizeFeedback(item)));
    const scoped = await this.scopeFeedback(normalized, user);
    return {
      items: scoped,
      total: scoped.length
    };
  }

  private async scopeFeedback(items: Array<Record<string, unknown>>, user?: RequestUser) {
    if (!user || user.dataScope === DataScope.All || user.roleCode === UserRoleCode.SuperAdmin || user.roleCode === UserRoleCode.SalesLeader) {
      return items;
    }
    const stores = cleanRecords(await this.store.listStores(), ["id", "name", "storeName", "externalId"]);
    const scopedStoreNames = new Set(this.scopeStores(stores, user).map((item) => String(item.name ?? item.storeName ?? "")));
    const aliases = new Set([user.id, user.username, user.displayName].filter(Boolean).map(String));
    return items.filter((item) => {
      const storeName = String(item.store ?? "");
      return scopedStoreNames.has(storeName) || aliases.has(String(item.submitter ?? "")) || aliases.has(String(item.owner ?? ""));
    });
  }

  private scopeStores(stores: Array<Record<string, unknown>>, user: RequestUser) {
    if (user.roleCode === UserRoleCode.Channel || user.dataScope === DataScope.Channel) {
      return stores.filter((item) => String(item.channelId ?? "") === String(user.channelId ?? ""));
    }
    if (user.roleCode === UserRoleCode.Bd || user.dataScope === DataScope.Self) {
      const aliases = new Set([user.id, user.username, user.displayName].filter(Boolean).map(String));
      return stores.filter((item) => aliases.has(String(item.responsibleBd ?? "")));
    }
    return stores;
  }

  async logs(id: string) {
    const logs = await this.prisma.operationLog.findMany({
      where: { module: "FEEDBACK", targetId: id },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    return logs.map((item) => ({
      id: item.id,
      operation: item.operation,
      operator: item.operatorId || "后台",
      remark: item.remark || "",
      data: item.afterData,
      createdAt: item.createdAt
    })).filter((item) => !isSmokeRecord(item));
  }

  async create(input: { title: string; store?: string; description?: string }, user?: RequestUser) {
    const item = await this.prisma.feedback.create({
      data: {
        type: "STORE_ISSUE",
        title: input.title,
        description: input.description || "",
        relatedStoreName: input.store || "",
        status: "PENDING",
        createdById: user?.displayName || user?.username || "移动端",
        assignedBdId: user?.roleCode === "BD" ? user.displayName || user.username : "李仪航"
      }
    });
    await this.prisma.operationLog.create({
      data: {
        module: "FEEDBACK",
        operation: "CREATE",
        operatorId: user?.displayName || user?.username || "移动端",
        targetType: "FEEDBACK",
        targetId: item.id,
        afterData: {
          title: input.title,
          store: input.store || "",
          description: input.description || ""
        },
        remark: "提交反馈"
      }
    });
    return normalizeFeedback(item, input.store || "未关联门店");
  }

  async update(id: string, input: { status?: string; assignedBdId?: string; remark?: string }, user?: RequestUser) {
    const item = await this.prisma.feedback.update({
      where: { id },
      data: {
        status: normalizeFeedbackStatus(input.status),
        assignedBdId: input.assignedBdId === undefined ? undefined : input.assignedBdId
      }
    }).catch(async () => {
      return this.prisma.feedback.findUnique({ where: { id } });
    });
    if (input.remark) {
      await this.prisma.operationLog.create({
        data: {
          module: "FEEDBACK",
          operation: String(input.status || "UPDATE"),
          operatorId: user?.displayName || user?.username || "后台",
          targetType: "FEEDBACK",
          targetId: id,
          afterData: {
            assignedBdId: input.assignedBdId ?? null,
            status: input.status ?? null,
            remark: input.remark
          },
          remark: input.remark
        }
      });
    }
    return {
      accepted: Boolean(item),
      message: "反馈状态已更新",
      feedback: item ? normalizeFeedback(item) : { id, status: input.status }
    };
  }

  async rate(id: string, input: { score?: number; comment?: string }, user?: RequestUser) {
    const rating = {
      id: `rating-${Date.now()}`,
      feedbackId: id,
      score: Number(input.score ?? 5),
      comment: input.comment || "",
      rater: user?.displayName || user?.username || "渠道用户",
      createdAt: new Date().toISOString()
    };
    this.ratings.unshift(rating);
    await this.prisma.operationLog.create({
      data: {
        module: "FEEDBACK",
        operation: "RATING",
        operatorId: String(rating.rater),
        targetType: "FEEDBACK",
        targetId: id,
        afterData: rating as never,
        remark: `评分 ${rating.score}`
      }
    });
    return { accepted: true, message: "反馈评分已记录", rating };
  }

  async ratingsList() {
    const logs = await this.prisma.operationLog.findMany({
      where: { module: "FEEDBACK", operation: "RATING" },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    const persisted = logs.map((log) => ({
      id: log.id,
      feedbackId: log.targetId,
      ...(typeof log.afterData === "object" && log.afterData ? (log.afterData as Record<string, unknown>) : {}),
      createdAt: log.createdAt
    }));
    return cleanRecords([...persisted, ...this.ratings]);
  }

  async convertToFaq(id: string, input: { question?: string; answer?: string }) {
    const feedback = await this.prisma.feedback.findUnique({ where: { id } }).catch(() => null);
    const faq = {
      id: `faq-${Date.now()}`,
      question: input.question || feedback?.title || "常见问题",
      answer: input.answer || feedback?.description || "已处理问题，可作为后续标准答复参考。",
      sourceFeedbackId: id,
      createdAt: new Date().toISOString()
    };
    this.faqs.unshift(faq);
    return { accepted: true, message: "已沉淀为 FAQ", faq };
  }

  async listFaqs() {
    return cleanRecords(this.faqs);
  }

  async createCase(input: {
    type?: string;
    title: string;
    store?: string;
    bd?: string;
    summary?: string;
    sourceFeedbackId?: string;
  }) {
    const item = {
      id: `case-${Date.now()}`,
      type: input.type || "STORE_CASE",
      title: input.title,
      store: input.store || "",
      bd: input.bd || "李仪航",
      summary: input.summary || "",
      sourceFeedbackId: input.sourceFeedbackId || "",
      createdAt: new Date().toISOString()
    };
    this.cases.unshift(item);
    return item;
  }

  async listCases() {
    return cleanRecords(this.cases);
  }

  async caseToMaterial(id: string) {
    const item = this.cases.find((caseItem) => caseItem.id === id);
    if (!item) return { accepted: false, message: "案例不存在" };
    const material = await this.store.createMaterial({
      title: String(item.title ?? "案例素材"),
      type: "CASE",
      content: String(item.summary ?? ""),
      owner: String(item.bd ?? "运营中心"),
      note: `由案例中心生成：${String(item.store ?? "")}`,
      visibility: ["ADMIN", "BD", "CHANNEL"],
      sourceGenerationId: String(id)
    });
    return {
      accepted: true,
      message: "已生成案例素材，进入素材中心待审核",
      material,
      materialInput: {
        title: item.title,
        type: "CASE",
        content: item.summary,
        sourceCaseId: id
      }
    };
  }

  async caseToPoster(id: string) {
    const item = this.cases.find((caseItem) => caseItem.id === id);
    if (!item) return { accepted: false, message: "案例不存在" };
    return {
      accepted: true,
      message: "已生成海报输入",
      posterInput: {
        templateId: "poster-store-100",
        title: item.title,
        content: item.summary,
        variables: {
          门店名称: String(item.store || "样板门店"),
          BD姓名: String(item.bd || "李仪航")
        }
      }
    };
  }
}

function normalizeFeedbackStatus(value?: string) {
  const status = String(value || "").toUpperCase();
  if (status === FeedbackStatus.Processing) return FeedbackStatus.Processing;
  if (status === FeedbackStatus.Resolved) return FeedbackStatus.Resolved;
  if (status === FeedbackStatus.Closed) return FeedbackStatus.Closed;
  if (status === FeedbackStatus.Pending) return FeedbackStatus.Pending;
  return undefined;
}

function normalizeFeedback(item: Record<string, unknown>, store = "未关联门店") {
  return {
    id: item.id,
    title: item.title,
    store: item.relatedStoreName || store,
    description: item.description,
    submitter: String(item.createdById || "移动端 BD"),
    owner: String(item.assignedBdId || "李仪航"),
    status: item.status,
    createdAt: item.createdAt
  };
}
