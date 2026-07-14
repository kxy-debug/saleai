<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <img :src="publicAsset('haojisong-logo.png')" alt="豪急送" />
      </div>
      <nav>
        <RouterLink v-for="item in nav" :key="item.path" :to="item.path">
          <component :is="item.icon" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>
    </aside>
    <main class="shell">
      <header class="topbar">
        <div>
          <strong>豪急送销售赋能中台</strong>
          <small>赋能销售 · 连接渠道 · 驱动增长</small>
        </div>
        <div class="top-actions">
          <el-button :icon="Search" circle />
          <el-badge :value="12">
            <el-button :icon="Bell" circle />
          </el-badge>
          <el-avatar :size="36">{{ avatarText }}</el-avatar>
          <span class="user-name">{{ session.user?.displayName || "未登录" }}</span>
          <el-button size="small" @click="logout">退出</el-button>
        </div>
      </header>
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { Bell, ChatDotRound, Files, HomeFilled, Odometer, Search, Service, TrendCharts, UserFilled } from "@element-plus/icons-vue";
import { useSessionStore } from "@/stores/session";

const session = useSessionStore();
const router = useRouter();
onMounted(() => {
  void session.hydrate();
});
const navItems = [
  { key: "dashboard", path: "/dashboard", label: "首页", icon: HomeFilled },
  { key: "channels", path: "/channels", label: "渠道/门店", icon: Odometer },
  { key: "materials", path: "/materials", label: "素材中心", icon: Files },
  { key: "ai", path: "/ai", label: "AI 销售助手", icon: ChatDotRound },
  { key: "performance", path: "/performance", label: "绩效看板", icon: TrendCharts },
  { key: "feedback", path: "/feedback", label: "问题反馈", icon: Service },
  { key: "personnel", path: "/personnel", label: "人员管理", icon: UserFilled }
];
const nav = computed(() => {
  if (!session.menus.length) return navItems;
  return navItems.filter((item) => session.menus.includes(item.key) || (item.key === "channels" && session.menus.includes("stores")));
});
const avatarText = computed(() => (session.user?.displayName || "豪").slice(0, 1));

function publicAsset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`.replace(/\/{2,}/g, "/");
}

function logout() {
  session.logout();
  router.push("/login");
}
</script>
