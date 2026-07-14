<template>
  <section class="page">
    <div class="page-heading">
      <div><h2>素材中心</h2><p>销售话术、培训资料、海报模板和商家合同模板统一管理。</p></div>
      <div class="heading-actions">
        <el-button @click="batchImportVisible = true">批量导入</el-button>
        <el-upload action="#" :auto-upload="false" :show-file-list="false" :on-change="handleMaterialFile">
          <el-button type="primary" :loading="uploading">上传素材</el-button>
        </el-upload>
      </div>
    </div>
    <el-card shadow="never" class="panel material-control-panel">
      <el-form :model="filters" class="material-control-form" label-width="72px">
        <el-form-item label="分类">
          <el-select v-model="filters.category" placeholder="全部分类" clearable>
            <el-option label="海报" value="poster" />
            <el-option label="话术" value="script" />
            <el-option label="合同" value="contract" />
            <el-option label="培训" value="training" />
            <el-option label="视频" value="video" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable>
            <el-option label="草稿" value="draft" />
            <el-option label="已发布" value="published" />
            <el-option label="待审核" value="reviewing" />
          </el-select>
        </el-form-item>
        <el-form-item label="可见范围">
          <el-select v-model="filters.visibility" placeholder="全部范围" clearable>
            <el-option label="后台可见" value="admin" />
            <el-option label="渠道可见" value="channel" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" placeholder="素材标题/标签" clearable />
        </el-form-item>
        <div class="filter-actions">
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="primary" :loading="loading" @click="loadMaterials">查询</el-button>
        </div>
        <el-divider class="material-control-divider" />
        <el-form-item label="上传类型">
          <el-select v-model="uploadForm.type">
            <el-option label="海报" value="POSTER" />
            <el-option label="话术" value="SCRIPT" />
            <el-option label="案例" value="CASE" />
            <el-option label="培训" value="TRAINING" />
            <el-option label="文档" value="DOCUMENT" />
            <el-option label="视频" value="VIDEO" />
          </el-select>
        </el-form-item>
        <el-form-item label="文档分类">
          <el-select v-model="uploadForm.category" :disabled="uploadForm.type !== 'DOCUMENT'">
            <el-option label="商家合同模板" value="MERCHANT_CONTRACT_TEMPLATE" />
            <el-option label="培训资料" value="TRAINING" />
            <el-option label="其他" value="OTHER" />
          </el-select>
        </el-form-item>
        <div class="material-policy-inline">
          渠道侧仅开放商家合同模板下载；其他合同、政策、结算类资料不会进入渠道端。
        </div>
      </el-form>
    </el-card>
    <div class="material-summary">
      <button
        v-for="item in materialSummary"
        :key="item.key"
        :class="['material-summary-item', filters.category === item.key ? 'material-summary-active' : '']"
        @click="filters.category = filters.category === item.key ? '' : item.key"
      >
        <strong>{{ item.count }}</strong>
        <span>{{ item.label }}</span>
      </button>
    </div>
    <div v-loading="loading" class="card-grid">
      <el-card v-for="item in filteredMaterials" :key="item.id" class="resource-card" shadow="never">
        <div :class="['resource-cover', item.previewUrl ? 'resource-cover-image' : '', `resource-cover-${item.type.toLowerCase()}`]">
          <img v-if="item.previewUrl" :src="thumbnailUrlFor(item.previewUrl)" :alt="item.title" loading="lazy" />
          <span v-else class="cover-label">{{ typeText(item.type) }}</span>
        </div>
        <div class="resource-info">
          <div class="resource-main">
            <strong>{{ item.title }}</strong>
            <el-tag :type="materialStatusType(item)" effect="light">{{ materialStatusText(item) }}</el-tag>
          </div>
          <small>{{ item.note }}</small>
          <div class="resource-meta">
            <span>{{ item.owner }}</span>
            <span>{{ item.updatedAt }}</span>
          </div>
        </div>
        <div class="card-actions">
          <el-button link type="primary" @click="openPreview(item)">{{ item.url ? "预览" : "查看" }}</el-button>
          <el-button v-if="item.url" link @click="openMaterialUrl(item)">打开</el-button>
          <el-button v-if="item.url" link type="primary" @click="downloadMaterial(item)">下载</el-button>
          <el-button link @click="openEditor(item)">编辑</el-button>
          <el-button v-if="item.reviewStatus !== 'PENDING' && item.status !== 'PUBLISHED'" link @click="transitionMaterial(item, 'SUBMIT_REVIEW')">
            送审
          </el-button>
          <el-button v-if="item.reviewStatus === 'PENDING'" link type="primary" @click="transitionMaterial(item, 'APPROVE')">
            审核发布
          </el-button>
          <el-button v-if="item.reviewStatus === 'PENDING'" link type="danger" @click="transitionMaterial(item, 'REJECT')">
            驳回
          </el-button>
          <el-button v-if="item.status === 'PUBLISHED'" link @click="transitionMaterial(item, 'UNPUBLISH')">下架</el-button>
        </div>
      </el-card>
    </div>
    <el-empty v-if="!loading && filteredMaterials.length === 0" description="暂无素材，上传后可在这里管理发布状态" />
    <el-card class="panel material-log compact-log" shadow="never">
      <template #header>
        <div class="panel-title">
          <div>
            <strong>最近操作</strong>
            <small>默认展示最新 {{ visibleMaterialLogs.length }} 条，展开后滚动查看</small>
          </div>
          <div class="heading-actions">
            <el-button link @click="showAllLogs = !showAllLogs">{{ showAllLogs ? "收起" : "查看全部" }}</el-button>
            <el-button link @click="loadMaterialLogs">刷新</el-button>
          </div>
        </div>
      </template>
      <div :class="['log-list', showAllLogs ? 'log-list-expanded' : '']">
        <div v-for="log in visibleMaterialLogs" :key="log.id" class="log-item">
          <span>{{ log.content }}</span>
          <small>{{ log.time }}</small>
        </div>
      </div>
    </el-card>
    <el-card class="panel material-policy" shadow="never">
      <template #header><strong>资料权限边界</strong></template>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="渠道侧合同">
          仅开放商家合同模板下载
        </el-descriptions-item>
        <el-descriptions-item label="后台上传类型">
          {{ uploadPolicy.acceptedTypes.join(" / ") }}
        </el-descriptions-item>
        <el-descriptions-item label="渠道侧隐藏">
          {{ uploadPolicy.hiddenFromChannel.join(" / ") }}
        </el-descriptions-item>
      </el-descriptions>
    </el-card>
    <el-dialog v-model="previewVisible" title="素材预览" width="760px">
      <div v-if="activeMaterial" class="material-preview">
        <div v-if="isImageMaterial(activeMaterial)" class="preview-asset image-preview">
          <img :src="previewUrlFor(activeMaterial)" :alt="activeMaterial.title" />
        </div>
        <video v-else-if="activeMaterial.type === 'VIDEO' && activeMaterial.url" :src="previewUrlFor(activeMaterial)" class="preview-video" controls />
        <iframe v-else-if="isDocumentPreview(activeMaterial)" class="preview-frame" :src="previewUrlFor(activeMaterial)" />
        <div v-else class="preview-placeholder">{{ typeText(activeMaterial.type) }}</div>
        <h3>{{ activeMaterial.title }}</h3>
        <p>{{ activeMaterial.note }}</p>
        <pre v-if="activeMaterial.content">{{ activeMaterial.content }}</pre>
        <el-empty v-else-if="!activeMaterial.url" description="该素材暂无文件或正文，请编辑补充内容后再预览" />
        <el-descriptions :column="1" border>
          <el-descriptions-item label="类型">{{ typeText(activeMaterial.type) }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ materialStatusText(activeMaterial) }}</el-descriptions-item>
          <el-descriptions-item label="负责人">{{ activeMaterial.owner }}</el-descriptions-item>
          <el-descriptions-item v-if="activeMaterial.url" label="文件地址">
            <el-button link type="primary" @click="openMaterialUrl(activeMaterial)">新窗口打开</el-button>
            <el-button link type="primary" @click="downloadMaterial(activeMaterial)">下载</el-button>
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
    <el-dialog v-model="batchImportVisible" title="批量导入素材" width="560px">
      <el-alert title="可一次选择多份素材，系统会按当前上传类型保存为草稿，审核发布后进入增长素材中心。" type="info" :closable="false" />
      <el-upload
        action="#"
        multiple
        drag
        :auto-upload="false"
        :show-file-list="true"
        :on-change="handleBatchMaterialFile"
      >
        <div class="upload-title">拖拽或点击选择素材文件</div>
        <div class="upload-note">支持图片、文档、视频等；导入后默认草稿状态。</div>
      </el-upload>
      <template #footer>
        <el-button @click="batchImportVisible = false">关闭</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="editorVisible" title="编辑素材" width="620px">
      <el-form :model="editForm" label-width="88px">
        <el-form-item label="标题" required>
          <el-input v-model="editForm.title" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="editForm.type">
            <el-option label="海报" value="POSTER" />
            <el-option label="话术" value="SCRIPT" />
            <el-option label="案例" value="CASE" />
            <el-option label="培训" value="TRAINING" />
            <el-option label="文档" value="DOCUMENT" />
            <el-option label="视频" value="VIDEO" />
          </el-select>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="editForm.note" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="正文">
          <el-input v-model="editForm.content" type="textarea" :rows="6" />
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="editForm.owner" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingMaterial" @click="saveMaterialEdit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { ElMessage, type UploadFile } from "element-plus";
import { http } from "@/api/http";

interface MaterialItem extends Record<string, unknown> {
  id: string;
  title: string;
  type: string;
  category?: string;
  status: string;
  reviewStatus?: string;
  note: string;
  owner: string;
  updatedAt: string;
  content?: string;
  url?: string;
  previewUrl?: string;
}

const filters = ref({
  category: "",
  status: "",
  visibility: "",
  keyword: ""
});

const materials = ref<MaterialItem[]>([]);
const materialLogs = ref<Array<{ id: string; time: string; content: string }>>([]);
const showAllLogs = ref(false);
const loading = ref(false);
const uploading = ref(false);
const savingMaterial = ref(false);
const batchImportVisible = ref(false);
const previewVisible = ref(false);
const editorVisible = ref(false);
const activeMaterial = ref<MaterialItem | null>(null);
const activePreviewUrl = ref("");
const editForm = ref({
  id: "",
  title: "",
  type: "SCRIPT",
  note: "",
  content: "",
  owner: "运营中心"
});
const uploadForm = ref({
  type: "DOCUMENT",
  category: "OTHER"
});

const uploadPolicy = ref({
  acceptedTypes: ["poster", "script", "case", "training", "merchant_contract_template", "video", "other"],
  hiddenFromChannel: ["internal_contract", "policy", "settlement_policy"]
});

onMounted(async () => {
  await Promise.all([loadUploadPolicy(), loadMaterials(), loadMaterialLogs()]);
});

watch(previewVisible, (visible) => {
  if (!visible && activePreviewUrl.value) {
    URL.revokeObjectURL(activePreviewUrl.value);
    activePreviewUrl.value = "";
  }
});

async function handleMaterialFile(file: UploadFile) {
  if (!file.raw) {
    return;
  }
  uploading.value = true;
  try {
    const form = new FormData();
    form.append("file", file.raw);
    const { data: fileAsset } = await http.post<{ id: string; originalName: string; url?: string; mimeType?: string }>("/files/upload", form);
    await http.post("/materials", {
      title: fileAsset.originalName,
      type: uploadForm.value.type,
      category: uploadForm.value.type === "DOCUMENT" ? uploadForm.value.category : undefined,
      fileAssetId: fileAsset.id,
      url: fileAsset.url,
      previewUrl: isImageName(fileAsset.originalName) ? fileAsset.url : undefined,
      mimeType: fileAsset.mimeType
    });
    await loadMaterials();
    materialLogs.value.unshift({
      id: `local-${Date.now()}`,
      time: new Date().toISOString().replace("T", " ").slice(0, 16),
      content: `上传素材：${fileAsset.originalName}`
    });
    ElMessage.success("素材已上传，默认保存为草稿");
  } catch (error) {
    ElMessage.error(uploadErrorText(error));
  } finally {
    uploading.value = false;
  }
}

async function handleBatchMaterialFile(file: UploadFile) {
  await handleMaterialFile(file);
}

const filteredMaterials = computed(() => {
  const keyword = filters.value.keyword.trim();
  return materials.value.filter((item) => {
    return (
      (!filters.value.category || categoryMatch(item, filters.value.category)) &&
      (!filters.value.status || statusMatch(item, filters.value.status)) &&
      (!filters.value.visibility || visibilityMatch(item, filters.value.visibility)) &&
      (!keyword || [item.title, item.note, item.owner, item.type].join(" ").includes(keyword))
    );
  });
});
const visibleMaterialLogs = computed(() => (showAllLogs.value ? materialLogs.value : materialLogs.value.slice(0, 3)));
const materialSummary = computed(() => {
  const items = [
    { key: "poster", label: "海报" },
    { key: "script", label: "话术" },
    { key: "training", label: "培训" },
    { key: "video", label: "视频" },
    { key: "contract", label: "合同" }
  ];
  return items.map((item) => ({
    ...item,
    count: materials.value.filter((material) => categoryMatch(material, item.key)).length
  }));
});

async function loadMaterials() {
  loading.value = true;
  try {
    const { data } = await http.get<Array<Record<string, unknown>>>("/materials/featured");
    materials.value = data.map(normalizeMaterial);
  } finally {
    loading.value = false;
  }
}

async function loadUploadPolicy() {
  const { data } = await http.get<typeof uploadPolicy.value>("/materials/upload-policy");
  uploadPolicy.value = data;
}

function resetFilters() {
  filters.value = {
    category: "",
    status: "",
    visibility: "",
    keyword: ""
  };
}

function normalizeMaterial(item: Record<string, unknown>): MaterialItem {
  const status = String(item.status ?? item.publishStatus ?? "DRAFT");
  const updatedAt = String(item.updatedAt ?? item.createdAt ?? new Date().toISOString()).replace("T", " ").slice(0, 10);
  return {
    ...item,
    id: String(item.id ?? item.title ?? Date.now()),
    title: String(item.title ?? ""),
    type: String(item.type ?? "DOCUMENT"),
    category: item.category ? String(item.category) : undefined,
    status,
    reviewStatus: String(item.reviewStatus ?? (item.tags as { reviewStatus?: string } | undefined)?.reviewStatus ?? ""),
    note: String(item.note ?? "上传后默认草稿，审核发布后进入对应端可见范围"),
    owner: String(item.owner ?? "运营中心"),
    updatedAt,
    content: item.content ? String(item.content) : String((item.tags as { content?: string } | undefined)?.content ?? ""),
    url: item.url ? String(item.url) : "",
    previewUrl: item.previewUrl ? String(item.previewUrl) : ""
  };
}

function typeText(value: string) {
  return (
    {
      POSTER: "海报",
      SCRIPT: "话术",
      CASE: "案例",
      TRAINING: "培训",
      DOCUMENT: "文档",
      VIDEO: "视频"
    }[value] || value
  );
}

function statusText(value: string) {
  return (
    {
      DRAFT: "草稿",
      PUBLISHED: "已发布",
      UNPUBLISHED: "未发布",
      ARCHIVED: "已归档"
    }[value] || value
  );
}

function statusType(value: string) {
  return value === "PUBLISHED" ? "success" : value === "DRAFT" ? "info" : "warning";
}

function materialStatusText(item: MaterialItem) {
  if (item.reviewStatus === "PENDING") {
    return "待审核";
  }
  if (item.reviewStatus === "REJECTED") {
    return "已驳回";
  }
  return statusText(item.status);
}

function materialStatusType(item: MaterialItem) {
  if (item.reviewStatus === "PENDING") {
    return "warning";
  }
  if (item.reviewStatus === "REJECTED") {
    return "danger";
  }
  return statusType(item.status);
}

async function transitionMaterial(item: MaterialItem, action: string) {
  const { data } = await http.post<{ accepted: boolean; message: string; material: Record<string, unknown> }>(
    `/materials/${item.id}/transition`,
    { action }
  );
  if (data.accepted) {
    ElMessage.success(data.message);
    await Promise.all([loadMaterials(), loadMaterialLogs()]);
  } else {
    ElMessage.warning(data.message);
  }
}

async function openPreview(item: MaterialItem) {
  activeMaterial.value = item;
  previewVisible.value = true;
  await prepareAuthenticatedPreview(item);
}

function openEditor(item: MaterialItem) {
  activeMaterial.value = item;
  editForm.value = {
    id: item.id,
    title: item.title,
    type: item.type,
    note: item.note,
    content: item.content || "",
    owner: item.owner
  };
  editorVisible.value = true;
}

async function openMaterialUrl(item: MaterialItem) {
  if (item.url) {
    window.open(await materialObjectUrl(item), "_blank");
  }
}

async function downloadMaterial(item: MaterialItem) {
  if (!item.url) {
    ElMessage.warning("该素材暂无可下载文件");
    return;
  }
  const href = await materialObjectUrl(item);
  const link = document.createElement("a");
  link.href = href;
  link.download = downloadName(item);
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function downloadName(item: MaterialItem) {
  const ext = extensionFromUrl(item.url || "");
  return `${item.title || "素材"}${ext && !item.title.endsWith(ext) ? ext : ""}`;
}

function extensionFromUrl(value: string) {
  const clean = value.split("?")[0].split("#")[0];
  const match = clean.match(/\.[a-z0-9]+$/i);
  return match?.[0] || "";
}

function previewUrlFor(item: MaterialItem) {
  return activePreviewUrl.value || item.previewUrl || item.url || "";
}

async function prepareAuthenticatedPreview(item: MaterialItem) {
  if (activePreviewUrl.value) {
    URL.revokeObjectURL(activePreviewUrl.value);
    activePreviewUrl.value = "";
  }
  if (needsAuthenticatedBlob(item)) {
    activePreviewUrl.value = await materialObjectUrl(item);
  }
}

async function materialObjectUrl(item: MaterialItem) {
  if (!item.url) return "";
  if (!needsAuthenticatedBlob(item)) {
    return item.url;
  }
  const { data } = await http.get<Blob>(assetRequestUrl(item.url), { responseType: "blob" });
  return URL.createObjectURL(data);
}

function needsAuthenticatedBlob(item: MaterialItem) {
  return Boolean(item.url?.startsWith("/saleai-api/") && !isSeedAssetUrl(item.url));
}

function assetRequestUrl(value: string) {
  return value.startsWith("/saleai-api/") ? value.slice("/saleai-api".length) : value;
}

function isSeedAssetUrl(value?: string) {
  return Boolean(value?.includes("/materials/seed-assets/"));
}

function isImageMaterial(item: MaterialItem) {
  return Boolean((item.previewUrl || item.url) && (item.type === "POSTER" || isImageName(item.previewUrl || item.url || "")));
}

function isDocumentPreview(item: MaterialItem) {
  return Boolean(item.url && ["DOCUMENT", "TRAINING"].includes(item.type) && item.url.toLowerCase().includes(".pdf"));
}

function isImageName(value: string) {
  return /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(value);
}

function publicAsset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`.replace(/\/{2,}/g, "/");
}

function normalizedAssetUrl(value?: string) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/saleai/") || value.startsWith("/saleai-api/")) return value;
  if (value.startsWith("/samplePic/")) return publicAsset(value.slice(1));
  return value;
}

function thumbnailUrlFor(value?: string) {
  const url = normalizedAssetUrl(value);
  if (!url) return "";
  const match = url.match(/^(.*\/samplePic\/)([^/?#]+)\.(png|jpe?g)([?#].*)?$/i);
  if (!match) return url;
  return `${match[1]}thumbs/${match[2]}.webp`;
}

function uploadErrorText(error: unknown) {
  const status = (error as { response?: { status?: number; data?: { message?: string } } }).response?.status;
  if (status === 413) {
    return "文件过大，已放宽服务器上传限制，请稍后重试";
  }
  return (error as { response?: { data?: { message?: string } } }).response?.data?.message || "上传失败，请检查文件格式后重试";
}

async function saveMaterialEdit() {
  if (!editForm.value.title.trim()) {
    ElMessage.warning("请填写素材标题");
    return;
  }
  savingMaterial.value = true;
  try {
    const { data } = await http.patch<{ accepted: boolean; message: string }>(`/materials/${editForm.value.id}`, editForm.value);
    if (data.accepted) {
      ElMessage.success(data.message);
      editorVisible.value = false;
      await Promise.all([loadMaterials(), loadMaterialLogs()]);
    }
  } finally {
    savingMaterial.value = false;
  }
}

async function loadMaterialLogs() {
  const { data } = await http.get<Array<Record<string, unknown>>>("/materials/logs");
  if (data.length) {
    materialLogs.value = data.map((item) => ({
      id: String(item.id ?? item.createdAt ?? Date.now()),
      time: String(item.createdAt ?? "").replace("T", " ").slice(0, 16),
      content: String(item.message ?? item.operation ?? "素材状态更新")
    }));
  }
}

function categoryMatch(item: MaterialItem, category: string) {
  const map: Record<string, string[]> = {
    poster: ["POSTER"],
    script: ["SCRIPT"],
    contract: ["DOCUMENT"],
    training: ["TRAINING"],
    video: ["VIDEO"]
  };
  return map[category]?.includes(item.type) ?? true;
}

function statusMatch(item: MaterialItem, status: string) {
  if (status === "reviewing") {
    return item.reviewStatus === "PENDING";
  }
  return ({ draft: "DRAFT", published: "PUBLISHED" }[status] === item.status);
}

function visibilityMatch(item: MaterialItem, visibility: string) {
  if (visibility === "channel") {
    return item.category === "MERCHANT_CONTRACT_TEMPLATE" || item.type !== "DOCUMENT";
  }
  return true;
}
</script>
