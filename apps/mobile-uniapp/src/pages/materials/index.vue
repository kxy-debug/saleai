<template>
  <view class="app page-stack">
    <view class="page-header">
      <text class="eyebrow red">素材中心</text>
      <text class="page-title">今日可用素材</text>
      <text class="page-desc">招商话术、案例、海报和培训资料集中浏览。</text>
    </view>

    <view class="segmented">
      <button
        v-for="tab in tabs"
        :key="tab"
        :class="['segment', activeTab === tab ? 'segment-active' : '']"
        @tap="activeTab = tab"
      >
        {{ tab }}
      </button>
    </view>

    <view class="section">
      <view class="section-title">
        <text>海报生成</text>
        <text class="status-chip">模板生成</text>
      </view>
      <scroll-view scroll-x class="poster-template-strip">
        <button
          v-for="template in posterTemplates"
          :key="template.id"
          :class="['template-pill', posterForm.templateId === template.id ? 'template-pill-active' : '']"
          @tap="posterForm.templateId = template.id"
        >
          {{ template.name }}
        </button>
      </scroll-view>
      <view class="report-form">
        <input v-model="posterForm.title" class="plain-input" placeholder="海报标题" />
        <textarea v-model="posterForm.content" class="textarea" placeholder="填写门店、城市、卖点、联系方式等关键数据" />
        <button class="primary-action" @tap="generatePoster">生成海报草稿</button>
      </view>
      <view v-if="posterDraft" class="list-card">
        <view class="list-main">
          <text class="item-title">{{ posterDraft.title }}</text>
          <text class="item-note">{{ posterDraft.templateName }}  {{ posterDraft.status }}</text>
          <text v-for="block in posterDraft.previewBlocks" :key="block" class="item-note">{{ block }}</text>
        </view>
        <button class="ghost-button" @tap="copyPoster">下载/复制</button>
      </view>
    </view>

    <view class="section flush">
      <view v-if="filteredMaterials.length === 0" class="empty-state">暂无可用素材</view>
      <view v-for="item in filteredMaterials" :key="item.id" class="list-card material-list-card">
        <image v-if="item.previewUrl || item.url" class="cover cover-image" :src="thumbnailUrlFor(item.previewUrl || item.url)" mode="aspectFill" />
        <view v-else class="cover">{{ typeText(item.type) }}</view>
        <view class="list-main">
          <text class="item-title">{{ item.title }}</text>
          <text class="item-note">{{ item.summary || item.note }}</text>
          <view class="tag-row">
            <text v-for="tag in item.tags" :key="tag" class="tag">{{ tag }}</text>
          </view>
        </view>
        <view class="vertical-actions">
          <button class="ghost-button" @tap="openMaterial(item)">{{ item.url ? "打开" : "复制" }}</button>
          <button class="text-action" @tap="toggleFavorite(item.title)">
            {{ favorites.includes(item.title) ? "已收藏" : "收藏" }}
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { request } from "../../utils/request";

const tabs = ["全部", "招商", "案例", "培训", "海报", "视频"];
const activeTab = ref("全部");
const favorites = ref<string[]>([]);
const posterTemplates = ref<Array<Record<string, string>>>([]);
const posterDraft = ref<null | Record<string, string | string[]>>(null);
const posterForm = ref({
  templateId: "poster-store-100",
  title: "",
  content: ""
});

interface MobileMaterial {
  id: string;
  title: string;
  type: string;
  category: string;
  summary?: string;
  note?: string;
  status?: string;
  url?: string;
  previewUrl?: string;
  tags: string[];
}

const materials = ref<MobileMaterial[]>([]);

const filteredMaterials = computed(() => {
  if (activeTab.value === "全部") return materials.value;
  return materials.value.filter((item) => item.category === activeTab.value || typeText(String(item.type)) === activeTab.value);
});

function copyMaterial(title: string) {
  uni.setClipboardData({
    data: `${title}：请结合客户所在城市、门店状态和签约目标进行转发。`,
    success: () => uni.showToast({ title: "已复制", icon: "success" })
  });
}

function openMaterial(item: MobileMaterial) {
  if (!item.url) {
    copyMaterial(item.title);
    return;
  }
  uni.setClipboardData({
    data: item.url,
    success: () => uni.showToast({ title: "素材链接已复制", icon: "success" })
  });
}

function toggleFavorite(title: string) {
  favorites.value = favorites.value.includes(title)
    ? favorites.value.filter((item) => item !== title)
    : [...favorites.value, title];
}

async function generatePoster() {
  if (!posterForm.value.title.trim()) {
    uni.showToast({ title: "请填写标题", icon: "none" });
    return;
  }
  if (!posterForm.value.content.trim()) {
    uni.showToast({ title: "请填写关键数据", icon: "none" });
    return;
  }
  posterDraft.value = await request<Record<string, string | string[]>>({
    url: "/posters/generate",
    method: "POST",
    data: {
      templateId: posterForm.value.templateId,
      title: posterForm.value.title,
      content: posterForm.value.content,
      variables: {
        门店名称: posterForm.value.title,
        发布内容: posterForm.value.content
      }
    }
  });
  uni.showToast({ title: "海报草稿已生成", icon: "success" });
}

function copyPoster() {
  uni.setClipboardData({
    data: `${posterDraft.value?.title || "海报草稿"}\n${(posterDraft.value?.previewBlocks as string[] | undefined)?.join("\n") || ""}`,
    success: () => uni.showToast({ title: "已复制", icon: "success" })
  });
}

function typeText(value: string) {
  return ({ POSTER: "海报", SCRIPT: "招商", CASE: "案例", TRAINING: "培训", DOCUMENT: "文档", VIDEO: "视频" }[value] || value);
}

onMounted(async () => {
  const [data, templates] = await Promise.all([
    request<Array<Record<string, string>>>({ url: "/materials/mobile-visible" }),
    request<Array<Record<string, string>>>({ url: "/posters/templates" })
  ]);
  posterTemplates.value = templates.slice(0, 6);
  materials.value = data.filter((item) => !isSmokeRecord(item)).map((item) => ({
    ...item,
    id: String(item.id),
    title: String(item.title),
    type: String(item.type),
    category: typeText(String(item.type)),
    summary: item.summary,
    note: item.note,
    status: item.status,
    url: item.url ? String(item.url) : "",
    previewUrl: item.previewUrl ? String(item.previewUrl) : "",
    tags: [typeText(item.type), item.status === "PUBLISHED" ? "可用" : "草稿"]
  }));
});

function isSmokeRecord(row: Record<string, unknown>) {
  return ["id", "title", "name", "note"].some((key) =>
    /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|测试BD|bd-demo/i.test(String(row[key] ?? ""))
  );
}

function thumbnailUrlFor(value?: string) {
  if (!value) return "";
  const match = value.match(/^(.*\/samplePic\/)([^/?#]+)\.(png|jpe?g)([?#].*)?$/i);
  if (!match) return value;
  return `${match[1]}thumbs/${match[2]}.webp`;
}
</script>
