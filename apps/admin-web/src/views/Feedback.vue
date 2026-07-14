<template>
  <section class="page">
    <div class="page-heading">
      <div>
        <h2>反馈处理</h2>
        <p>渠道和门店问题统一进入待处理队列，BD 或运营可指派、跟进、解决和关闭。</p>
      </div>
      <div class="heading-actions">
        <el-button :loading="loading" @click="loadFeedback">刷新</el-button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="metric-card"><span>待处理</span><strong>{{ countByStatus("PENDING") }}</strong><small>新提交问题</small></div>
      <div class="metric-card"><span>处理中</span><strong>{{ countByStatus("PROCESSING") }}</strong><small>BD 已接手</small></div>
      <div class="metric-card"><span>已解决</span><strong>{{ countByStatus("RESOLVED") }}</strong><small>等待关闭或评价</small></div>
      <div class="metric-card"><span>已关闭</span><strong>{{ countByStatus("CLOSED") }}</strong><small>完成归档</small></div>
    </div>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="panel-title">
          <strong>反馈列表</strong>
          <small>处理动作会写入操作日志，后续可沉淀 FAQ 或案例素材。</small>
        </div>
      </template>
      <el-table v-loading="loading" :data="feedbacks" stripe>
        <el-table-column prop="title" label="问题标题" min-width="180" />
        <el-table-column prop="store" label="关联门店" min-width="140" />
        <el-table-column prop="submitter" label="提交人" width="120" />
        <el-table-column prop="owner" label="处理BD" width="120" />
        <el-table-column prop="statusText" label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTone(row.status)" effect="light">{{ row.statusText }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAtText" label="提交时间" width="160" />
        <el-table-column label="操作" width="310" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openAssign(row)">指派</el-button>
            <el-button link @click="updateStatus(row, 'PROCESSING')">处理</el-button>
            <el-button link @click="updateStatus(row, 'RESOLVED')">解决</el-button>
            <el-button link @click="updateStatus(row, 'CLOSED')">关闭</el-button>
            <el-button link @click="convertFaq(row)">转FAQ</el-button>
            <el-button link @click="openLogs(row)">日志</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无反馈" />
        </template>
      </el-table>
    </el-card>

    <div class="feedback-grid">
      <el-card shadow="never" class="panel">
        <template #header>
          <div class="panel-title">
            <strong>FAQ 沉淀</strong>
            <small>已解决问题可沉淀为标准问答。</small>
          </div>
        </template>
        <div v-for="item in faqs" :key="item.id" class="review-item">
          <strong>{{ item.question }}</strong>
          <small>{{ item.answer }}</small>
        </div>
        <el-empty v-if="faqs.length === 0" description="暂无 FAQ" />
      </el-card>
      <el-card shadow="never" class="panel">
        <template #header>
          <div class="panel-title">
            <strong>案例中心</strong>
            <el-button link type="primary" @click="createCaseFromLatest">新增示例案例</el-button>
          </div>
        </template>
        <div v-for="item in cases" :key="item.id" class="review-item">
          <strong>{{ item.title }}</strong>
          <small>{{ item.store }} / {{ item.bd }}</small>
          <div class="card-actions compact-actions">
            <el-button link @click="caseToMaterial(item.id)">转素材</el-button>
            <el-button link type="primary" @click="caseToPoster(item.id)">转海报</el-button>
          </div>
        </div>
      </el-card>
      <el-card shadow="never" class="panel">
        <template #header><strong>BD 评分</strong></template>
        <div v-for="item in ratings" :key="item.id" class="review-item">
          <strong>{{ item.score }} 分</strong>
          <small>{{ item.rater }}：{{ item.comment || "已评价" }}</small>
        </div>
        <el-empty v-if="ratings.length === 0" description="暂无评分" />
      </el-card>
    </div>

    <el-dialog v-model="assignDialogVisible" title="指派处理人" width="480px">
      <el-form :model="assignForm" label-width="88px">
        <el-form-item label="反馈">
          <el-input v-model="assignForm.title" disabled />
        </el-form-item>
        <el-form-item label="处理BD">
          <el-select v-model="assignForm.assignedBdId" filterable placeholder="选择BD">
            <el-option v-for="item in bdOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="assignForm.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveAssign">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="logDialogVisible" title="反馈处理日志" width="720px">
      <el-table :data="feedbackLogs" stripe>
        <el-table-column prop="operationText" label="动作" width="110" />
        <el-table-column prop="operator" label="操作人" width="120" />
        <el-table-column prop="remark" label="说明" min-width="220" />
        <el-table-column prop="createdAtText" label="时间" width="170" />
        <template #empty>
          <el-empty description="暂无处理日志" />
        </template>
      </el-table>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import { UserRoleCode } from "@haojisong/shared";
import { http } from "@/api/http";

type FeedbackRow = {
  id: string;
  title: string;
  store: string;
  submitter: string;
  owner: string;
  status: string;
  statusText: string;
  createdAtText: string;
};

type PersonRow = { id: string; name: string; roleCode: string; region?: string };

const loading = ref(false);
const saving = ref(false);
const feedbacks = ref<FeedbackRow[]>([]);
const personnel = ref<PersonRow[]>([]);
const assignDialogVisible = ref(false);
const logDialogVisible = ref(false);
const feedbackLogs = ref<Array<Record<string, string>>>([]);
const faqs = ref<Array<Record<string, string>>>([]);
const cases = ref<Array<Record<string, string>>>([]);
const ratings = ref<Array<Record<string, string>>>([]);
const assignForm = reactive({
  id: "",
  title: "",
  assignedBdId: "",
  remark: ""
});

const bdOptions = computed(() =>
  personnel.value
    .filter((item) => item.roleCode === UserRoleCode.Bd)
    .map((item) => ({ label: `${item.name}（${item.region || "未分配区域"}）`, value: item.name }))
);

onMounted(() => {
  void Promise.all([loadFeedback(), loadPersonnel(), loadKnowledge()]);
});

async function loadFeedback() {
  loading.value = true;
  try {
    const { data } = await http.get<{ items: Array<Record<string, unknown>> }>("/feedback");
    feedbacks.value = (data.items || []).map(normalizeFeedback);
  } finally {
    loading.value = false;
  }
}

async function loadPersonnel() {
  const { data } = await http.get<{ items: PersonRow[] }>("/personnel");
  personnel.value = data.items || [];
}

async function loadKnowledge() {
  const [faqResult, caseResult, ratingResult] = await Promise.all([
    http.get<Array<Record<string, string>>>("/feedback/faqs/list"),
    http.get<Array<Record<string, string>>>("/feedback/cases/list"),
    http.get<Array<Record<string, string>>>("/feedback/ratings/list")
  ]);
  faqs.value = faqResult.data;
  cases.value = caseResult.data;
  ratings.value = ratingResult.data;
}

function openAssign(row: FeedbackRow) {
  assignForm.id = row.id;
  assignForm.title = row.title;
  assignForm.assignedBdId = row.owner || bdOptions.value[0]?.value || "";
  assignForm.remark = `指派${assignForm.assignedBdId || "BD"}处理`;
  assignDialogVisible.value = true;
}

async function saveAssign() {
  saving.value = true;
  try {
    await http.patch(`/feedback/${assignForm.id}`, {
      status: "PROCESSING",
      assignedBdId: assignForm.assignedBdId,
      remark: assignForm.remark
    });
    ElMessage.success("已指派处理人");
    assignDialogVisible.value = false;
    await loadFeedback();
  } finally {
    saving.value = false;
  }
}

async function updateStatus(row: FeedbackRow, status: string) {
  await http.patch(`/feedback/${row.id}`, {
    status,
    remark: `${row.title} 状态更新为 ${statusText(status)}`
  });
  ElMessage.success("反馈状态已更新");
  await loadFeedback();
}

async function convertFaq(row: FeedbackRow) {
  await http.post(`/feedback/${row.id}/convert-faq`, {
    question: row.title,
    answer: `${row.store} 的问题已处理，后续按同类问题标准流程跟进。`
  });
  ElMessage.success("已沉淀为 FAQ");
  await loadKnowledge();
}

async function createCaseFromLatest() {
  const row = feedbacks.value[0];
  const { data } = await http.post<Record<string, string>>("/feedback/cases", {
    title: row ? `${row.store} 问题闭环案例` : "门店问题闭环案例",
    store: row?.store || "",
    bd: row?.owner || "",
    summary: row ? `${row.title} 已完成反馈、跟进和解决，可包装为案例。` : "门店问题从反馈到解决的标准闭环案例。"
  });
  cases.value.unshift(data);
  ElMessage.success("案例已创建");
}

async function caseToMaterial(id: string) {
  const { data } = await http.post<{ message: string }>(`/feedback/cases/${id}/to-material`, {});
  ElMessage.success(data.message);
}

async function caseToPoster(id: string) {
  const { data } = await http.post<{ message: string }>(`/feedback/cases/${id}/to-poster`, {});
  ElMessage.success(data.message);
}

async function openLogs(row: FeedbackRow) {
  logDialogVisible.value = true;
  const { data } = await http.get<Array<Record<string, unknown>>>(`/feedback/${row.id}/logs`);
  feedbackLogs.value = data.map((item) => ({
    id: String(item.id || item.createdAt),
    operationText: operationText(String(item.operation || "")),
    operator: String(item.operator || "后台"),
    remark: String(item.remark || "状态更新"),
    createdAtText: formatTime(item.createdAt)
  }));
}

function countByStatus(status: string) {
  return feedbacks.value.filter((item) => item.status === status).length;
}

function normalizeFeedback(item: Record<string, unknown>): FeedbackRow {
  const status = String(item.status || "PENDING");
  return {
    id: String(item.id),
    title: String(item.title || "未命名反馈"),
    store: String(item.store || "未关联门店"),
    submitter: String(item.submitter || "移动端"),
    owner: String(item.owner || "未指派"),
    status,
    statusText: statusText(status),
    createdAtText: formatTime(item.createdAt)
  };
}

function statusText(status: string) {
  return ({ PENDING: "待处理", PROCESSING: "处理中", RESOLVED: "已解决", CLOSED: "已关闭" } as Record<string, string>)[status] || status;
}

function statusTone(status: string) {
  return ({ PENDING: "warning", PROCESSING: "primary", RESOLVED: "success", CLOSED: "info" } as Record<string, string>)[status] || "info";
}

function operationText(operation: string) {
  return ({ CREATE: "提交", PROCESSING: "处理", RESOLVED: "解决", CLOSED: "关闭", UPDATE: "更新" } as Record<string, string>)[operation] || operation;
}

function formatTime(value: unknown) {
  return value ? String(value).replace("T", " ").slice(0, 16) : "";
}
</script>
