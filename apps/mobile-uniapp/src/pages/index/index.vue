<template>
  <view class="app">
    <view :class="['hero', activeRole === 'channel' ? 'hero-channel' : '']">
      <view class="hero-top">
        <view class="avatar">{{ activeRole === "bd" ? "李" : "王" }}</view>
        <view class="hero-copy">
          <text class="eyebrow">{{ activeRole === "bd" ? "BD 移动工作台" : "渠道代理商工作台" }}</text>
          <text class="hero-title">{{ activeRole === "bd" ? "李仪航" : "王老板" }}</text>
          <text class="hero-subtitle">
            {{ activeRole === "bd" ? `华东一区  本周推进 ${overview.openedStores} 家门店` : `${channelTypeName}  门店进度一屏掌握` }}
          </text>
        </view>
        <view class="hero-pill">{{ activeRole === "bd" ? `目标 ${overview.monthGoalRate}%` : `待办 ${pendingFeedbackCount} 条` }}</view>
      </view>
      <view class="hero-focus">
        <text class="focus-label">{{ activeRole === "bd" ? "今日重点" : "协同重点" }}</text>
        <text class="focus-title">{{ activeRole === "bd" ? "带素材拜访、补资料、推上线" : "资料补齐、培训落地、问题闭环" }}</text>
      </view>
      <view class="role-switch role-single">
        <text class="role-button role-active">{{ activeRole === "bd" ? "BD端" : channelTypeName }}</text>
      </view>
    </view>

    <view v-if="activeRole === 'bd'" class="stats stats-raised">
      <view v-for="item in stats" :key="item.label" class="stat">
        <strong>{{ item.value }}</strong>
        <text>{{ item.label }}</text>
      </view>
    </view>

    <view v-else class="stats stats-raised">
      <view v-for="item in channelStats" :key="item.label" class="stat">
        <strong>{{ item.value }}</strong>
        <text>{{ item.label }}</text>
      </view>
    </view>

    <view v-if="activeRole === 'bd'" class="quick-grid">
      <button v-for="item in actions" :key="item.path" class="quick-action" @tap="go(item.path)">
        <text class="quick-icon">{{ item.icon }}</text>
        <text>{{ item.label }}</text>
      </button>
    </view>

    <view v-else class="quick-grid channel-quick">
      <button v-for="item in channelActions" :key="item.path" class="quick-action" @tap="go(item.path)">
        <text class="quick-icon">{{ item.icon }}</text>
        <text>{{ item.label }}</text>
      </button>
    </view>

    <view class="section action-section">
      <view class="section-title">
        <text>今日行动</text>
        <text class="section-subtitle">{{ activeRole === "bd" ? "先做高转化动作" : "渠道协同清单" }}</text>
      </view>
      <view class="action-list">
        <view v-for="item in todayActions" :key="item.title" class="action-row">
          <view :class="['action-mark', item.tone]">{{ item.icon }}</view>
          <view>
            <text class="item-title">{{ item.title }}</text>
            <text class="item-note">{{ item.note }}</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="activeRole === 'channel'" class="section">
      <view class="section-title">
        <text>我的门店进度</text>
        <button class="text-action" @tap="go('/pages/stores/index')">详情</button>
      </view>
      <view class="channel-card">
        <view>
          <text class="item-title">本月已推进 {{ progressedStoreCount }} 家，上线 {{ openedStoreCount }} 家</text>
          <text class="item-note">{{ channelProgressText }}</text>
        </view>
        <button class="ghost-button" @tap="go('/pages/feedback/index')">反馈</button>
      </view>
      <view class="channel-progress-list">
        <view v-for="item in topStores" :key="item.id" class="channel-progress-row">
          <view>
            <text class="item-title">{{ item.name }}</text>
            <text class="item-note">{{ item.city || "未填城市" }} · {{ item.responsibleBd || "待分配BD" }}</text>
          </view>
          <text class="status-chip">{{ item.status }}</text>
        </view>
      </view>
      <view class="channel-tasks">
        <view v-for="task in channelTasks" :key="task.title" class="task-card">
          <text class="task-dot" />
          <view>
            <text class="item-title">{{ task.title }}</text>
            <text class="item-note">{{ task.note }}</text>
          </view>
          <text class="status-chip">{{ task.status }}</text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-title">
        <text>{{ activeRole === "bd" ? "今日推荐素材" : "推荐内容" }}</text>
        <button class="text-action" @tap="go('/pages/materials/index')">查看更多</button>
      </view>
      <view v-if="recommendedMaterials.length" class="material-strip">
        <view v-for="item in recommendedMaterials" :key="item.id || item.title" class="material-card rich-card">
          <image v-if="item.previewUrl || item.url" class="cover cover-image" :src="thumbnailUrlFor(item.previewUrl || item.url)" mode="aspectFill" />
          <view v-else class="cover">{{ typeText(item.type) }}</view>
          <view class="material-body">
            <text class="item-title">{{ item.title }}</text>
            <text class="item-note">{{ item.note || "可直接用于拜访、朋友圈或渠道转发" }}</text>
          </view>
          <button class="ghost-button" @tap="shareMaterial(item)">分享</button>
        </view>
      </view>
      <view v-else class="material-card rich-card">
        <view class="cover">素材</view>
        <view class="material-body">
          <text class="item-title">暂无推荐素材</text>
          <text class="item-note">后台发布后会自动出现在这里</text>
        </view>
      </view>
    </view>

    <view v-if="activeRole === 'bd'" class="section">
      <view class="section-title">
        <text>我的门店进度</text>
        <button class="text-action" @tap="go('/pages/stores/index')">详情</button>
      </view>
      <view class="progress-grid">
        <view v-for="item in progress" :key="item.label" class="progress-cell">
          <strong>{{ item.value }}</strong>
          <text>{{ item.label }}</text>
        </view>
      </view>
      <view class="store-mini-list">
        <view v-for="item in topStores" :key="item.id" class="store-mini-row">
          <view>
            <text class="item-title">{{ item.name }}</text>
            <text class="item-note">{{ item.city || "未填城市" }} · {{ item.channelName || item.responsibleBd || "待分配" }}</text>
          </view>
          <text class="status-chip">{{ item.status }}</text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-title">
        <text>待办提醒</text>
        <button class="text-action" @tap="go('/pages/feedback/index')">反馈</button>
      </view>
      <view class="todo-list">
        <view v-for="item in todos" :key="item.title" class="todo-row">
          <view>
            <text class="item-title">{{ item.title }}</text>
            <text class="item-note">{{ item.note }}</text>
          </view>
          <text class="status-chip">{{ item.status }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { request } from "../../utils/request";

const activeRole = ref<"bd" | "channel">("channel");
const channelTypeName = ref("渠道端");
const loadingHome = ref(false);
const overview = reactive({
  monthGoalRate: 0,
  openedStores: 0,
  signedStores: 0,
  signedChannels: 0,
  paybackAmountWan: 0
});
type StoreRow = { id: string; name: string; city?: string; status?: string; responsibleBd?: string; channelName?: string };
type FeedbackRow = { title: string; store?: string; status?: string; owner?: string };
type MaterialRow = { id?: string; title?: string; note?: string; type?: string; url?: string; previewUrl?: string };

const materials = ref<MaterialRow[]>([]);
const stores = ref<StoreRow[]>([]);
const feedbacks = ref<FeedbackRow[]>([]);
const stats = computed(() => [
  { label: "上线门店", value: overview.openedStores },
  { label: "签约门店", value: overview.signedStores },
  { label: "签约渠道", value: overview.signedChannels },
  { label: "回款金额", value: `${overview.paybackAmountWan || 0}万` }
]);

const actions = [
  { label: "素材", icon: "文", path: "/pages/materials/index" },
  { label: "门店", icon: "店", path: "/pages/stores/index" },
  { label: "填报", icon: "报", path: "/pages/performance/index" },
  { label: "反馈", icon: "问", path: "/pages/feedback/index" }
];
const channelActions = [
  { label: "数据下载", icon: "数", path: "/pages/materials/index" },
  { label: "学习中心", icon: "学", path: "/pages/materials/index" },
  { label: "门店进度", icon: "店", path: "/pages/stores/index" },
  { label: "问题反馈", icon: "问", path: "/pages/feedback/index" }
];
const openedStoreCount = computed(() => stores.value.filter((item) => item.status === "已开业").length);
const progressedStoreCount = computed(() => stores.value.filter((item) => item.status && item.status !== "待签约").length);
const pendingFeedbackCount = computed(() => feedbacks.value.filter((item) => item.status !== "RESOLVED" && item.status !== "CLOSED").length);
const channelStats = computed(() => [
  { label: "已沟通门店", value: stores.value.length },
  { label: "已上线门店", value: openedStoreCount.value },
  { label: "签约门店", value: stores.value.filter((item) => item.status !== "搁置").length },
  { label: "处理中", value: pendingFeedbackCount.value }
]);

const progress = computed(() => [
  { label: "收集资料", value: stores.value.filter((item) => item.status?.includes("资料")).length },
  { label: "待签约", value: stores.value.filter((item) => item.status === "待签约").length },
  { label: "已上线", value: openedStoreCount.value }
]);
const recommendedMaterials = computed(() => materials.value.slice(0, 3));
const topStores = computed(() => stores.value.slice(0, 3));
const channelProgressText = computed(() => {
  const first = topStores.value[0];
  return first ? `重点跟进：${first.name} 当前 ${first.status}` : "重点跟进：资料补齐、培训完成、上线首周复盘";
});
const todayActions = computed(() => {
  if (activeRole.value === "bd") {
    return [
      { icon: "访", tone: "red", title: "带案例拜访重点门店", note: `本月上线 ${overview.openedStores} 家，优先跟进高意向商户` },
      { icon: "补", tone: "orange", title: "补齐签约资料", note: `${progress.value[1].value} 家待签约，资料齐后推动审核` },
      { icon: "报", tone: "green", title: "更新今日业绩", note: "手动填报会记录提交日志，便于负责人复盘" }
    ];
  }
  return [
    { icon: "学", tone: "red", title: "学习本周推荐话术", note: "统一口径，避免渠道乱发和重复解释" },
    { icon: "店", tone: "orange", title: "跟进门店上线进度", note: `${progressedStoreCount.value} 家已推进，重点盯资料和培训` },
    { icon: "问", tone: "green", title: "提交问题反馈", note: `${pendingFeedbackCount.value} 条处理中，反馈后总部闭环` }
  ];
});

const todos = computed(() => {
  const feedbackTodos = feedbacks.value.slice(0, 2).map((item) => ({
    title: item.title,
    note: `${item.store || "未关联门店"} ${item.owner || "待分配"}`,
    status: statusText(item.status)
  }));
  return feedbackTodos.length
    ? feedbackTodos
    : [{ title: "暂无待办", note: "当前没有待处理反馈", status: "完成" }];
});
const channelTasks = computed(() => {
  const riskStores = stores.value
    .filter((item) => item.status && item.status !== "已开业")
    .slice(0, 2)
    .map((item) => ({
      title: item.name,
      note: `${item.city || "未填城市"} · 当前阶段：${item.status}`,
      status: item.status?.includes("资料") ? "资料" : "跟进"
    }));
  return riskStores.length
    ? riskStores
    : [{ title: "门店进度正常", note: "暂无需要渠道补充的门店资料", status: "完成" }];
});

function go(url: string) {
  uni.switchTab({ url });
}

function shareMaterial(item?: MaterialRow) {
  uni.setClipboardData({
    data: `${item?.title || "豪急送素材"}：${item?.note || "可用于渠道沟通和招商跟进。"}`,
    success: () => uni.showToast({ title: "文案已复制", icon: "success" })
  });
}

function typeText(value?: string) {
  return ({ POSTER: "海报", SCRIPT: "话术", CASE: "案例", TRAINING: "培训", DOCUMENT: "文档", VIDEO: "视频" }[value || ""] || "素材");
}

onMounted(loadHome);

async function loadHome() {
  if (loadingHome.value) {
    return;
  }
  loadingHome.value = true;
  try {
    const [me, overviewData, materialRows, storePage, recentFeedbacks] = await Promise.all([
      request<{ roleCode?: string; channelType?: string }>({ url: "/auth/me" }),
      request<typeof overview>({ url: "/performance/overview" }),
      request<Array<Record<string, string>>>({ url: "/materials/mobile-visible" }),
      request<{ items: Array<Record<string, unknown>> }>({ url: "/stores" }),
      request<Array<Record<string, string>>>({ url: "/feedback/recent" })
    ]);
    activeRole.value = me.roleCode === "BD" ? "bd" : "channel";
    channelTypeName.value = me.channelType || "渠道端";
    materials.value = materialRows.filter((item) => !isSmokeRecord(item)).map((item) => ({
      id: String(item.id || item.title || ""),
      title: String(item.title || "未命名素材"),
      note: item.note ? String(item.note) : "",
      type: item.type ? String(item.type) : "",
      url: item.url ? String(item.url) : "",
      previewUrl: item.previewUrl ? String(item.previewUrl) : ""
    }));
    stores.value = (storePage.items || []).filter((item) => !isSmokeRecord(item, ["id", "name", "storeName", "externalId"])).map(normalizeStore);
    Object.assign(overview, {
      ...overviewData,
      openedStores: stores.value.filter((item) => item.status === "已开业" || item.status === "已上线").length,
      signedStores: stores.value.filter((item) => item.status !== "搁置").length,
      monthGoalRate: stores.value.length ? Math.round((stores.value.filter((item) => item.status === "已开业" || item.status === "已上线").length / stores.value.length) * 100) : 0
    });
    feedbacks.value = recentFeedbacks.filter((item) => !isSmokeRecord(item)).map((item) => ({
      title: String(item.title || "未命名反馈"),
      store: item.store,
      owner: item.owner,
      status: item.status
    }));
  } finally {
    loadingHome.value = false;
  }
}

function normalizeStore(item: Record<string, unknown>): StoreRow {
  return {
    id: String(item.id || item.storeId || item.name),
    name: String(item.name || item.storeName || "未命名门店"),
    city: item.city ? String(item.city) : "",
    status: String(item.status || item.storeStatus || "待签约"),
    responsibleBd: item.responsibleBd ? String(item.responsibleBd) : "",
    channelName: item.channelName ? String(item.channelName) : ""
  };
}

function statusText(value?: string) {
  return value === "PENDING" ? "待处理" : value === "RESOLVED" || value === "CLOSED" ? "已完成" : "处理中";
}

function isSmokeRecord(row: Record<string, unknown>, keys?: string[]) {
  const scopedKeys = keys ?? ["id", "title", "name", "store", "storeName", "message", "operatorName", "externalId"];
  return scopedKeys.some((key) => /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|测试BD|bd-demo/i.test(String(row[key] ?? "")));
}

function thumbnailUrlFor(value?: string) {
  if (!value) return "";
  const match = value.match(/^(.*\/samplePic\/)([^/?#]+)\.(png|jpe?g)([?#].*)?$/i);
  if (!match) return value;
  return `${match[1]}thumbs/${match[2]}.webp`;
}
</script>
