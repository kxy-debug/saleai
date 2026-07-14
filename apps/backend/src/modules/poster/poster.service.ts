import { Injectable } from "@nestjs/common";
import { MaterialType } from "@haojisong/shared";
import { MaterialService } from "../material/material.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PosterService {
  constructor(private readonly materials: MaterialService, private readonly prisma: PrismaService) {}

  private generatedPosters: Array<Record<string, unknown>> = [];

  private readonly posterTemplates = [
    {
      id: "poster-channel-case",
      name: "渠道签约案例",
      category: "代理商案例",
      size: "1080x1440",
      status: "PUBLISHED",
      scene: "招商获客",
      audience: "渠道代理商",
      imageUrl: "/saleai/samplePic/thumbs/渠道签约案例.webp",
      coverColor: "#e60012",
      requiredFields: ["渠道名称", "签约城市", "资源亮点", "招商经理"],
      blocks: ["主标题", "案例数据", "合作亮点", "招商二维码"],
      reviewRequired: true,
      updatedAt: "2026-05-10T09:30:00.000Z"
    },
    {
      id: "poster-store-100",
      name: "门店100单案例",
      category: "商家 / 门店案例",
      size: "1080x1440",
      status: "PUBLISHED",
      scene: "拓店转化",
      audience: "门店老板",
      imageUrl: "/saleai/samplePic/thumbs/100 单案例.webp",
      coverColor: "#f97316",
      requiredFields: ["门店名称", "上线周期", "订单峰值", "BD姓名", "联系电话"],
      blocks: ["门店照片", "订单截图", "三条卖点", "BD 联系方式"],
      reviewRequired: true,
      updatedAt: "2026-05-12T11:20:00.000Z"
    },
    {
      id: "poster-zero-risk",
      name: "低风险试运营宣传",
      category: "拓店素材",
      size: "1080x1440",
      status: "DRAFT",
      scene: "门店拜访",
      audience: "潜在门店",
      imageUrl: "/saleai/samplePic/thumbs/0 风险开店宣传 1.webp",
      coverColor: "#0f766e",
      requiredFields: ["城市", "门店类型", "服务优势", "BD姓名"],
      blocks: ["利益点标题", "配合动作", "上线流程", "咨询二维码"],
      reviewRequired: true,
      updatedAt: "2026-05-14T16:00:00.000Z"
    },
    {
      id: "poster-bd-report",
      name: "BD 战报案例",
      category: "BD 战报",
      size: "1080x1440",
      status: "DRAFT",
      scene: "内部激励",
      audience: "大区负责人 / BD",
      imageUrl: "/saleai/samplePic/thumbs/s级门店数据模板.webp",
      coverColor: "#2563eb",
      requiredFields: ["BD姓名", "区域", "新增门店数", "本周亮点"],
      blocks: ["战报标题", "数据看板", "优秀动作", "复盘建议"],
      reviewRequired: true,
      updatedAt: "2026-05-16T15:40:00.000Z"
    },
    {
      id: "poster-moments-zero-risk-2",
      name: "朋友圈0风险开店宣传2",
      category: "朋友圈模板",
      size: "1024x1536",
      status: "PUBLISHED",
      scene: "招商获客",
      audience: "门店老板 / 渠道代理商",
      imageUrl: "/saleai/samplePic/thumbs/0 风险开店宣传 2.webp",
      coverColor: "#e60012",
      requiredFields: ["城市", "门店类型", "BD姓名", "联系电话"],
      blocks: ["朋友圈首图", "开店利益点", "服务承诺", "咨询入口"],
      reviewRequired: true,
      updatedAt: "2026-05-18T10:00:00.000Z"
    },
    {
      id: "poster-moments-zero-risk-3",
      name: "朋友圈0风险开店宣传3",
      category: "朋友圈模板",
      size: "1024x1536",
      status: "PUBLISHED",
      scene: "招商获客",
      audience: "门店老板 / 渠道代理商",
      imageUrl: "/saleai/samplePic/thumbs/0 风险开店宣传 3.webp",
      coverColor: "#e60012",
      requiredFields: ["城市", "门店类型", "BD姓名", "联系电话"],
      blocks: ["朋友圈首图", "开店利益点", "服务承诺", "咨询入口"],
      reviewRequired: true,
      updatedAt: "2026-05-18T10:10:00.000Z"
    },
    {
      id: "poster-moments-promo",
      name: "朋友圈宣传模板",
      category: "朋友圈模板",
      size: "1024x1536",
      status: "PUBLISHED",
      scene: "朋友圈发布",
      audience: "BD / 渠道代理商",
      imageUrl: "/saleai/samplePic/thumbs/宣传.webp",
      coverColor: "#e60012",
      requiredFields: ["发布主题", "主推卖点", "行动目标"],
      blocks: ["朋友圈主图", "转发文案", "行动引导"],
      reviewRequired: true,
      updatedAt: "2026-05-18T10:20:00.000Z"
    },
    {
      id: "poster-moments-sign-case",
      name: "朋友圈签约案例",
      category: "朋友圈模板",
      size: "941x1672",
      status: "PUBLISHED",
      scene: "案例包装",
      audience: "渠道代理商",
      imageUrl: "/saleai/samplePic/thumbs/签约案例.webp",
      coverColor: "#e60012",
      requiredFields: ["渠道名称", "签约城市", "合作亮点"],
      blocks: ["签约案例", "合作价值", "下一步咨询"],
      reviewRequired: true,
      updatedAt: "2026-05-18T10:30:00.000Z"
    },
    {
      id: "poster-moments-a-store",
      name: "朋友圈A级门店数据",
      category: "朋友圈模板",
      size: "1062x1536",
      status: "PUBLISHED",
      scene: "门店案例",
      audience: "门店老板",
      imageUrl: "/saleai/samplePic/thumbs/a 级门店数据模板.webp",
      coverColor: "#f97316",
      requiredFields: ["门店名称", "上线周期", "订单数据"],
      blocks: ["门店数据", "增长亮点", "BD动作"],
      reviewRequired: true,
      updatedAt: "2026-05-18T10:40:00.000Z"
    }
  ];

  templates() {
    return this.posterTemplates;
  }

  async generated() {
    const posters = await this.prisma.generatedPoster.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    return posters.length ? posters.map(normalizeGeneratedPoster) : this.generatedPosters;
  }

  async publishAsMaterial(id: string) {
    const persistedPoster = await this.prisma.generatedPoster.findUnique({ where: { id } });
    const poster = (persistedPoster ? normalizeGeneratedPoster(persistedPoster) : this.generatedPosters.find((item) => item.id === id)) as
      | Record<string, unknown>
      | undefined;
    if (!poster) {
      return { accepted: false, message: "海报草稿不存在" };
    }
    const material = await this.materials.create({
      title: String(poster.title ?? "AI 海报草稿"),
      type: MaterialType.Poster,
      category: "AI_POSTER",
      content: String(poster.content ?? ""),
      sourceGenerationId: String(poster.sourceGenerationId ?? "")
    });
    await this.materials.transition(String(material.id), { action: "PUBLISH", remark: "海报草稿发布为素材" });
    poster.status = "PUBLISHED";
    poster.materialId = material.id;
    poster.publishedAt = new Date().toISOString();
    await this.prisma.generatedPoster.updateMany({
      where: { id },
      data: {
        status: "PUBLISHED",
        materialId: String(material.id),
        publishedAt: new Date(),
        reviewStatus: "APPROVED"
      }
    });
    return {
      accepted: true,
      message: "海报已发布为素材",
      material,
      poster
    };
  }


  async generate(input: {
    templateId: string;
    title: string;
    content: string;
    sourceGenerationId?: string;
    variables?: Record<string, string>;
  }) {
    const template = this.posterTemplates.find((item) => item.id === input.templateId);
    const record = {
      id: `poster-${Date.now()}`,
      templateId: input.templateId,
      templateName: template?.name || "自定义海报模板",
      templateImageUrl: template?.imageUrl || "",
      title: input.title,
      content: input.content,
      sourceGenerationId: input.sourceGenerationId,
      variables: input.variables || {},
      status: template?.reviewRequired ? "PENDING_REVIEW" : "DRAFT",
      previewBlocks: this.buildPreviewBlocks(input.content),
      createdAt: new Date().toISOString()
    };
    await this.prisma.generatedPoster.upsert({
      where: { id: record.id },
      create: {
        id: record.id,
        templateId: record.templateId,
        templateName: record.templateName,
        templateImageUrl: record.templateImageUrl,
        title: record.title,
        content: record.content,
        sourceGenerationId: record.sourceGenerationId,
        variables: record.variables as never,
        status: record.status,
        previewBlocks: record.previewBlocks as never,
        reviewStatus: record.status === "PENDING_REVIEW" ? "PENDING" : "APPROVED"
      },
      update: {
        title: record.title,
        content: record.content,
        variables: record.variables as never,
        status: record.status,
        previewBlocks: record.previewBlocks as never
      }
    });
    this.generatedPosters.unshift(record);
    return record;
  }

  private buildPreviewBlocks(content: string) {
    return content
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 6);
  }
}

function normalizeGeneratedPoster(item: Record<string, unknown>): Record<string, unknown> {
  return {
    ...item,
    status: item.status || (item.reviewStatus === "APPROVED" ? "PUBLISHED" : "PENDING_REVIEW"),
    createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
    publishedAt: item.publishedAt instanceof Date ? item.publishedAt.toISOString() : item.publishedAt,
    variables: typeof item.variables === "object" && item.variables ? item.variables : {},
    previewBlocks: Array.isArray(item.previewBlocks) ? item.previewBlocks : []
  };
}
