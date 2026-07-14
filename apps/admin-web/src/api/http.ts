import axios from "axios";
import { ElMessage } from "element-plus";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || `${import.meta.env.BASE_URL}api`;

export const http = axios.create({ baseURL: apiBaseUrl, timeout: 15000 });
let lastErrorText = "";
let lastErrorAt = 0;

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("haojisong_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const path = error.config?.url ? `（${error.config.url}）` : "";
    if (error.response?.status === 401) {
      localStorage.removeItem("haojisong_token");
      showHttpError("登录已过期，请重新登录");
      window.location.href = `${import.meta.env.BASE_URL}login`;
    } else {
      showHttpError(error.response?.data?.message || `请求失败，请稍后重试${path}`);
    }
    return Promise.reject(error);
  }
);

function showHttpError(message: string) {
  const now = Date.now();
  if (message === lastErrorText && now - lastErrorAt < 2500) {
    return;
  }
  lastErrorText = message;
  lastErrorAt = now;
  ElMessage.error(message);
}
