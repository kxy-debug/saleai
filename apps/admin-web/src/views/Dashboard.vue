<template>
  <section class="page">
    <div class="dashboard-hero">
      <div class="dashboard-hero-copy">
        <span class="dashboard-eyebrow">领导视角</span>
        <h2>销售增长驾驶舱</h2>
        <p>把门店进度、渠道签约、AI 内容审核和今日可用素材放在同一个工作面里。</p>
        <div class="dashboard-hero-actions">
          <el-button type="primary" @click="router.push('/ai')">打开 AI 销售助手</el-button>
          <el-button @click="router.push('/materials')">查看素材中心</el-button>
        </div>
      </div>
      <div :class="['dashboard-hero-visual', heroImageUrl ? '' : 'dashboard-hero-fallback']">
        <img v-if="heroImageUrl" :src="heroImageUrl" alt="今日主推素材" @error="heroImageBroken = true" />
        <div v-else class="dashboard-hero-fallback-body">
          <img :src="publicAsset('haojisong-logo.png')" alt="豪急送" />
          <span>今日主推</span>
        </div>
        <div>
          <strong>{{ heroMaterial?.title || "渠道签约案例海报" }}</strong>
          <small>今日推荐素材</small>
        </div>
      </div>
    </div>

    <div class="kpi-grid">
      <div v-for="item in kpis" :key="item.label" class="metric-card">
        <div>
          <span>{{ item.label }}</span>
          <strong>{{ item.value }}</strong>
          <small>{{ item.trend }}</small>
        </div>
        <div :class="['metric-icon', item.tone]">
          <component :is="item.icon" />
        </div>
      </div>
    </div>

    <div class="content-grid dashboard-grid">
      <el-card class="panel dashboard-rank-panel" shadow="never">
        <template #header>
          <div class="panel-title"><span>销售人员排行榜</span><el-button link @click="router.push('/performance')">查看更多</el-button></div>
        </template>
        <el-table v-loading="loading" :data="ranking" stripe>
          <el-table-column prop="rank" label="排名" width="80" />
          <el-table-column prop="name" label="人员" />
          <el-table-column prop="openedStores" label="上线门店" />
          <el-table-column prop="signedStores" label="签约门店" />
          <el-table-column prop="signedChannels" label="签约渠道" />
          <el-table-column prop="amount" label="回款金额(万)" />
        </el-table>
      </el-card>

      <el-card class="panel dashboard-support-panel" shadow="never">
        <template #header>
          <div class="panel-title"><span>门店增长支撑</span><el-button link @click="router.push('/channels')">查看更多</el-button></div>
        </template>
        <div v-for="store in stores" :key="store.id" class="store-row">
          <div class="thumb">{{ store.short }}</div>
          <div><strong>{{ store.name }}</strong><small>{{ store.city }} · {{ store.status }}</small></div>
          <el-tag type="danger" effect="light">跟进</el-tag>
        </div>
        <el-empty v-if="!stores.length" description="暂无门店进度" />
      </el-card>

      <el-card class="panel dashboard-material-panel" shadow="never">
        <template #header>
          <div class="panel-title"><span>今日推荐素材</span><el-button link @click="router.push('/materials')">更多</el-button></div>
        </template>
        <div class="material-strip">
          <button v-for="item in materials" :key="item.id" class="material-tile material-tile-button" @click="openMaterialPreview(item)">
            <div class="poster-mini">
              <img v-if="item.previewUrl" :src="thumbnailUrlFor(item.previewUrl)" :alt="item.title" loading="lazy" />
              <span v-else>{{ item.type }}</span>
            </div>
            <span>{{ item.title }}</span>
          </button>
        </div>
      </el-card>

      <el-card class="panel dashboard-review-panel" shadow="never">
        <template #header>
          <div class="panel-title"><span>AI 待审核</span><el-button link @click="router.push('/ai')">处理</el-button></div>
        </template>
        <div v-for="item in aiReviews" :key="item.id" class="review-item">
          {{ item.title }}
          <el-tag type="danger">待审核</el-tag>
        </div>
        <el-empty v-if="!aiReviews.length" description="暂无待审核内容" />
      </el-card>
    </div>

    <el-dialog v-model="materialPreviewVisible" title="今日推荐素材" width="760px">
      <div v-if="activeMaterial" class="material-preview">
        <div v-if="isImageMaterial(activeMaterial)" class="preview-asset image-preview">
          <img :src="previewUrlFor(activeMaterial)" :alt="activeMaterial.title" />
        </div>
        <video v-else-if="activeMaterial.rawType === 'VIDEO' && activeMaterial.url" :src="previewUrlFor(activeMaterial)" class="preview-video" controls />
        <iframe v-else-if="isDocumentPreview(activeMaterial)" class="preview-frame" :src="previewUrlFor(activeMaterial)" />
        <div v-else class="preview-placeholder">{{ activeMaterial.type }}</div>
        <h3>{{ activeMaterial.title }}</h3>
        <p>{{ activeMaterial.note || "该素材可在素材中心查看、下载和下发。" }}</p>
      </div>
      <template #footer>
        <el-button @click="router.push('/materials')">进入素材中心</el-button>
        <el-button v-if="activeMaterial?.url" type="primary" @click="openMaterialUrl(activeMaterial)">打开素材</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { Briefcase, Calendar, DataAnalysis, Promotion } from "@element-plus/icons-vue";
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { http } from "@/api/http";

const router = useRouter();

interface RankingRow {
  rank: number;
  name: string;
  openedStores: number;
  signedStores: number;
  signedChannels: number;
  amount: number;
}

interface StoreRow {
  id: string;
  name: string;
  city: string;
  status: string;
  short: string;
}

interface MaterialRow {
  id: string;
  title: string;
  type: string;
  rawType: string;
  note: string;
  previewUrl?: string;
  url?: string;
}

interface ReviewRow {
  id: string;
  title: string;
}

const loading = ref(false);
const overview = ref<Record<string, unknown>>({});
const ranking = ref<RankingRow[]>([]);
const stores = ref<StoreRow[]>([]);
const materials = ref<MaterialRow[]>([]);
const aiReviews = ref<ReviewRow[]>([]);
const materialPreviewVisible = ref(false);
const activeMaterial = ref<MaterialRow | null>(null);
const activePreviewUrl = ref("");
const heroImageBroken = ref(false);

const kpis = computed(() => [
  {
    label: "本月上线门店",
    value: `${Number(overview.value.openedStores ?? 0)}家`,
    trend: `目标达成 ${Number(overview.value.monthGoalRate ?? 0)}%`,
    icon: Briefcase,
    tone: "blue"
  },
  {
    label: "本月签约门店",
    value: `${Number(overview.value.signedStores ?? 0)}家`,
    trend: "来自绩效填报",
    icon: Calendar,
    tone: "purple"
  },
  {
    label: "本月签约渠道",
    value: `${Number(overview.value.signedChannels ?? 0)}家`,
    trend: "渠道签约进度",
    icon: Promotion,
    tone: "red"
  },
  {
    label: "待处理事项",
    value: `${aiReviews.value.length}条`,
    trend: "AI 内容待审核",
    icon: DataAnalysis,
    tone: "orange"
  }
]);
const heroMaterial = computed(() => materials.value.find((item) => item.previewUrl) || materials.value[0]);
const heroImageUrl = computed(() => {
  const url = thumbnailUrlFor(heroMaterial.value?.previewUrl) || publicAsset("samplePic/thumbs/渠道签约案例.webp");
  return heroImageBroken.value ? "" : url;
});

onMounted(loadDashboard);

watch(materialPreviewVisible, (visible) => {
  if (!visible && activePreviewUrl.value) {
    URL.revokeObjectURL(activePreviewUrl.value);
    activePreviewUrl.value = "";
  }
});

async function loadDashboard() {
  loading.value = true;
  try {
    const [{ data: perf }, { data: storePage }, { data: featuredMaterials }, { data: generations }] = await Promise.all([
      http.get<Record<string, unknown>>("/performance/overview"),
      http.get<{ items: Array<Record<string, unknown>> }>("/stores"),
      http.get<Array<Record<string, unknown>>>("/materials/featured"),
      http.get<Array<Record<string, unknown>>>("/ai/generations")
    ]);
    const cleanStores = cleanDashboardStores(storePage.items ?? []);
    overview.value = overviewFromStores(perf, cleanStores);
    ranking.value = buildDashboardRanking(cleanStores, perf.ranking);
    stores.value = cleanStores.slice(0, 3).map(normalizeStore);
    materials.value = pickDashboardMaterials(featuredMaterials ?? []);
    aiReviews.value = (generations ?? [])
      .filter((item) => isPendingReview(item) && !isFakeDashboardRecord(item))
      .slice(0, 4)
      .map(normalizeAiReview);
  } finally {
    loading.value = false;
  }
}

function cleanDashboardStores(items: Array<Record<string, unknown>>) {
  return items.filter((item) => !isFakeDashboardRecord(item, ["id", "name", "storeName", "externalId"]));
}

function overviewFromStores(perf: Record<string, unknown>, storeItems: Array<Record<string, unknown>>) {
  const openedStores = storeItems.filter((item) => isOpenedStatus(String(item.status ?? item.storeStatus ?? ""))).length;
  const signedStores = storeItems.filter((item) => !isLeadOnlyStatus(String(item.status ?? item.storeStatus ?? ""))).length;
  const signedChannels = Number(perf.signedChannels ?? 0);
  const target = Number(perf.monthGoal ?? 0);
  const monthGoalRate = target > 0 ? Math.round((openedStores / target) * 100) : openedStores > 0 ? 100 : 0;
  return {
    ...perf,
    openedStores,
    signedStores,
    signedChannels,
    monthGoalRate
  };
}

function buildDashboardRanking(storeItems: Array<Record<string, unknown>>, fallback: unknown) {
  const grouped = new Map<string, RankingRow>();
  storeItems.forEach((item) => {
    const name = String(item.responsibleBd ?? item.ownerBd ?? item.responsibleBdName ?? item.bdName ?? "未分配");
    const row = grouped.get(name) ?? {
      rank: grouped.size + 1,
      name,
      openedStores: 0,
      signedStores: 0,
      signedChannels: 0,
      amount: 0
    };
    const status = String(item.status ?? item.storeStatus ?? "");
    row.signedStores += isLeadOnlyStatus(status) ? 0 : 1;
    row.openedStores += isOpenedStatus(status) ? 1 : 0;
    grouped.set(name, row);
  });
  const rows = Array.from(grouped.values()).sort((a, b) => b.openedStores - a.openedStores || b.signedStores - a.signedStores);
  if (rows.length) {
    return rows.map((item, index) => ({ ...item, rank: index + 1 }));
  }
  return normalizeRanking(fallback).filter((item) => !isFakeText(item.name)).map((item, index) => ({ ...item, rank: index + 1 }));
}

function normalizeRanking(value: unknown) {
  const rows = (Array.isArray(value) ? value : []) as Array<Record<string, unknown>>;
  return rows.map((item, index): RankingRow => ({
    rank: Number(item.rank ?? index + 1),
    name: String(item.name ?? item.targetName ?? "-"),
    openedStores: Number(item.openedStores ?? 0),
    signedStores: Number(item.signedStores ?? 0),
    signedChannels: Number(item.signedChannels ?? 0),
    amount: Number(item.amount ?? item.paybackAmountWan ?? 0)
  }));
}

function normalizeStore(item: Record<string, unknown>): StoreRow {
  const name = String(item.name ?? item.storeName ?? "未命名门店");
  return {
    id: String(item.id ?? name),
    name,
    city: String(item.city ?? "-"),
    status: String(item.status ?? item.storeStatus ?? "-"),
    short: name.slice(0, 2)
  };
}

function normalizeMaterial(item: Record<string, unknown>): MaterialRow {
  const rawType = String(item.type ?? item.materialType ?? "素材");
  return {
    id: String(item.id ?? item.title),
    title: String(item.title ?? "未命名素材"),
    type: typeText(rawType),
    rawType,
    note: String(item.note ?? ""),
    previewUrl: item.previewUrl ? String(item.previewUrl) : "",
    url: item.url ? String(item.url) : ""
  };
}

function pickDashboardMaterials(items: Array<Record<string, unknown>>) {
  const normalized = items.map(normalizeMaterial);
  const visual = normalized.filter((item) => item.previewUrl || item.type === "视频" || item.type === "培训");
  return (visual.length ? visual : normalized).slice(0, 4);
}

function typeText(value: string) {
  return ({ POSTER: "海报", SCRIPT: "话术", CASE: "案例", TRAINING: "培训", DOCUMENT: "文档", VIDEO: "视频" } as Record<string, string>)[value] || value;
}

function normalizeAiReview(item: Record<string, unknown>): ReviewRow {
  return {
    id: String(item.id ?? item.title),
    title: String(item.title ?? item.contentType ?? "待审核内容")
  };
}

async function openMaterialPreview(item: MaterialRow) {
  activeMaterial.value = item;
  materialPreviewVisible.value = true;
  if (activePreviewUrl.value) {
    URL.revokeObjectURL(activePreviewUrl.value);
    activePreviewUrl.value = "";
  }
  if (needsAuthenticatedBlob(item)) {
    activePreviewUrl.value = await materialObjectUrl(item);
  }
}

async function openMaterialUrl(item: MaterialRow) {
  if (item.url) {
    window.open(await materialObjectUrl(item), "_blank");
  }
}

function previewUrlFor(item: MaterialRow) {
  return activePreviewUrl.value || item.previewUrl || item.url || "";
}

async function materialObjectUrl(item: MaterialRow) {
  if (!item.url) return "";
  if (!needsAuthenticatedBlob(item)) {
    return item.url;
  }
  const { data } = await http.get<Blob>(assetRequestUrl(item.url), { responseType: "blob" });
  return URL.createObjectURL(data);
}

function needsAuthenticatedBlob(item: MaterialRow) {
  return Boolean(item.url?.startsWith("/saleai-api/") && !isSeedAssetUrl(item.url));
}

function assetRequestUrl(value: string) {
  return value.startsWith("/saleai-api/") ? value.slice("/saleai-api".length) : value;
}

function isSeedAssetUrl(value?: string) {
  return Boolean(value?.includes("/materials/seed-assets/"));
}

function isImageMaterial(item: MaterialRow) {
  return Boolean((item.previewUrl || item.url) && (item.rawType === "POSTER" || isImageName(item.previewUrl || item.url || "")));
}

function isDocumentPreview(item: MaterialRow) {
  return Boolean(item.url && ["DOCUMENT", "TRAINING"].includes(item.rawType) && item.url.toLowerCase().includes(".pdf"));
}

function isImageName(value: string) {
  return /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(value);
}

function isOpenedStatus(status: string) {
  return /已上线|已开业|上线完成|开业完成/.test(status);
}

function isLeadOnlyStatus(status: string) {
  return /线索|意向|待跟进/.test(status);
}

function isPendingReview(item: Record<string, unknown>) {
  const status = String(item.status ?? "");
  const reviewStatus = String(item.reviewStatus ?? (item.tags as { reviewStatus?: string } | undefined)?.reviewStatus ?? "");
  return status === "PENDING_REVIEW" || reviewStatus === "PENDING";
}

function isFakeDashboardRecord(item: Record<string, unknown>, keys?: string[]) {
  const scopedKeys = keys ?? ["id", "name", "storeName", "title", "operator", "operatorName", "targetName", "externalId"];
  return scopedKeys.some((key) => isFakeText(String(item[key] ?? "")));
}

function isFakeText(value: string) {
  return /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|bd-demo/i.test(value);
}

function publicAsset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`.replace(/\/{2,}/g, "/");
}

function normalizedAssetUrl(value?: string) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/saleai/") || value.startsWith("/saleai-api/")) return value;
  if (value.startsWith("/samplePic/")) return publicAsset(value.slice(1));
  return value;
}

function thumbnailUrlFor(value?: string) {
  const url = normalizedAssetUrl(value);
  if (!url) return "";
  const match = url.match(/^(.*\/samplePic\/)([^/?#]+)\.(png|jpe?g)([?#].*)?$/i);
  if (!match) return url;
  return `${match[1]}thumbs/${match[2]}.webp`;
}
</script>
