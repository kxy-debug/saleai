<template>
  <section class="page ai-workspace" v-loading="configLoading">
    <aside class="ai-rail">
      <div class="ai-brand-panel">
        <span class="ai-orb">AI</span>
        <strong>销售内容中枢</strong>
        <small>{{ aiConfig.liveEnabled ? "真实模型在线" : "模板兜底模式" }}</small>
      </div>
      <button
        v-for="cmd in commands"
        :key="cmd.label"
        class="ai-command"
        @click="applyCommand(cmd)"
      >
        <span>{{ cmd.label }}</span>
        <small>{{ sceneLabel(cmd.scene) }}</small>
      </button>
      <div class="ai-rail-section">
        <div class="ai-section-title">最近生成</div>
        <button v-for="item in generations.slice(0, 6)" :key="item.id" class="ai-history-item">
          <span>{{ item.scenario }} · {{ item.contentType }}</span>
          <small>{{ formatTime(item.createdAt) }}</small>
        </button>
        <el-empty v-if="generations.length === 0" description="暂无生成记录" />
      </div>
    </aside>

    <main class="ai-chat-shell">
      <header class="ai-chat-header">
        <div>
          <h2>AI 销售助手</h2>
          <p>用对话完成朋友圈、话术、海报文案、案例包装和视频脚本。</p>
        </div>
        <div class="ai-model-state">
          <el-tag :type="aiConfig.liveEnabled ? 'success' : 'info'" effect="light">
            {{ aiConfig.provider }} / {{ aiConfig.model }}
          </el-tag>
          <span>自动审核</span>
          <el-switch v-model="autoReview" :loading="savingConfig" @change="updateAutoReview" />
        </div>
      </header>

      <div class="ai-chat-stream">
        <article class="ai-bubble ai-bubble-assistant">
          <span class="ai-avatar">豪</span>
          <div>
            <strong>我可以帮你把销售素材从想法做到发布。</strong>
            <p>选一个快捷任务，或直接描述你要生成给谁、用于什么场景、有哪些真实数据。</p>
          </div>
        </article>
        <article v-if="lastUserPrompt" class="ai-bubble ai-bubble-user">
          <div>{{ lastUserPrompt }}</div>
        </article>
        <article v-if="latestGeneration" class="ai-bubble ai-bubble-result">
          <div class="result-title">
            <strong>{{ latestGeneration.scenario }} · {{ latestGeneration.contentType }}</strong>
            <div class="heading-actions">
              <el-tag :type="latestGeneration.outputSource === 'model' ? 'success' : 'warning'" effect="light">
                {{ latestGeneration.outputSource === "model" ? "真实模型生成" : "模板兜底生成" }}
              </el-tag>
              <el-tag :type="latestGeneration.risk.passed ? 'success' : 'warning'" effect="light">
                {{ latestGeneration.risk.passed ? "风险通过" : "需复核" }}
              </el-tag>
            </div>
          </div>
          <pre>{{ latestGeneration.output }}</pre>
          <div class="ai-review-strip" :class="{ 'ai-review-warning': !latestGeneration.risk.passed }">
            {{ reviewText(latestGeneration) }}
          </div>
          <div class="ai-result-actions">
            <el-button type="primary" :loading="creatingPoster" @click="createPosterDraft">生成海报草稿</el-button>
            <el-button :loading="approvingMaterial" @click="approveLatestAsMaterial">一次审核发布</el-button>
            <el-button :loading="savingMaterial" @click="saveLatestAsMaterial">保存为素材</el-button>
          </div>
        </article>
      </div>

      <div class="ai-composer-bar">
        <el-input
          v-model="prompt"
          type="textarea"
          :rows="3"
          resize="none"
          placeholder="例如：给渠道代理商生成一条朋友圈，主题是低风险试运营，强调总部素材和培训支持"
          @keydown.enter.exact.prevent="generate"
        />
        <el-button type="primary" :loading="generating" @click="generate">发送生成</el-button>
      </div>
    </main>

    <aside class="ai-context-panel">
      <section class="ai-context-card">
        <div class="ai-section-title">生成上下文</div>
        <el-form :model="filters" label-position="top">
          <el-form-item label="任务场景">
            <el-select v-model="scene">
              <el-option label="招商话术" value="script" />
              <el-option label="案例海报" value="poster" />
              <el-option label="促销方案" value="campaign" />
            </el-select>
          </el-form-item>
          <el-form-item label="目标对象">
            <el-select v-model="filters.targetAudience">
              <el-option label="招商经理" value="招商经理" />
              <el-option label="BD" value="BD" />
              <el-option label="渠道代理商" value="渠道代理商" />
              <el-option label="门店老板" value="门店老板" />
            </el-select>
          </el-form-item>
          <el-form-item label="内容类型">
            <el-select v-model="filters.contentType">
              <el-option v-for="type in contentTypes" :key="type" :label="type" :value="type" />
            </el-select>
          </el-form-item>
          <el-form-item label="文案模板">
            <el-select v-model="selectedPromptTemplateId" filterable @change="applyTemplate">
              <el-option v-for="item in promptTemplates" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="城市">
            <el-input v-model="filters.city" placeholder="如 济南" clearable />
          </el-form-item>
          <el-form-item label="门店类型">
            <el-select v-model="filters.storeType" placeholder="不限" clearable>
              <el-option label="社区超市" value="market" />
              <el-option label="便利店" value="store" />
              <el-option label="商圈店" value="mall" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键数据">
            <el-input
              v-model="variableText"
              type="textarea"
              :rows="4"
              resize="none"
              placeholder="每行一项，如：门店名称：xx超市"
            />
          </el-form-item>
        </el-form>
      </section>

      <section class="ai-context-card">
        <div class="ai-section-title">海报模板</div>
        <div class="ai-template-strip">
          <button
            v-for="item in posterTemplates.slice(0, 6)"
            :key="item.id"
            :class="['ai-template-card', selectedPosterTemplateId === item.id ? 'ai-template-card-active' : '']"
            @click="selectedPosterTemplateId = item.id"
          >
            <img v-if="item.imageUrl" :src="thumbnailUrlFor(item.imageUrl)" :alt="item.name" loading="lazy" />
            <span>{{ item.name }}</span>
          </button>
        </div>
      </section>

      <section class="ai-context-card">
        <div class="panel-title">
          <div class="ai-section-title">发布流转</div>
          <el-button link type="primary" :loading="runningDueTasks" @click="runDueScheduledTasks">检查定时</el-button>
        </div>
        <div class="ai-status-grid">
          <span><strong>{{ queue.length }}</strong><small>待处理</small></span>
          <span><strong>{{ posterDrafts.length }}</strong><small>海报草稿</small></span>
          <span><strong>{{ auditLogs.length }}</strong><small>审核日志</small></span>
        </div>
        <div v-for="item in posterDrafts.slice(0, 4)" :key="item.id" class="queue-item poster-draft-item">
          <span>{{ item.title }}</span>
          <el-button v-if="item.status !== 'PUBLISHED'" link type="primary" @click="publishPoster(item.id)">发布</el-button>
          <el-tag v-else type="success" effect="light">已发布</el-tag>
        </div>
      </section>

      <section class="ai-context-card">
        <div class="ai-section-title">模型配置</div>
        <el-form :model="aiConfig" label-position="top">
          <el-form-item label="供应商">
            <el-select v-model="aiConfig.provider" @change="applyProviderPreset">
              <el-option label="OpenAI" value="openai" />
              <el-option label="DeepSeek" value="deepseek" />
            </el-select>
          </el-form-item>
          <el-form-item label="模型">
            <el-input v-model="aiConfig.model" />
          </el-form-item>
          <div class="ai-config-mini">
            <el-button :loading="savingConfig" @click="saveAiConfig">保存</el-button>
            <el-button :loading="testingAi" @click="testAiConnection">测试</el-button>
          </div>
          <small v-if="lastAiTestText">{{ lastAiTestText }}</small>
        </el-form>
      </section>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { http } from "@/api/http";

interface AiGeneration {
  id: string;
  scenario: string;
  prompt: string;
  output: string;
  outputSource: "model" | "template";
  provider?: string;
  model?: string;
  errorMessage?: string;
  contentType: string;
  reviewStatus: string;
  risk: {
    passed: boolean;
    hits: string[];
    level: string;
  };
  createdAt: string;
}

interface AiConfig {
  provider: string;
  model: string;
  baseUrl: string;
  temperature: number;
  maxTokens: number;
  autoReview: boolean;
  scheduledAutoGenerate: boolean;
  liveEnabled: boolean;
}

interface PosterTemplate {
  id: string;
  name: string;
  category: string;
  status: string;
  imageUrl?: string;
}

interface PosterDraft {
  id: string;
  title: string;
  status: string;
  templateImageUrl?: string;
}
interface PromptTemplate {
  id: string;
  name: string;
  scenario: string;
  targetAudience: string;
  contentType: string;
  requiredFields: string[];
  prompt: string;
}
interface ScheduledTask {
  id: string;
  name: string;
  periodType: string;
  contentType: string;
  targetAudience: string;
  status: string;
  lastRunAt?: string;
  nextRunAt?: string;
  runCount?: number;
}

const commands = [
  { label: "生成拜访文案", scene: "script", prompt: "请生成一段首次拜访社区超市老板的话术" },
  { label: "生成门店案例海报", scene: "poster", prompt: "请帮我生成一张社区超市上线案例海报" },
  { label: "话术库查询", scene: "script", prompt: "整理门店老板常见异议和对应回答" },
  { label: "生成促销方案", scene: "campaign", prompt: "生成一份新店上线前三天促销方案" },
  { label: "竞品对比分析", scene: "campaign", prompt: "生成豪急送和本地同城配送竞品的差异化话术" }
];

const filters = ref({
  targetAudience: "BD",
  contentType: "海报文案",
  storeType: "",
  city: "",
  risk: ""
});
const scene = ref("poster");
const prompt = ref("");
const variableText = ref("");
const selectedPromptTemplateId = ref("prompt-store-case-poster");
const selectedPosterTemplateId = ref("poster-store-100");
const promptTemplates = ref<PromptTemplate[]>([]);
const scheduledTasks = ref<ScheduledTask[]>([]);
const posterTemplates = ref<PosterTemplate[]>([]);
const posterDrafts = ref<PosterDraft[]>([]);
const autoReview = ref(false);
const aiConfig = ref<AiConfig>({
  provider: "deepseek",
  model: "deepseek-v4-flash",
  baseUrl: "https://api.deepseek.com/v1",
  temperature: 0.7,
  maxTokens: 900,
  autoReview: false,
  scheduledAutoGenerate: true,
  liveEnabled: false
});
const configLoading = ref(false);
const savingConfig = ref(false);
const testingAi = ref(false);
const generating = ref(false);
const creatingPoster = ref(false);
const savingMaterial = ref(false);
const approvingMaterial = ref(false);
const runningDueTasks = ref(false);
const runningTaskId = ref("");
const lastAiTestText = ref("");
const generations = ref<AiGeneration[]>([]);
const lastUserPrompt = ref("");
const latestGeneration = computed(() => generations.value[0]);
const messagesEmpty = computed(() => generations.value.length === 0 && !lastUserPrompt.value);
const queue = computed(() =>
  generations.value.slice(0, 5).map((item) => ({
    id: item.id,
    title: `${item.scenario} · ${item.contentType}`,
    status: item.reviewStatus === "AUTO_APPROVED" ? "自动通过" : item.reviewStatus === "APPROVED" ? "已发布" : "待审核",
    type: item.reviewStatus === "AUTO_APPROVED" || item.reviewStatus === "APPROVED" ? ("success" as const) : ("warning" as const)
  }))
);
const auditLogs = computed(() =>
  generations.value.slice(0, 6).map((item) => ({
    id: item.id,
    time: item.createdAt.replace("T", " ").slice(0, 16),
    content: `${item.scenario} ${item.risk.passed ? "风险检查通过" : `命中风险：${item.risk.hits.join("、")}`}`
  }))
);

onMounted(async () => {
  configLoading.value = true;
  try {
    const [{ data }, generationsResult, promptTemplatesResult, scheduledTasksResult, templatesResult, posterDraftsResult] = await Promise.all([
      http.get<AiConfig>("/ai/config"),
      http.get<AiGeneration[]>("/ai/generations"),
      http.get<PromptTemplate[]>("/ai/prompt-templates"),
      http.get<ScheduledTask[]>("/ai/scheduled-tasks"),
      http.get<PosterTemplate[]>("/posters/templates"),
      http.get<PosterDraft[]>("/posters/generated")
    ]);
    autoReview.value = data.autoReview;
    aiConfig.value = data;
    generations.value = generationsResult.data;
    promptTemplates.value = promptTemplatesResult.data;
    scheduledTasks.value = scheduledTasksResult.data;
    posterTemplates.value = templatesResult.data.filter((item) => item.status === "PUBLISHED");
    posterDrafts.value = posterDraftsResult.data;
    selectedPosterTemplateId.value = posterTemplates.value[0]?.id || selectedPosterTemplateId.value;
    applyTemplate();
  } finally {
    configLoading.value = false;
  }
});

async function updateAutoReview(value: string | number | boolean) {
  savingConfig.value = true;
  try {
    const { data } = await http.patch<{ autoReview: boolean }>("/ai/config", { autoReview: Boolean(value) });
    autoReview.value = data.autoReview;
    aiConfig.value.autoReview = data.autoReview;
  } finally {
    savingConfig.value = false;
  }
}

async function saveAiConfig() {
  savingConfig.value = true;
  try {
    const { data } = await http.patch<AiConfig>("/ai/config", {
      provider: aiConfig.value.provider,
      model: aiConfig.value.model,
      baseUrl: aiConfig.value.baseUrl,
      temperature: aiConfig.value.temperature,
      maxTokens: aiConfig.value.maxTokens,
      scheduledAutoGenerate: aiConfig.value.scheduledAutoGenerate
    });
    aiConfig.value = data;
    autoReview.value = data.autoReview;
    ElMessage.success("AI 配置已保存");
  } finally {
    savingConfig.value = false;
  }
}

async function updateScheduledAutoGenerate(value: string | number | boolean) {
  savingConfig.value = true;
  try {
    const { data } = await http.patch<AiConfig>("/ai/config", { scheduledAutoGenerate: Boolean(value) });
    aiConfig.value = data;
    ElMessage.success(data.scheduledAutoGenerate ? "已开启自动定时生成" : "已关闭自动定时生成");
  } finally {
    savingConfig.value = false;
  }
}

async function testAiConnection() {
  testingAi.value = true;
  try {
    const { data } = await http.post<{ ok: boolean; message: string; latencyMs: number; provider: string; model: string }>("/ai/test-connection");
    const text = `${data.message}（${data.latencyMs}ms）`;
    lastAiTestText.value = `${data.provider} / ${data.model}：${text}`;
    if (data.ok) {
      ElMessage.success(text);
    } else {
      ElMessage.warning(text);
    }
  } finally {
    testingAi.value = false;
  }
}

function applyProviderPreset(value: string | number | boolean) {
  const provider = String(value);
  if (provider === "deepseek") {
    aiConfig.value.model = "deepseek-v4-flash";
    aiConfig.value.baseUrl = "https://api.deepseek.com/v1";
    return;
  }
  aiConfig.value.model = "gpt-4.1-mini";
  aiConfig.value.baseUrl = "https://api.openai.com/v1";
}

function applyCommand(cmd: (typeof commands)[number]) {
  scene.value = cmd.scene;
  const match = promptTemplates.value.find((item) => item.contentType === contentType(cmd.scene));
  if (match) {
    selectedPromptTemplateId.value = match.id;
    applyTemplate();
  }
  prompt.value = cmd.prompt;
}

async function generate() {
  const value = prompt.value.trim();
  if (!value) {
    ElMessage.warning("先输入要生成的内容");
    return;
  }
  generating.value = true;
  lastUserPrompt.value = value;
  try {
    const { data } = await http.post<AiGeneration>("/ai/generate", {
      scenario: sceneLabel(scene.value),
      prompt: value,
      targetAudience: filters.value.targetAudience,
      contentType: filters.value.contentType,
      templateId: selectedPromptTemplateId.value,
      posterTemplateId: scene.value === "poster" ? selectedPosterTemplateId.value : undefined,
      variables: buildVariables()
    });
    generations.value = [data, ...generations.value.filter((item) => item.id !== data.id)];
    prompt.value = "";
  } finally {
    generating.value = false;
  }
}

function applyTemplate() {
  const template = promptTemplates.value.find((item) => item.id === selectedPromptTemplateId.value);
  if (!template) return;
  filters.value.targetAudience = template.targetAudience;
  filters.value.contentType = template.contentType;
  prompt.value = template.prompt;
  variableText.value = template.requiredFields.map((field) => `${field}：`).join("\n");
}

function sceneLabel(value: string) {
  return (
    {
      script: "拓店拜访",
      poster: "门店案例",
      campaign: "促销方案"
    }[value] || "销售赋能"
  );
}

function contentType(value: string) {
  return (
    {
      script: "私聊话术",
      poster: "海报文案",
      campaign: "朋友圈文案"
    }[value] || "案例包装文案"
  );
}
const contentTypes = ["朋友圈文案", "海报文案", "视频脚本", "私聊话术", "群发文案", "案例包装文案"];

function reviewText(item: AiGeneration) {
  if (item.reviewStatus === "AUTO_APPROVED") {
    return "风险检查通过，已按自动审核开关自动通过";
  }
  if (item.reviewStatus === "APPROVED") {
    return "已完成一次审核，并发布到增长素材中心";
  }
  return item.risk.passed ? "风险检查通过，等待一次审核后发布" : `需要复核：${item.risk.hits.join("、")}`;
}

async function saveLatestAsMaterial() {
  if (!latestGeneration.value) {
    return;
  }
  savingMaterial.value = true;
  try {
    const { data } = await http.post<{ accepted: boolean; message: string }>("/ai/generations/save-material", {
      generationId: latestGeneration.value.id
    });
    if (data.accepted) {
      ElMessage.success(data.message);
    } else {
      ElMessage.warning(data.message);
    }
  } finally {
    savingMaterial.value = false;
  }
}

async function approveLatestAsMaterial() {
  if (!latestGeneration.value) {
    return;
  }
  approvingMaterial.value = true;
  try {
    const { data } = await http.post<{ accepted: boolean; message: string }>("/ai/generations/approve-material", {
      generationId: latestGeneration.value.id
    });
    if (data.accepted) {
      ElMessage.success(data.message);
      const updated = generations.value.map((item) =>
        item.id === latestGeneration.value?.id ? { ...item, reviewStatus: "APPROVED" } : item
      );
      generations.value = updated;
    } else {
      ElMessage.warning(data.message);
    }
  } finally {
    approvingMaterial.value = false;
  }
}

async function runScheduledTask(id: string) {
  runningTaskId.value = id;
  try {
    const { data } = await http.post<{ accepted: boolean; message: string; generation?: AiGeneration }>(`/ai/scheduled-tasks/${id}/run`);
    if (data.accepted && data.generation) {
      generations.value = [data.generation, ...generations.value];
      await loadScheduledTasks();
      ElMessage.success(data.message);
    } else {
      ElMessage.warning(data.message);
    }
  } finally {
    runningTaskId.value = "";
  }
}

async function runDueScheduledTasks() {
  runningDueTasks.value = true;
  try {
    const { data } = await http.post<{ generatedCount: number; results: Array<{ generation?: AiGeneration }> }>("/ai/scheduled-tasks/run-due", {
      force: true
    });
    const generated = data.results.map((item) => item.generation).filter(Boolean) as AiGeneration[];
    generations.value = [...generated, ...generations.value];
    await loadScheduledTasks();
    ElMessage.success(`已生成 ${data.generatedCount} 条待审核内容`);
  } finally {
    runningDueTasks.value = false;
  }
}

async function loadScheduledTasks() {
  const { data } = await http.get<ScheduledTask[]>("/ai/scheduled-tasks");
  scheduledTasks.value = data;
}

async function createPosterDraft() {
  if (!latestGeneration.value) {
    return;
  }
  creatingPoster.value = true;
  try {
    const { data } = await http.post<{ id: string; status: string }>("/posters/generate", {
      templateId: selectedPosterTemplateId.value,
      title: `${latestGeneration.value.scenario}-${latestGeneration.value.contentType}`,
      content: latestGeneration.value.output,
      sourceGenerationId: latestGeneration.value.id,
      variables: buildVariables()
    });
    ElMessage.success(`海报草稿已生成：${data.id}`);
    await loadPosterDrafts();
  } finally {
    creatingPoster.value = false;
  }
}

async function loadPosterDrafts() {
  const { data } = await http.get<PosterDraft[]>("/posters/generated");
  posterDrafts.value = data;
}

async function publishPoster(id: string) {
  const { data } = await http.post<{ accepted: boolean; message: string }>(`/posters/generated/${id}/publish-material`);
  if (data.accepted) {
    ElMessage.success(data.message);
    await loadPosterDrafts();
  } else {
    ElMessage.warning(data.message);
  }
}

function formatTime(value?: string) {
  return value ? value.replace("T", " ").slice(0, 16) : "待计算";
}

function thumbnailUrlFor(value?: string) {
  if (!value) return "";
  const match = value.match(/^(.*\/samplePic\/)([^/?#]+)\.(png|jpe?g)([?#].*)?$/i);
  if (!match) return value;
  return `${match[1]}thumbs/${match[2]}.webp`;
}

function buildVariables() {
  const variables = parseVariableText(variableText.value);
  if (filters.value.city) {
    variables["城市"] = filters.value.city;
  }
  if (filters.value.storeType) {
    variables["门店类型"] = storeTypeText(filters.value.storeType);
  }
  return variables;
}

function parseVariableText(value: string) {
  const variables: Record<string, string> = {};
  value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const separatorIndex = line.search(/[:：]/);
      if (separatorIndex <= 0) {
        return;
      }
      const key = line.slice(0, separatorIndex).trim();
      const text = line.slice(separatorIndex + 1).trim();
      if (key && text) {
        variables[key] = text;
      }
    });
  return variables;
}

function storeTypeText(value: string) {
  return (
    {
      market: "社区超市",
      store: "便利店",
      mall: "商圈店"
    }[value] || value
  );
}
</script>
