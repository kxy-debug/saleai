<template>
  <view class="app page-stack">
    <view class="page-header">
      <text class="eyebrow red">问题反馈</text>
      <text class="page-title">提交与跟踪</text>
      <text class="page-desc">渠道和门店问题可快速提交，BD 跟进处理状态。</text>
    </view>

    <view class="section">
      <view class="section-title">
        <text>新建反馈</text>
        <text class="status-chip">自动分配BD</text>
      </view>
      <view class="report-form">
        <input v-model="form.title" class="plain-input" placeholder="问题标题" />
        <input v-model="form.store" class="plain-input" placeholder="关联门店" />
        <textarea v-model="form.description" class="textarea" placeholder="请描述问题、影响和期望处理方式" />
        <button class="primary-action" @tap="submitFeedback">提交反馈</button>
      </view>
    </view>

    <view class="section flush">
      <view class="section-title padded">
        <text>处理中的问题</text>
        <text class="link-muted">共 {{ feedbacks.length }} 条</text>
      </view>
      <view v-if="feedbacks.length === 0" class="empty-state">暂无反馈记录</view>
      <view v-for="item in feedbacks" :key="item.title" class="list-card">
        <view class="list-main">
          <text class="item-title">{{ item.title }}</text>
          <text class="item-note">{{ item.store }}  {{ item.owner }}</text>
        </view>
        <view class="vertical-actions">
          <text class="status-chip">{{ item.status }}</text>
          <button v-if="item.rawStatus === 'RESOLVED' || item.rawStatus === 'CLOSED'" class="text-action" @tap="rateFeedback(item)">评分</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { request } from "../../utils/request";

const form = reactive({
  title: "",
  store: "",
  description: ""
});

const feedbacks = ref<Array<Record<string, string>>>([]);

onShow(() => {
  const storeName = uni.getStorageSync("haojisong_feedback_store");
  if (storeName) {
    form.store = String(storeName);
    form.title = form.title || `${storeName} 问题反馈`;
    uni.removeStorageSync("haojisong_feedback_store");
  }
});

async function submitFeedback() {
  if (!form.title.trim()) {
    uni.showToast({ title: "请填写标题", icon: "none" });
    return;
  }
  const item = await request<Record<string, string>>({
    url: "/feedback",
    method: "POST",
    data: {
      title: form.title,
      store: form.store,
      description: form.description
    }
  });
  feedbacks.value.unshift(normalizeFeedback(item));
  form.title = "";
  form.store = "";
  form.description = "";
  uni.showToast({ title: "反馈已提交", icon: "success" });
}

function normalizeFeedback(item: Record<string, string>) {
  return {
    id: item.id,
    title: item.title,
    store: item.store || item.submitter || "未关联门店",
    owner: item.owner || "李仪航",
    status: statusText(item.status),
    rawStatus: item.status
  };
}

async function rateFeedback(item: Record<string, string>) {
  await request({
    url: `/feedback/${item.id}/rate`,
    method: "POST",
    data: { score: 5, comment: "处理及时，问题已闭环" }
  });
  uni.showToast({ title: "已评分", icon: "success" });
}

function statusText(value?: string) {
  if (value === "PENDING") return "待处理";
  if (value === "RESOLVED" || value === "CLOSED") return "已完成";
  return "处理中";
}

onMounted(async () => {
  const data = await request<Array<Record<string, string>>>({ url: "/feedback/recent" });
  feedbacks.value = data.filter((item) => !isSmokeRecord(item)).map(normalizeFeedback);
});

function isSmokeRecord(row: Record<string, unknown>) {
  return ["id", "title", "store", "description", "owner"].some((key) =>
    /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|测试BD|bd-demo/i.test(String(row[key] ?? ""))
  );
}
</script>
