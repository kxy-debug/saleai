<template>
  <view class="mobile-login">
    <view class="login-poster">
      <image class="login-logo" :src="logoUrl" mode="widthFix" />
      <text class="login-kicker">销售赋能中台</text>
      <text class="login-title">让每一次拜访，都带着增长弹药</text>
      <text class="login-quote">{{ quote }}</text>
      <view class="poster-card">
        <text class="poster-tag">今日行动</text>
        <text class="poster-title">多拜访一家，就多一个增长样板</text>
        <view class="poster-stats">
          <view>
            <strong>素材</strong>
            <text>统一口径</text>
          </view>
          <view>
            <strong>AI</strong>
            <text>快速生成</text>
          </view>
        </view>
      </view>
    </view>

    <view class="login-panel">
      <text class="panel-title">欢迎登录</text>
      <text class="panel-subtitle">BD、渠道代理商、销售负责人统一入口</text>
      <input v-model="username" class="login-input" placeholder="账号" />
      <input v-model="password" class="login-input" password placeholder="密码" />
      <button class="primary-action login-submit" :loading="loading" @tap="submit">登录</button>
      <view class="demo-row">
        <button class="demo-chip" @tap="fillDemo('bd')">BD 演示</button>
        <button class="demo-chip" @tap="fillDemo('channel')">渠道演示</button>
        <button class="demo-chip" @tap="fillDemo('admin')">负责人</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { request } from "../../utils/request";

const quotes = [
  "今天多拜访一家门店上线，明天就多一个增长样板。",
  "把复杂留给系统，把行动留给销售。",
  "渠道不乱发，销售不空手，总部统一打样。"
];
const quote = computed(() => quotes[new Date().getDate() % quotes.length]);
const username = ref("bd");
const password = ref("admin123");
const loading = ref(false);
const logoUrl = "/saleai/haojisong-logo.png";

async function submit() {
  if (!username.value || !password.value) {
    uni.showToast({ title: "请输入账号和密码", icon: "none" });
    return;
  }
  loading.value = true;
  try {
    const data = await request<{ token: string }>({
      url: "/auth/login",
      method: "POST",
      data: { username: username.value, password: password.value },
      auth: false
    });
    uni.setStorageSync("haojisong_token", data.token);
    uni.switchTab({ url: "/pages/index/index" });
  } finally {
    loading.value = false;
  }
}

function fillDemo(type: "bd" | "channel" | "admin") {
  username.value = type;
  password.value = "admin123";
}
</script>
