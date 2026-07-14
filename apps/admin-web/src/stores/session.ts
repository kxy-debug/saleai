import { defineStore } from "pinia";
import { http } from "@/api/http";

export const useSessionStore = defineStore("session", {
  state: () => ({
    user: JSON.parse(localStorage.getItem("haojisong_user") || "null") as null | { displayName: string; roleCode: string },
    menus: JSON.parse(localStorage.getItem("haojisong_menus") || "[]") as string[]
  }),
  actions: {
    async hydrate() {
      if (!localStorage.getItem("haojisong_token")) {
        return;
      }
      if (this.user && this.menus.length) {
        return;
      }
      const { data } = await http.get("/auth/permissions");
      localStorage.setItem("haojisong_user", JSON.stringify(data.user));
      localStorage.setItem("haojisong_menus", JSON.stringify(data.menus || []));
      this.user = data.user;
      this.menus = data.menus || [];
    },
    async login(username: string, password: string) {
      const { data } = await http.post("/auth/login", { username, password });
      localStorage.setItem("haojisong_token", data.token);
      localStorage.setItem("haojisong_user", JSON.stringify(data.user));
      localStorage.setItem("haojisong_menus", JSON.stringify(data.menus || []));
      this.user = data.user;
      this.menus = data.menus || [];
    },
    logout() {
      localStorage.removeItem("haojisong_token");
      localStorage.removeItem("haojisong_user");
      localStorage.removeItem("haojisong_menus");
      this.user = null;
      this.menus = [];
    }
  }
});
