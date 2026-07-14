import { Inject, Injectable } from "@nestjs/common";
import { DataScope, DocumentCategory, MaterialType, PublishStatus, ReviewStatus, UserRoleCode } from "@haojisong/shared";
import type { Response } from "express";
import { createReadStream, existsSync } from "node:fs";
import { statSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Request } from "express";
import type { RequestUser } from "../../common/decorators/current-user.decorator";
import { DATA_STORE } from "../data/data.module";
import type { DataStore } from "../data/data-store";

@Injectable()
export class MaterialService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async listFeatured() {
    return this.mergeInitialResources(await this.store.listMaterials()).filter((item) => !isTestMaterial(item) && isFeaturedMaterial(item));
  }

  async listMobileVisible(user?: RequestUser) {
    const materials = this.mergeInitialResources(await this.store.listMaterials()).filter((item) => !isTestMaterial(item));
    return materials.filter((item) => {
      const status = String(item.status ?? item.publishStatus ?? "");
      const type = String(item.type ?? "");
      const category = String(item.category ?? "");
      const published = status === PublishStatus.Published;
      const channelContract = type === MaterialType.Document && category === DocumentCategory.MerchantContractTemplate;
      const documentVisible = type !== MaterialType.Document || channelContract;
      return published && documentVisible && this.visibleToUser(item, user);
    });
  }

  async listTrainingResources(user?: RequestUser) {
    const visible = await this.listMobileVisible(user);
    return visible
      .filter((item) => [MaterialType.Training, MaterialType.Video].includes(String(item.type) as MaterialType))
      .map((item) => ({
        ...item,
        library: "TRAINING_RESOURCE",
        downloadable: Boolean(item.url),
        previewable: Boolean(item.url),
        fileType: String(item.type) === MaterialType.Video ? "mp4" : "pdf"
      }));
  }

  async findBySourceGenerationId(sourceGenerationId: string) {
    const materials = await this.store.listMaterials();
    return materials.find((item) => String(item.sourceGenerationId ?? objectRecord(item.tags).sourceGenerationId ?? "") === sourceGenerationId);
  }

  async create(input: {
    title: string;
    type: string;
    category?: string;
    fileAssetId?: string;
    url?: string;
    previewUrl?: string;
    mimeType?: string;
    content?: string;
    sourceGenerationId?: string;
    note?: string;
    owner?: string;
    visibility?: string[];
  }) {
    const type = input.type || MaterialType.Document;
    const category = input.category || (type === MaterialType.Document ? DocumentCategory.Other : undefined);
    return this.store.createMaterial({
      title: input.title,
      type,
      category,
      fileAssetId: input.fileAssetId,
      url: input.url,
      previewUrl: input.previewUrl,
      mimeType: input.mimeType,
      content: input.content,
      sourceGenerationId: input.sourceGenerationId,
      owner: input.owner || "后台上传",
      note: input.note || "上传后默认草稿，审核发布后进入对应端可见范围",
      visibility: input.visibility || defaultVisibility(type, category)
    });
  }

  async update(id: string, input: {
    title?: string;
    type?: string;
    category?: string;
    url?: string;
    previewUrl?: string;
    mimeType?: string;
    content?: string;
    note?: string;
    owner?: string;
    visibility?: string[];
  }) {
    const material = await this.store.updateMaterial(id, input);
    await this.store.appendMaterialLog({
      id: `material-edit-${Date.now()}`,
      materialId: id,
      operation: "EDIT",
      message: "编辑素材信息",
      remark: input.note || "",
      createdAt: new Date().toISOString()
    });
    return {
      accepted: true,
      message: "素材信息已保存",
      material
    };
  }

  async transition(id: string, input: { action: string; remark?: string }) {
    const next = this.resolveTransition(input.action);
    const reviewedAt = new Date().toISOString();
    const material = await this.store.transitionMaterial(id, {
      status: next.publishStatus,
      publishStatus: next.publishStatus,
      reviewStatus: next.reviewStatus,
      reviewRemark: input.remark || next.message,
      reviewedBy: "运营审核",
      reviewedAt,
      tags: {
        reviewStatus: next.reviewStatus,
        reviewRemark: input.remark || next.message,
        reviewedBy: "运营审核",
        reviewedAt
      }
    });
    await this.store.appendMaterialLog({
      id: `material-log-${Date.now()}`,
      materialId: id,
      operation: input.action,
      message: next.message,
      remark: input.remark || "",
      createdAt: reviewedAt
    });
    return {
      accepted: true,
      message: next.message,
      material
    };
  }

  async logs() {
    return this.store.listMaterialLogs();
  }

  listChannelVisibleDocuments() {
    return [
      {
        id: "doc-merchant-contract",
        title: "豪急送商家合同模板",
        category: DocumentCategory.MerchantContractTemplate,
        fileType: "docx",
        downloadable: true,
        previewable: true,
        version: "V1.0"
      }
    ];
  }

  uploadPolicy() {
    return {
      acceptedTypes: ["poster", "script", "case", "training", "merchant_contract_template", "video", "other"],
      channelVisibleContractCategories: [DocumentCategory.MerchantContractTemplate],
      hiddenFromChannel: ["internal_contract", "policy", "settlement_policy"],
      message: "P0 渠道侧仅开放商家合同模板，后台保留按类型上传能力。"
    };
  }

  streamSeedAsset(kind: string, filename: string, request: Request, response: Response) {
    const decodedName = decodeURIComponent(filename);
    const root = resolve(__dirname, "../../../../../");
    const assetPath =
      kind === "video"
        ? join(root, "video", decodedName)
        : join(root, "doc", "豪急送训练营素材", "销售培训文档", decodedName);
    if (!existsSync(assetPath)) {
      response.status(404).json({ message: "素材文件不存在" });
      return;
    }
    const contentType = kind === "video" ? "video/mp4" : "application/pdf";
    const stat = statSync(assetPath);
    const range = request.headers.range;
    if (range) {
      const [startText, endText] = range.replace(/bytes=/, "").split("-");
      const start = Number(startText);
      const end = endText ? Number(endText) : stat.size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start >= stat.size || end >= stat.size) {
        response.status(416).setHeader("Content-Range", `bytes */${stat.size}`).end();
        return;
      }
      response.status(206);
      response.setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
      response.setHeader("Accept-Ranges", "bytes");
      response.setHeader("Content-Length", end - start + 1);
      response.setHeader("Content-Type", contentType);
      response.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(decodedName)}`);
      createReadStream(assetPath, { start, end }).pipe(response);
      return;
    }
    response.setHeader("Accept-Ranges", "bytes");
    response.setHeader("Content-Length", stat.size);
    response.setHeader("Content-Type", contentType);
    response.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(decodedName)}`);
    createReadStream(assetPath).pipe(response);
  }

  private resolveTransition(action: string) {
    const normalized = action.toUpperCase();
    if (normalized === "SUBMIT_REVIEW") {
      return { publishStatus: PublishStatus.Draft, reviewStatus: ReviewStatus.Pending, message: "已提交审核" };
    }
    if (normalized === "APPROVE" || normalized === "PUBLISH") {
      return { publishStatus: PublishStatus.Published, reviewStatus: ReviewStatus.Approved, message: "已审核并发布" };
    }
    if (normalized === "REJECT") {
      return { publishStatus: PublishStatus.Draft, reviewStatus: ReviewStatus.Rejected, message: "已驳回，保留草稿" };
    }
    if (normalized === "UNPUBLISH") {
      return { publishStatus: PublishStatus.Unpublished, reviewStatus: ReviewStatus.Approved, message: "已下架" };
    }
    if (normalized === "ARCHIVE") {
      return { publishStatus: PublishStatus.Archived, reviewStatus: ReviewStatus.Approved, message: "已归档" };
    }
    return { publishStatus: PublishStatus.Draft, reviewStatus: ReviewStatus.Pending, message: "状态已更新" };
  }

  private visibleToUser(item: Record<string, unknown>, user?: RequestUser) {
    const visibility = normalizeVisibility(item.visibility);
    if (!visibility.length) {
      return true;
    }
    if (!user) {
      return visibility.includes("BD") || visibility.includes("CHANNEL");
    }
    if (user.roleCode === UserRoleCode.Channel || user.dataScope === DataScope.Channel) {
      return visibility.includes("CHANNEL");
    }
    if (user.roleCode === UserRoleCode.Bd || user.dataScope === DataScope.Self) {
      return visibility.includes("BD");
    }
    return visibility.some((item) => ["ADMIN", "BD", "CHANNEL"].includes(item));
  }

  private mergeInitialResources(materials: Array<Record<string, unknown>>) {
    const seen = new Set(materials.map((item) => String(item.id)));
    return [
      ...materials,
      ...initialResources().filter((item) => {
        if (seen.has(String(item.id))) return false;
        seen.add(String(item.id));
        return true;
      })
    ];
  }
}

function isTestMaterial(item: Record<string, unknown>) {
  const haystack = [
    item.id,
    item.title,
    item.note,
    item.content,
    item.sourceGenerationId,
    objectRecord(item.tags).sourceGenerationId
  ]
    .map((value) => String(value ?? ""))
    .join(" ");
  return [
    "端到端检查",
    "阶段验收",
    "真实模型验收",
    "配置测试",
    "定时生成-",
    "定时生成 ·",
    "门店上线--poster",
    "门店上线-poster",
    "è±ªæ"
  ].some((keyword) => haystack.includes(keyword));
}

function objectRecord(value: unknown) {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : {};
}

function isFeaturedMaterial(item: Record<string, unknown>) {
  if (String(item.id ?? "").startsWith("seed-")) {
    return true;
  }
  const status = String(item.status ?? item.publishStatus ?? "");
  if (status === PublishStatus.Published) {
    return true;
  }
  return Boolean(item.url || item.previewUrl);
}

function initialResources(): Array<Record<string, unknown>> {
  return [
    {
      id: "seed-poster-risk-1",
      title: "0风险开店宣传 1",
      type: MaterialType.Poster,
      category: "朋友圈模板",
      status: PublishStatus.Published,
      publishStatus: PublishStatus.Published,
      owner: "市场部",
      note: "适合 BD 和渠道朋友圈转发的低风险试运营宣传海报。",
      url: "/saleai/samplePic/0 风险开店宣传 1.png",
      previewUrl: "/saleai/samplePic/thumbs/0 风险开店宣传 1.webp",
      visibility: ["ADMIN", "BD", "CHANNEL"],
      updatedAt: "2026-05-18T10:00:00.000Z"
    },
    {
      id: "seed-poster-channel-case",
      title: "渠道签约案例海报",
      type: MaterialType.Poster,
      category: "案例",
      status: PublishStatus.Published,
      publishStatus: PublishStatus.Published,
      owner: "市场部",
      note: "渠道招商签约案例展示，可用于招商经理跟进代理商。",
      url: "/saleai/samplePic/渠道签约案例.png",
      previewUrl: "/saleai/samplePic/thumbs/渠道签约案例.webp",
      visibility: ["ADMIN", "BD", "CHANNEL"],
      updatedAt: "2026-05-18T10:10:00.000Z"
    },
    {
      id: "seed-poster-store-100",
      title: "门店100单案例海报",
      type: MaterialType.Poster,
      category: "案例",
      status: PublishStatus.Published,
      publishStatus: PublishStatus.Published,
      owner: "市场部",
      note: "门店上线后订单增长案例，可用于门店老板沟通。",
      url: "/saleai/samplePic/100 单案例.png",
      previewUrl: "/saleai/samplePic/thumbs/100 单案例.webp",
      visibility: ["ADMIN", "BD", "CHANNEL"],
      updatedAt: "2026-05-18T10:20:00.000Z"
    },
    {
      id: "seed-training-operation-plan",
      title: "豪急送即时零售运营方案",
      type: MaterialType.Training,
      category: "训练营",
      status: PublishStatus.Published,
      publishStatus: PublishStatus.Published,
      owner: "训练营",
      note: "训练营销售培训文档，适合 BD 学习运营方案和门店沟通口径。",
      url: "/saleai-api/materials/seed-assets/doc/%E8%B1%AA%E6%80%A5%E9%80%81%E5%8D%B3%E6%97%B6%E9%9B%B6%E5%94%AE%E8%BF%90%E8%90%A5%E6%96%B9%E6%A1%88.pdf",
      visibility: ["ADMIN", "BD"],
      updatedAt: "2026-05-18T11:00:00.000Z"
    },
    {
      id: "seed-training-opening-research",
      title: "门店线上开业前置预期调研表",
      type: MaterialType.Training,
      category: "训练营",
      status: PublishStatus.Published,
      publishStatus: PublishStatus.Published,
      owner: "训练营",
      note: "门店上线前调研表，用于收集开业准备、商品、运营预期等信息。",
      url: "/saleai-api/materials/seed-assets/doc/%E9%97%A8%E5%BA%97%E7%BA%BF%E4%B8%8A%E5%BC%80%E4%B8%9A%E5%89%8D%E7%BD%AE%E9%A2%84%E6%9C%9F%E8%B0%83%E7%A0%94%E8%A1%A8(1).pdf",
      visibility: ["ADMIN", "BD"],
      updatedAt: "2026-05-18T11:05:00.000Z"
    },
    ...["商家为什么要做", "招商会引导视频", "案例 1", "豪急送宣传视频", "豪急送招商会视频"].map((name, index) => ({
      id: `seed-video-${index + 1}`,
      title: name,
      type: MaterialType.Video,
      category: "视频",
      status: PublishStatus.Published,
      publishStatus: PublishStatus.Published,
      owner: "训练营",
      note: "训练营视频素材，可用于招商会、BD 学习和渠道沟通。",
      url: `/saleai-api/materials/seed-assets/video/${encodeURIComponent(`${name}.mp4`)}`,
      visibility: ["ADMIN", "BD", "CHANNEL"],
      updatedAt: `2026-05-18T11:${String(10 + index).padStart(2, "0")}:00.000Z`
    }))
  ];
}

function defaultVisibility(type: string, category?: string) {
  if (type === MaterialType.Document) {
    return category === DocumentCategory.MerchantContractTemplate ? ["ADMIN", "CHANNEL"] : ["ADMIN"];
  }
  return ["ADMIN", "BD", "CHANNEL"];
}

function normalizeVisibility(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).toUpperCase());
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim().toUpperCase()).filter(Boolean);
  }
  if (value && typeof value === "object") {
    return Object.values(value).map((item) => String(item).toUpperCase());
  }
  return [];
}
