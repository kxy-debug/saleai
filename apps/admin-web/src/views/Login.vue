<template>
  <div class="login-page">
    <section class="login-hero">
      <div class="login-copy">
        <img class="hero-logo" :src="publicAsset('haojisong-logo.png')" alt="豪急送" />
        <h1>豪急送销售赋能中台</h1>
        <p>赋能销售 · 连接渠道 · 驱动增长</p>
        <blockquote>{{ quote }}</blockquote>
        <div class="login-proof">
          <span><strong>统一素材</strong><small>渠道不乱发</small></span>
          <span><strong>AI 生成</strong><small>文案可审核</small></span>
          <span><strong>进度看板</strong><small>增长可追踪</small></span>
        </div>
      </div>
      <div class="login-poster-stage">
        <article
          v-for="(poster, index) in posters"
          :key="poster.title"
          :class="['login-poster-card', `login-poster-card-${index}`]"
        >
          <img v-if="!brokenPosters.includes(poster.title)" :src="poster.image" :alt="poster.title" @error="markPosterBroken(poster.title)" />
          <div v-else class="login-poster-fallback">
            <img :src="publicAsset('haojisong-logo.png')" alt="豪急送" />
            <span>{{ poster.title }}</span>
          </div>
          <div>
            <strong>{{ poster.title }}</strong>
            <small>{{ poster.meta }}</small>
          </div>
        </article>
      </div>
    </section>
    <el-card class="login-card" shadow="always">
      <div class="login-card-title">
        <strong>欢迎登录</strong>
        <small>豪急送销售赋能中台</small>
      </div>
      <el-form @submit.prevent="submit">
        <el-form-item>
          <el-input v-model="username" size="large" placeholder="请输入手机号/账号" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="password" size="large" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        <el-button type="primary" size="large" class="login-button" :loading="loading" @click="submit">登录</el-button>
      </el-form>
      <small class="hint">演示账号：admin / admin123</small>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useSessionStore } from "@/stores/session";

const quotes = [
  "今天多拜访一家门店上线，明天就多一个增长样板。",
  "每一次跟进，都是渠道信任的累积。",
  "把复杂留给系统，把行动留给销售。"
];
const posters = [
  { title: "0风险开店宣传", meta: "朋友圈招商素材", image: publicAsset("samplePic/thumbs/0 风险开店宣传 1.webp") },
  { title: "渠道签约案例", meta: "代理商沟通样板", image: publicAsset("samplePic/thumbs/渠道签约案例.webp") },
  { title: "门店100单案例", meta: "门店增长证明", image: publicAsset("samplePic/thumbs/100 单案例.webp") }
];
const quote = computed(() => quotes[new Date().getDate() % quotes.length]);
const brokenPosters = ref<string[]>([]);
const username = ref("admin");
const password = ref("admin123");
const loading = ref(false);
const session = useSessionStore();
const router = useRouter();

function publicAsset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`.replace(/\/{2,}/g, "/");
}

function markPosterBroken(title: string) {
  if (!brokenPosters.value.includes(title)) {
    brokenPosters.value = [...brokenPosters.value, title];
  }
}

async function submit() {
  loading.value = true;
  try {
    await session.login(username.value, password.value);
    router.push("/dashboard");
  } finally {
    loading.value = false;
  }
}
</script>
