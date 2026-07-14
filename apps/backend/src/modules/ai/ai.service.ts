import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { MaterialType, ReviewStatus } from "@haojisong/shared";
import { isSmokeRecord } from "../../common/utils/smoke-filter";
import { MaterialService } from "../material/material.service";
import { PrismaService } from "../prisma/prisma.service";

export type ContentType = "朋友圈文案" | "海报文案" | "视频脚本" | "私聊话术" | "群发文案" | "案例包装文案";

export interface GenerateInput {
  scenario: string;
  prompt: string;
  targetAudience?: string;
  contentType?: ContentType;
  templateId?: string;
  posterTemplateId?: string;
  variables?: Record<string, string>;
}

export interface AiGenerationRecord {
  id: string;
  scenario: string;
  targetAudience: string;
  contentType: ContentType;
  templateId?: string;
  posterTemplateId?: string;
  prompt: string;
  variables: Record<string, string>;
  output: string;
  outputSource: "model" | "template";
  model: string;
  provider: string;
  errorMessage?: string;
  reviewStatus: ReviewStatus;
  reviewMode: "AUTO" | "FIRST_REVIEW";
  risk: ReturnType<AiService["riskCheck"]>;
  createdAt: string;
}

@Injectable()
export class AiService implements OnModuleInit, OnModuleDestroy {
  constructor(private readonly materials: MaterialService, private readonly prisma: PrismaService) {}

  private config = {
    autoReview: false,
    firstReviewRequired: true,
    provider: process.env.AI_PROVIDER || "openai",
    model: process.env.AI_MODEL || process.env.OPENAI_MODEL || "gpt-4.1-mini",
    baseUrl: process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    temperature: Number(process.env.AI_TEMPERATURE || 0.7),
    maxTokens: Number(process.env.AI_MAX_TOKENS || 900),
    scheduledAutoGenerate: process.env.AI_SCHEDULED_AUTO_GENERATE !== "false"
  };
  private scheduleTimer?: NodeJS.Timeout;
  private readonly forbiddenWords = ["绝对赚钱", "稳赚不赔", "官方唯一", "保本", "零投入高回报"];
  private readonly promptTemplates = [
    {
      id: "prompt-visit-script",
      name: "BD 首次拜访话术",
      scenario: "拓店拜访",
      targetAudience: "门店老板",
      contentType: "私聊话术",
      requiredFields: ["门店类型", "所在区域", "老板关注点"],
      prompt:
        "围绕门店老板最关心的起店周期、配合动作和低风险试运营，生成一段可直接发送的首次拜访话术。"
    },
    {
      id: "prompt-store-case-poster",
      name: "门店上线案例海报",
      scenario: "门店案例",
      targetAudience: "潜在门店",
      contentType: "海报文案",
      requiredFields: ["门店名称", "上线周期", "订单亮点", "BD姓名"],
      prompt: "基于真实门店上线过程，生成一版强调可复制增长样板的海报标题、副标题和三条卖点。"
    },
    {
      id: "prompt-channel-recruit",
      name: "渠道招商朋友圈",
      scenario: "招商获客",
      targetAudience: "渠道代理商",
      contentType: "朋友圈文案",
      requiredFields: ["城市", "资源类型", "合作优势"],
      prompt: "生成一条适合招商经理发布的朋友圈文案，突出资源复用、总部赋能和案例支撑。"
    },
    {
      id: "prompt-video-script",
      name: "门店案例短视频脚本",
      scenario: "案例包装",
      targetAudience: "BD / 渠道",
      contentType: "视频脚本",
      requiredFields: ["门店名称", "上线周期", "老板反馈", "镜头素材"],
      prompt: "生成一条 30 秒短视频脚本，包含开场钩子、门店变化、BD 动作和结尾引导。"
    },
    {
      id: "prompt-private-chat",
      name: "老板私聊跟进",
      scenario: "私聊转化",
      targetAudience: "门店老板",
      contentType: "私聊话术",
      requiredFields: ["老板关注点", "门店类型", "下一步动作"],
      prompt: "生成一段私聊跟进话术，语气自然，推动老板确认资料或约下一次沟通。"
    },
    {
      id: "prompt-weekly-material",
      name: "每周群发素材",
      scenario: "定时生成",
      targetAudience: "BD / 渠道",
      contentType: "群发文案",
      requiredFields: ["本周主题", "主推素材", "行动目标"],
      prompt: "生成一段周一群发内容，告诉 BD 和渠道今天发什么、怎么跟老板说、下一步做什么。"
    }
  ] as const;
  private readonly scheduledTasks: Array<{
    id: string;
    name: string;
    periodType: "WEEK" | "MONTH";
    templateId: string;
    targetAudience: string;
    contentType: ContentType;
    variables: Record<string, string>;
    status: string;
    lastRunAt?: string;
    lastRunKey?: string;
    nextRunAt?: string;
    runCount: number;
  }> = [
    {
      id: "schedule-weekly-moments",
      name: "每周一朋友圈文案",
      periodType: "WEEK",
      templateId: "prompt-channel-recruit",
      targetAudience: "招商经理 / BD",
      contentType: "朋友圈文案",
      variables: { 城市: "济南", 资源类型: "社区便利店资源", 合作优势: "总部素材、培训和案例支撑" },
      status: "ACTIVE",
      runCount: 0
    },
    {
      id: "schedule-monthly-case",
      name: "每月案例包装文案",
      periodType: "MONTH",
      templateId: "prompt-store-case-poster",
      targetAudience: "渠道代理商",
      contentType: "案例包装文案",
      variables: { 门店名称: "请填写真实门店", 上线周期: "请填写实际上线周期", 订单亮点: "请填写真实订单亮点", BD姓名: "请填写BD姓名" },
      status: "ACTIVE",
      runCount: 0
    }
  ];
  private generations: AiGenerationRecord[] = [];

  async onModuleInit() {
    await this.loadPersistedConfig();
    this.refreshScheduledTaskNextRun();
    this.scheduleTimer = setInterval(() => {
      if (this.config.scheduledAutoGenerate) {
        void this.runDueScheduledTasks();
      }
    }, Number(process.env.AI_SCHEDULE_CHECK_MS || 60 * 60 * 1000));
  }

  onModuleDestroy() {
    if (this.scheduleTimer) {
      clearInterval(this.scheduleTimer);
    }
  }

  getConfig() {
    return {
      provider: this.config.provider,
      model: this.config.model,
      baseUrl: this.baseUrl(),
      temperature: this.config.temperature,
      maxTokens: this.config.maxTokens,
      liveEnabled: Boolean(this.apiKey()),
      autoReview: this.config.autoReview,
      firstReviewRequired: this.config.firstReviewRequired,
      scheduledAutoGenerate: this.config.scheduledAutoGenerate,
      templateFallback: true,
      reviewFlow: this.config.autoReview ? "AUTO_REVIEW_WHEN_RISK_PASSED" : "FIRST_REVIEW_REQUIRED"
    };
  }

  listPromptTemplates() {
    return this.promptTemplates;
  }

  async listGenerations() {
    const records = await this.prisma.aiGeneration.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
    const persisted = cleanAiGenerations(records.map(normalizeAiGeneration));
    const memory = cleanAiGenerations(this.generations);
    return persisted.length ? persisted : memory;
  }

  listScheduledTasks() {
    this.refreshScheduledTaskNextRun();
    return this.scheduledTasks;
  }

  async getGeneration(id: string) {
    const record = await this.prisma.aiGeneration.findUnique({ where: { id } });
    const generation = record ? normalizeAiGeneration(record) : this.generations.find((item) => item.id === id);
    return generation && !isSmokeAiGeneration(generation) ? generation : undefined;
  }

  async generateBrief(input: GenerateInput) {
    const record = await this.buildGenerationRecord(input);
    await this.persistGeneration(record);
    this.generations = [record, ...this.generations].slice(0, 50);
    return record;
  }

  async runScheduledTask(id: string) {
    const task = this.scheduledTasks.find((item) => item.id === id);
    if (!task) {
      return { accepted: false, message: "定时任务不存在" };
    }
    const generation = await this.generateBrief({
      scenario: "定时生成",
      prompt: `${task.name}：按${task.periodType === "WEEK" ? "周" : "月"}生成内容，进入待审核后由市场部调整发布。`,
      targetAudience: task.targetAudience,
      contentType: task.contentType as ContentType,
      templateId: task.templateId,
      variables: task.variables
    });
    task.lastRunAt = generation.createdAt;
    task.lastRunKey = this.scheduleRunKey(task.periodType, new Date(generation.createdAt));
    task.nextRunAt = this.nextRunAt(task.periodType, new Date()).toISOString();
    task.runCount += 1;
    return {
      accepted: true,
      message: "定时生成任务已执行，内容已进入待审核",
      generation
    };
  }

  async runDueScheduledTasks(input?: { force?: boolean }) {
    const now = new Date();
    const results = [];
    for (const task of this.scheduledTasks) {
      if (task.status !== "ACTIVE") {
        continue;
      }
      const runKey = this.scheduleRunKey(task.periodType, now);
      if (!input?.force && (!this.isScheduleDue(task.periodType, now) || task.lastRunKey === runKey)) {
        continue;
      }
      const result = await this.runScheduledTask(task.id);
      results.push({ taskId: task.id, taskName: task.name, ...result });
    }
    this.refreshScheduledTaskNextRun();
    return {
      accepted: true,
      checkedAt: now.toISOString(),
      generatedCount: results.length,
      results
    };
  }

  async updateConfig(input: {
    autoReview?: boolean;
    firstReviewRequired?: boolean;
    provider?: string;
    model?: string;
    baseUrl?: string;
    temperature?: number;
    maxTokens?: number;
    scheduledAutoGenerate?: boolean;
  }) {
    if (typeof input.autoReview === "boolean") {
      this.config.autoReview = input.autoReview;
    }
    if (typeof input.firstReviewRequired === "boolean") {
      this.config.firstReviewRequired = input.firstReviewRequired;
    }
    if (input.provider) {
      this.config.provider = input.provider;
    }
    if (input.model) {
      this.config.model = input.model;
    }
    if (input.baseUrl) {
      this.config.baseUrl = input.baseUrl;
    }
    if (typeof input.temperature === "number") {
      this.config.temperature = input.temperature;
    }
    if (typeof input.maxTokens === "number") {
      this.config.maxTokens = input.maxTokens;
    }
    if (typeof input.scheduledAutoGenerate === "boolean") {
      this.config.scheduledAutoGenerate = input.scheduledAutoGenerate;
    }
    await this.persistConfig();
    return this.getConfig();
  }

  private refreshScheduledTaskNextRun() {
    const now = new Date();
    this.scheduledTasks.forEach((task) => {
      task.nextRunAt = this.nextRunAt(task.periodType, now).toISOString();
    });
  }

  private isScheduleDue(periodType: "WEEK" | "MONTH", now: Date) {
    if (periodType === "WEEK") {
      return now.getDay() === 1;
    }
    return now.getDate() === 1;
  }

  private scheduleRunKey(periodType: "WEEK" | "MONTH", value: Date) {
    const year = value.getFullYear();
    if (periodType === "MONTH") {
      return `${year}-${String(value.getMonth() + 1).padStart(2, "0")}`;
    }
    const firstDay = new Date(year, 0, 1);
    const dayOffset = Math.floor((Number(value) - Number(firstDay)) / 86400000);
    const week = Math.ceil((dayOffset + firstDay.getDay() + 1) / 7);
    return `${year}-W${String(week).padStart(2, "0")}`;
  }

  private nextRunAt(periodType: "WEEK" | "MONTH", value: Date) {
    const next = new Date(value);
    next.setHours(9, 0, 0, 0);
    if (periodType === "WEEK") {
      const daysUntilMonday = (8 - next.getDay()) % 7 || 7;
      next.setDate(next.getDate() + daysUntilMonday);
      return next;
    }
    next.setMonth(next.getMonth() + 1, 1);
    return next;
  }

  riskCheck(content: string) {
    const hits = this.forbiddenWords.filter((word) => content.includes(word));
    return {
      passed: hits.length === 0,
      hits,
      level: hits.length ? "HIGH" : "LOW",
      rules: ["forbidden_expression", "exaggerated_income", "exclusive_claim"]
    };
  }

  async saveGenerationAsMaterial(id: string) {
    const generation = await this.getGeneration(id);
    if (!generation) {
      return { accepted: false, message: "生成记录不存在" };
    }
    const existing = await this.materials.findBySourceGenerationId(generation.id);
    if (existing) {
      return {
        accepted: true,
        message: "该生成内容已保存为素材",
        material: existing
      };
    }
    const material = await this.materials.create({
      title: `${generation.scenario}-${generation.contentType}`,
      type: generation.contentType === "海报文案" ? MaterialType.Poster : MaterialType.Script,
      category: "AI_GENERATED",
      content: generation.output,
      sourceGenerationId: generation.id
    });
    return {
      accepted: true,
      message: "已保存为素材草稿",
      material
    };
  }

  async approveGenerationAsMaterial(id: string) {
    const saved = await this.saveGenerationAsMaterial(id);
    if (!saved.accepted || !("material" in saved)) {
      return saved;
    }
    const material = saved.material as Record<string, unknown>;
    const published = await this.materials.transition(String(material.id), {
      action: "APPROVE",
      remark: "AI 生成内容一次审核通过并发布"
    });
    this.generations = this.generations.map((item) =>
      item.id === id ? { ...item, reviewStatus: ReviewStatus.Approved } : item
    );
    await this.prisma.aiGeneration.updateMany({ where: { id }, data: { reviewStatus: "APPROVED" } });
    return {
      accepted: true,
      message: "已审核通过，并发布到增长素材中心",
      material: published.material
    };
  }

  async testConnection() {
    const startedAt = Date.now();
    const result = await this.generateWithModel(
      {
        scenario: "配置测试",
        prompt: "请只回复：连接成功",
        targetAudience: "系统管理员",
        contentType: "私聊话术"
      },
      "用于测试当前 AI 配置是否可用。"
    );
    return {
      ok: result.source === "model",
      provider: this.provider(),
      model: this.model(),
      baseUrl: this.baseUrl(),
      latencyMs: Date.now() - startedAt,
      message: result.source === "model" ? "模型连接成功" : result.errorMessage || "未配置 Key，当前使用模板兜底",
      sample: result.output?.slice(0, 80)
    };
  }

  private async buildGenerationRecord(input: GenerateInput): Promise<AiGenerationRecord> {
    const risk = this.riskCheck([input.prompt, ...Object.values(input.variables || {})].join(" "));
    const template = this.promptTemplates.find((item) => item.id === input.templateId);
    const contentType = input.contentType || template?.contentType || "案例包装文案";
    const fallbackOutput = [
      `【${input.scenario}｜${contentType}】`,
      `面向${input.targetAudience || template?.targetAudience || "销售一线"}，建议围绕真实门店数据、低风险起步和可复制动作展开。`,
      `主标题：把${input.variables?.门店名称 || "样板门店"}做成今天就能转发的增长案例`,
      "核心卖点：1. 起店路径清楚 2. 总部素材统一 3. BD 跟进动作可落地",
      input.posterTemplateId ? `已关联海报模板：${input.posterTemplateId}` : "未关联海报模板，可先作为文案进入审核。"
    ].join("\n");
    const aiOutput = await this.generateWithModel(input, template?.prompt);
    const output = aiOutput.output || fallbackOutput;

    return {
      id: `ai-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      scenario: input.scenario,
      targetAudience: input.targetAudience || template?.targetAudience || "销售一线",
      contentType,
      templateId: input.templateId,
      posterTemplateId: input.posterTemplateId,
      prompt: input.prompt,
      variables: input.variables || {},
      output,
      outputSource: aiOutput.source,
      model: this.model(),
      provider: this.provider(),
      errorMessage: aiOutput.errorMessage,
      reviewStatus: this.config.autoReview && risk.passed ? ReviewStatus.AutoApproved : ReviewStatus.Pending,
      reviewMode: this.config.autoReview && risk.passed ? "AUTO" : "FIRST_REVIEW",
      risk,
      createdAt: new Date().toISOString()
    };
  }

  private async persistGeneration(record: AiGenerationRecord) {
    await this.prisma.aiGeneration.upsert({
      where: { id: record.id },
      create: {
        id: record.id,
        scenario: record.scenario,
        targetAudience: record.targetAudience,
        contentType: record.contentType,
        templateId: record.templateId,
        posterTemplateId: record.posterTemplateId,
        prompt: record.prompt,
        variables: record.variables,
        output: record.output,
        outputSource: record.outputSource,
        provider: record.provider,
        model: record.model,
        errorMessage: record.errorMessage,
        risk: record.risk,
        reviewMode: record.reviewMode,
        reviewStatus: normalizeReviewStatus(record.reviewStatus)
      },
      update: {
        output: record.output,
        outputSource: record.outputSource,
        errorMessage: record.errorMessage,
        risk: record.risk,
        reviewMode: record.reviewMode,
        reviewStatus: normalizeReviewStatus(record.reviewStatus)
      }
    });
  }

  private async generateWithModel(input: GenerateInput, templatePrompt?: string) {
    const apiKey = this.apiKey();
    if (!apiKey) {
      return { source: "template" as const };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS || 20000));
    try {
      const response = await fetch(`${this.baseUrl()}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: this.model(),
          temperature: this.config.temperature,
          max_tokens: this.config.maxTokens,
          messages: [
            {
              role: "system",
              content:
                "你是豪急送销售赋能中台的销售内容助手。输出中文，务实、可直接给BD或渠道使用。避免夸大收益、绝对化承诺和政策违规表述。"
            },
            {
              role: "user",
              content: [
                `生成场景：${input.scenario}`,
                `内容类型：${input.contentType || "销售内容"}`,
                `目标受众：${input.targetAudience || "销售一线"}`,
                templatePrompt ? `模板要求：${templatePrompt}` : "",
                `变量：${JSON.stringify(input.variables || {})}`,
                `用户需求：${input.prompt}`
              ]
                .filter(Boolean)
                .join("\n")
            }
          ]
        })
      });
      if (!response.ok) {
        return { source: "template" as const, errorMessage: `AI provider returned ${response.status}` };
      }
      const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const output = data.choices?.[0]?.message?.content?.trim();
      return output ? { source: "model" as const, output } : { source: "template" as const, errorMessage: "AI response empty" };
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI request failed";
      return { source: "template" as const, errorMessage: message };
    } finally {
      clearTimeout(timeout);
    }
  }

  private provider() {
    return this.config.provider;
  }

  private model() {
    return this.config.model;
  }

  private baseUrl() {
    return this.config.baseUrl.replace(/\/$/, "");
  }

  private apiKey() {
    return process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  }

  private async loadPersistedConfig() {
    const saved = await this.prisma.aiConfig.findUnique({ where: { id: "default" } }).catch(() => null);
    if (!saved) {
      await this.persistConfig();
      return;
    }
    this.config = {
      ...this.config,
      provider: saved.provider || this.config.provider,
      model: saved.model || this.config.model,
      baseUrl: saved.baseUrl || this.config.baseUrl,
      temperature: Number(saved.temperature ?? this.config.temperature),
      maxTokens: Number(saved.maxTokens ?? this.config.maxTokens),
      autoReview: Boolean(saved.autoReview),
      firstReviewRequired: Boolean(saved.firstReviewRequired),
      scheduledAutoGenerate: Boolean(saved.scheduledAutoGenerate)
    };
  }

  private async persistConfig() {
    await this.prisma.aiConfig.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        provider: this.config.provider,
        model: this.config.model,
        baseUrl: this.config.baseUrl,
        temperature: this.config.temperature,
        maxTokens: this.config.maxTokens,
        autoReview: this.config.autoReview,
        firstReviewRequired: this.config.firstReviewRequired,
        scheduledAutoGenerate: this.config.scheduledAutoGenerate,
        templateFallback: true,
        timeoutMs: Number(process.env.AI_TIMEOUT_MS || 20000),
        retryCount: 1
      },
      update: {
        provider: this.config.provider,
        model: this.config.model,
        baseUrl: this.config.baseUrl,
        temperature: this.config.temperature,
        maxTokens: this.config.maxTokens,
        autoReview: this.config.autoReview,
        firstReviewRequired: this.config.firstReviewRequired,
        scheduledAutoGenerate: this.config.scheduledAutoGenerate,
        templateFallback: true,
        timeoutMs: Number(process.env.AI_TIMEOUT_MS || 20000),
        retryCount: 1
      }
    });
  }

}

function normalizeReviewStatus(value: unknown) {
  const text = String(value ?? "");
  if (text === ReviewStatus.Approved || text === "APPROVED") return "APPROVED" as const;
  if (text === ReviewStatus.Rejected || text === "REJECTED") return "REJECTED" as const;
  if (text === ReviewStatus.AutoApproved || text === "AUTO_APPROVED") return "AUTO_APPROVED" as const;
  return "PENDING" as const;
}

function cleanAiGenerations(records: AiGenerationRecord[]) {
  return records.filter((record) => !isSmokeAiGeneration(record));
}

function isSmokeAiGeneration(record: AiGenerationRecord) {
  const searchable = {
    ...(record as unknown as Record<string, unknown>),
    variables: JSON.stringify(record.variables ?? {})
  };
  return isSmokeRecord(searchable, aiSmokeKeys) || /鑫旺生活超市|ai-seed-store-case/i.test(JSON.stringify(searchable));
}

const aiSmokeKeys = [
  "id",
  "scenario",
  "targetAudience",
  "contentType",
  "templateId",
  "posterTemplateId",
  "prompt",
  "variables",
  "output",
  "errorMessage"
];

function normalizeAiGeneration(record: Record<string, unknown>): AiGenerationRecord {
  return {
    id: String(record.id),
    scenario: String(record.scenario ?? ""),
    targetAudience: String(record.targetAudience ?? "销售一线"),
    contentType: String(record.contentType ?? "案例包装文案") as ContentType,
    templateId: optionalString(record.templateId),
    posterTemplateId: optionalString(record.posterTemplateId),
    prompt: String(record.prompt ?? ""),
    variables: objectRecord(record.variables) as Record<string, string>,
    output: String(record.output ?? ""),
    outputSource: String(record.outputSource ?? "template") === "model" ? "model" : "template",
    model: String(record.model ?? ""),
    provider: String(record.provider ?? ""),
    errorMessage: optionalString(record.errorMessage),
    reviewStatus: String(record.reviewStatus ?? ReviewStatus.Pending) as ReviewStatus,
    reviewMode: String(record.reviewMode ?? "FIRST_REVIEW") === "AUTO" ? "AUTO" : "FIRST_REVIEW",
    risk: objectRecord(record.risk) as AiGenerationRecord["risk"],
    createdAt: normalizeDateString(record.createdAt)
  };
}

function objectRecord(value: unknown) {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : {};
}

function optionalString(value: unknown) {
  return value ? String(value) : undefined;
}

function normalizeDateString(value: unknown) {
  return value instanceof Date ? value.toISOString() : String(value ?? new Date().toISOString());
}
