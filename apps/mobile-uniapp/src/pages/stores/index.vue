<template>
  <view class="app page-stack">
    <view class="page-header">
      <text class="eyebrow red">门店进度</text>
      <text class="page-title">{{ pageTitle }}</text>
      <text class="page-desc">{{ pageDesc }}</text>
    </view>

    <view class="scope-card">
      <view>
        <text class="item-title">{{ scopeTitle }}</text>
        <text class="item-note">{{ scopeNote }}</text>
      </view>
      <text class="status-chip">{{ roleLabel }}</text>
    </view>

    <view class="progress-grid sectionless">
      <view v-for="item in summary" :key="item.label" class="progress-cell white">
        <strong>{{ item.value }}</strong>
        <text>{{ item.label }}</text>
      </view>
    </view>

    <view v-if="activeRole === 'channel'" class="section">
      <view class="section-title">
        <text>新增门店线索</text>
        <text class="status-chip">提交给BD</text>
      </view>
      <view class="report-form">
        <input v-model="leadForm.name" class="plain-input" placeholder="门店名称" />
        <input v-model="leadForm.city" class="plain-input" placeholder="城市" />
        <input v-model="leadForm.contact" class="plain-input" placeholder="联系人/电话" />
        <button class="primary-action" @tap="submitLead">提交线索</button>
      </view>
    </view>

    <view class="segmented">
      <button
        v-for="status in statuses"
        :key="status"
        :class="['segment', activeStatus === status ? 'segment-active' : '']"
        @tap="activeStatus = status"
      >
        {{ status }}
      </button>
    </view>

    <view class="section flush">
      <view v-if="loading" class="empty-state">正在加载门店进度...</view>
      <view v-else-if="filteredStores.length === 0" class="empty-state">暂无该状态门店</view>
      <view v-for="store in filteredStores" v-else :key="store.id" class="store-card">
        <view class="store-card-head">
          <view>
            <text class="item-title">{{ store.name }}</text>
            <text class="item-note">{{ store.city || "未填城市" }}  {{ store.channel || store.responsibleBd || "待分配" }}</text>
          </view>
          <text class="status-chip">{{ store.status }}</text>
        </view>
        <view class="checklist">
          <view v-for="step in store.steps" :key="step.label" class="check-row">
            <text :class="['dot', step.done ? 'dot-done' : '']"></text>
            <text>{{ step.label }}</text>
          </view>
        </view>
        <view class="store-actions">
          <button v-if="activeRole === 'bd'" class="ghost-button" @tap="advanceStore(store)">推进</button>
          <button v-else class="ghost-button" @tap="goFeedback(store)">反馈</button>
          <button class="ghost-button" @tap="loadChecklist(store)">清单</button>
          <button class="primary-action compact" @tap="markFollow(store)">记录跟进</button>
        </view>
      </view>
    </view>

    <view v-if="activeChecklist" class="section">
      <view class="section-title">
        <text>{{ activeChecklist.storeName }} 开店清单</text>
        <text class="link-muted" @tap="activeChecklist = null">收起</text>
      </view>
      <view class="checklist">
        <view v-for="step in activeChecklist.items" :key="step.key" class="check-row">
          <text :class="['dot', step.done ? 'dot-done' : '']"></text>
          <view>
            <text>{{ step.label }}</text>
            <text class="item-note">{{ step.description }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { request } from "../../utils/request";

type StoreRow = {
  id: string;
  name: string;
  city?: string;
  channel?: string;
  responsibleBd?: string;
  status: string;
  remark?: string;
  steps: Array<{ label: string; done: boolean }>;
};
type ChecklistItem = { key: string; label: string; description: string; done: boolean };

const statusFlow = ["待签约", "收集建店资料", "收集商品资料", "资料全部收集", "已开业"];
const statuses = ["全部", ...statusFlow, "搁置"];
const activeStatus = ref("全部");
const loading = ref(false);
const stores = ref<StoreRow[]>([]);
const activeRole = ref<"bd" | "channel">("channel");
const leadForm = ref({ name: "", city: "济南", contact: "" });
const activeChecklist = ref<null | { storeName: string; items: ChecklistItem[] }>(null);
const roleLabel = computed(() => (activeRole.value === "bd" ? "BD端" : "渠道端"));
const pageTitle = computed(() => (activeRole.value === "bd" ? "我的门店推进" : "我的门店进度"));
const pageDesc = computed(() =>
  activeRole.value === "bd"
    ? "按状态推进建店资料、回款、上线和出单进度。"
    : "渠道只查看自己相关门店，可记录协同跟进和提交问题反馈。"
);
const scopeTitle = computed(() => (activeRole.value === "bd" ? "只看我负责的门店" : "只看本渠道相关门店"));
const scopeNote = computed(() =>
  activeRole.value === "bd"
    ? "推进动作会进入门店操作日志，负责人可在后台追踪。"
    : "渠道侧不直接变更核心状态，协同信息会同步给对应 BD。"
);

const summary = computed(() => [
  { label: "待签约", value: stores.value.filter((item) => item.status === "待签约").length },
  { label: "资料推进", value: stores.value.filter((item) => item.status.includes("资料")).length },
  { label: "已开业", value: stores.value.filter((item) => item.status === "已开业").length }
]);

const filteredStores = computed(() => {
  if (activeStatus.value === "全部") return stores.value;
  return stores.value.filter((store) => store.status === activeStatus.value);
});

onShow(loadStores);

async function loadStores() {
  loading.value = true;
  try {
    const [me, result] = await Promise.all([
      request<{ roleCode?: string }>({ url: "/auth/me" }),
      request<{ items: Array<Record<string, unknown>> }>({ url: "/stores" })
    ]);
    activeRole.value = me.roleCode === "BD" ? "bd" : "channel";
    stores.value = (result.items || [])
      .filter((item) => !isSmokeRecord(item, ["id", "name", "storeName", "externalId"]))
      .map(normalizeStore);
  } finally {
    loading.value = false;
  }
}

async function markFollow(store: StoreRow) {
  const result = await request<{ store: Record<string, unknown> }>({
    url: `/stores/${store.id}/progress`,
    method: "POST",
    data: {
      status: store.status,
      remark: `移动端记录跟进：${store.name} 当前阶段 ${store.status}`
    }
  });
  const updated = normalizeStore(result.store);
  stores.value = stores.value.map((item) => (item.id === updated.id ? updated : item));
  uni.showToast({ title: "跟进已记录", icon: "success" });
}

async function submitLead() {
  if (!leadForm.value.name.trim()) {
    uni.showToast({ title: "请填写门店名称", icon: "none" });
    return;
  }
  const result = await request<{ store: Record<string, unknown> }>({
    url: "/stores/leads",
    method: "POST",
    data: {
      name: leadForm.value.name,
      city: leadForm.value.city,
      contact: leadForm.value.contact,
      remark: "渠道端提交"
    }
  });
  stores.value.unshift(normalizeStore(result.store));
  leadForm.value = { name: "", city: "济南", contact: "" };
  uni.showToast({ title: "线索已提交", icon: "success" });
}

async function loadChecklist(store: StoreRow) {
  const data = await request<{ storeName: string; items: Array<Record<string, string | boolean>> }>({
    url: `/stores/${store.id}/checklist`
  });
  activeChecklist.value = {
    storeName: data.storeName,
    items: data.items.map((item) => ({
      key: String(item.key ?? item.label ?? Date.now()),
      label: String(item.label ?? ""),
      description: String(item.description ?? ""),
      done: Boolean(item.done)
    }))
  };
}

async function advanceStore(store: StoreRow) {
  const currentIndex = Math.max(0, statusFlow.indexOf(store.status));
  const nextStatus = statusFlow[Math.min(currentIndex + 1, statusFlow.length - 1)];
  if (nextStatus === store.status) {
    uni.showToast({ title: "已是最终状态", icon: "none" });
    return;
  }
  const result = await request<{ store: Record<string, unknown> }>({
    url: `/stores/${store.id}/progress`,
    method: "POST",
    data: {
      status: nextStatus,
      remark: `BD移动端推进：${store.status} -> ${nextStatus}`
    }
  });
  const updated = normalizeStore(result.store);
  stores.value = stores.value.map((item) => (item.id === updated.id ? updated : item));
  uni.showToast({ title: "进度已更新", icon: "success" });
}

function goFeedback(store: StoreRow) {
  uni.switchTab({ url: "/pages/feedback/index" });
  uni.setStorageSync("haojisong_feedback_store", store.name);
}

function normalizeStore(raw: Record<string, unknown>): StoreRow {
  const status = String(raw.storeStatus || raw.status || "待签约");
  return {
    id: String(raw.id || raw.storeId || Date.now()),
    name: String(raw.storeName || raw.name || "未命名门店"),
    city: optionalString(raw.city),
    channel: optionalString(raw.channelName || raw.channel),
    responsibleBd: optionalString(raw.responsibleBd || raw.ownerBd),
    status,
    remark: optionalString(raw.remark),
    steps: buildSteps(status)
  };
}

function buildSteps(status: string) {
  const order = Math.max(0, statusFlow.indexOf(status));
  return [
    { label: "合同", done: order >= 1 },
    { label: "建店资料", done: order >= 1 },
    { label: "门头照片", done: order >= 1 },
    { label: "平台配置", done: order >= 2 },
    { label: "商品资料", done: order >= 2 },
    { label: "培训", done: order >= 3 },
    { label: "上线开业", done: order >= 4 }
  ];
}

function optionalString(value: unknown) {
  return value ? String(value) : "";
}

function isSmokeRecord(row: Record<string, unknown>, keys?: string[]) {
  const scopedKeys = keys ?? ["id", "name", "storeName", "message", "operatorName", "externalId"];
  return scopedKeys.some((key) => /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|测试BD|bd-demo/i.test(String(row[key] ?? "")));
}
</script>
