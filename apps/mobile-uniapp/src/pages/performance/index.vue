<template>
  <view class="app page-stack">
    <view class="page-header">
      <text class="eyebrow red">绩效填报</text>
      <text class="page-title">本周业绩提交</text>
      <text class="page-desc">手动填报签约、上线、拜访和回款，提交后立即生效。</text>
    </view>

    <view class="section">
      <view class="section-title">
        <text>{{ periodKey }}</text>
        <text class="status-chip">{{ submitted ? "已提交" : "草稿" }}</text>
      </view>
      <view class="report-form">
        <view v-for="field in fields" :key="field.key" class="report-row">
          <view>
            <text class="item-title">{{ field.label }}</text>
            <text class="item-note">{{ field.hint }}</text>
          </view>
          <input v-model="form[field.key]" class="number-input" type="number" />
        </view>
        <textarea v-model="remark" class="textarea" placeholder="本周重点进展、风险或需协同事项" />
        <button class="primary-action" @tap="submitReport">提交填报</button>
      </view>
    </view>

    <view class="section">
      <view class="section-title">
        <text>完成概览</text>
        <text class="link-muted">月目标 {{ monthTarget }} 家上线</text>
      </view>
      <view class="progress-bar">
        <view class="progress-bar-fill" :style="{ width: `${completionRate}%` }"></view>
      </view>
      <text class="summary-line">当前上线 {{ form.onlineStores || 0 }} 家，完成率 {{ completionRate }}%</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { request } from "../../utils/request";

type FieldKey = "signedStores" | "onlineStores" | "visitCount" | "paybackCount";

const fields: Array<{ key: FieldKey; label: string; hint: string }> = [
  { key: "signedStores", label: "签约门店", hint: "本周新增签约数" },
  { key: "onlineStores", label: "上线门店", hint: "已完成上线门店数" },
  { key: "visitCount", label: "拜访次数", hint: "有效拜访门店或渠道" },
  { key: "paybackCount", label: "回款门店", hint: "本周已回款门店数" }
];

const form = reactive<Record<FieldKey, number>>({
  signedStores: 0,
  onlineStores: 0,
  visitCount: 0,
  paybackCount: 0
});
const remark = ref("");
const periodKey = ref(currentWeekKey());
const targetUserId = ref("李仪航");
const monthTarget = ref(18);
const submitted = ref(false);

const completionRate = computed(() => Math.min(100, Math.round(((Number(form.onlineStores) || 0) / monthTarget.value) * 100)));

onMounted(async () => {
  const [me, overview] = await Promise.all([
    request<{ displayName?: string; username?: string }>({ url: "/auth/me" }),
    request<{ signedStores?: number; openedStores?: number }>({ url: "/performance/overview" })
  ]);
  targetUserId.value = me.displayName || me.username || "李仪航";
  monthTarget.value = Math.max(overview.signedStores || overview.openedStores || 1, 1);
});

async function submitReport() {
  await request({
    url: "/performance/submissions",
    method: "POST",
    data: {
      periodType: "WEEK",
      periodKey: periodKey.value,
      targetUserId: targetUserId.value,
      data: {
        signedStores: Number(form.signedStores) || 0,
        openedStores: Number(form.onlineStores) || 0,
        visitCount: Number(form.visitCount) || 0,
        paybackCount: Number(form.paybackCount) || 0
      },
      remark: remark.value
    }
  });
  submitted.value = true;
  uni.showToast({ title: "填报已提交", icon: "success" });
}

function currentWeekKey() {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), 0, 1);
  const pastDays = Math.floor((Number(now) - Number(firstDay)) / 86400000);
  const week = Math.ceil((pastDays + firstDay.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
}
</script>
