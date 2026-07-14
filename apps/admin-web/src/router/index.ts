import { createRouter, createWebHistory } from "vue-router";
import MainLayout from "@/layouts/MainLayout.vue";
import AiCenter from "@/views/AiCenter.vue";
import Channels from "@/views/Channels.vue";
import Dashboard from "@/views/Dashboard.vue";
import Feedback from "@/views/Feedback.vue";
import Login from "@/views/Login.vue";
import Materials from "@/views/Materials.vue";
import Performance from "@/views/Performance.vue";
import Personnel from "@/views/Personnel.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/login", component: Login },
    {
      path: "/",
      component: MainLayout,
      redirect: "/dashboard",
      children: [
        { path: "dashboard", component: Dashboard },
        { path: "channels", component: Channels },
        { path: "materials", component: Materials },
        { path: "ai", component: AiCenter },
        { path: "performance", component: Performance },
        { path: "feedback", component: Feedback },
        { path: "personnel", component: Personnel }
      ]
    }
  ]
});

router.beforeEach((to) => {
  if (to.path !== "/login" && !localStorage.getItem("haojisong_token")) {
    return "/login";
  }
});

export default router;
