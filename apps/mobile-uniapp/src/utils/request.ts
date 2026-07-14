const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export function request<T>(options: {
  url: string;
  method?: "GET" | "POST";
  data?: Record<string, unknown>;
  auth?: boolean;
}) {
  return new Promise<T>((resolve, reject) => {
    const token = uni.getStorageSync("haojisong_token");
    if (options.auth !== false && !token) {
      uni.reLaunch({ url: "/pages/login/index" });
      reject(new Error("未登录"));
      return;
    }
    uni.request({
      url: `${API_BASE}${options.url}`,
      method: options.method ?? "GET",
      data: options.data,
      header: {
        Authorization: token ? `Bearer ${token}` : ""
      },
      success(response) {
        if (response.statusCode >= 200 && response.statusCode < 300) {
          resolve(response.data as T);
        } else {
          const message = parseErrorMessage(response.data) || "请求失败";
          if (response.statusCode === 401) {
            uni.removeStorageSync("haojisong_token");
            uni.reLaunch({ url: "/pages/login/index" });
          }
          uni.showToast({ title: message, icon: "none" });
          reject(response.data);
        }
      },
      fail(error) {
        uni.showToast({ title: "网络异常", icon: "none" });
        reject(error);
      }
    });
  });
}

function parseErrorMessage(data: unknown) {
  if (typeof data === "string") {
    return data;
  }
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    return Array.isArray(message) ? message[0] : String(message || "");
  }
  return "";
}
