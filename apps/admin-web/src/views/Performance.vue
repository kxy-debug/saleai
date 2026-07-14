<template>
  <section class="page">
    <div class="page-heading">
      <div><h2>绩效看板</h2><p>目标由销售负责人设定，BD 手动填报，提交和修改均记录日志。</p></div>
      <div class="heading-actions">
        <el-button @click="exportReport">导出报表</el-button>
        <el-button type="primary" :loading="savingTarget" @click="saveTarget">保存目标</el-button>
      </div>
    </div>
    <el-card shadow="never" class="panel filter-panel">
      <el-form :model="filters" class="filter-form" label-width="72px">
        <el-form-item label="周期">
          <el-segmented v-model="filters.periodType" :options="['MONTH', 'WEEK']" />
        </el-form-item>
        <el-form-item label="范围">
          <el-input v-model="filters.periodKey" :placeholder="`${currentMonthKey()} / ${currentWeekKey()}`" />
        </el-form-item>
        <el-form-item label="团队">
          <el-select v-model="filters.team" placeholder="全部团队" clearable>
            <el-option label="山东一区" value="sd-1" />
            <el-option label="山东二区" value="sd-2" />
          </el-select>
        </el-form-item>
        <el-form-item label="BD">
          <el-input v-model="filters.bd" placeholder="姓名" clearable />
        </el-form-item>
        <div class="filter-actions">
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="primary" :loading="logsLoading" @click="loadLogs">查询</el-button>
        </div>
      </el-form>
    </el-card>
    <div class="kpi-grid">
      <div class="metric-card"><span>本月目标达成</span><strong>{{ overview.monthGoalRate }}%</strong><small>手动填报汇总</small></div>
      <div class="metric-card"><span>上线门店</span><strong>{{ overview.openedStores }}</strong><small>本周填报累计</small></div>
      <div class="metric-card"><span>签约门店</span><strong>{{ overview.signedStores }}</strong><small>本周填报累计</small></div>
      <div class="metric-card"><span>签约渠道</span><strong>{{ overview.signedChannels }}</strong><small>本月填报累计</small></div>
    </div>
    <el-card shadow="never" class="panel">
      <template #header><strong>填报日志</strong></template>
      <el-timeline v-loading="logsLoading">
        <el-timeline-item v-for="item in logs" :key="String(item.id)" :timestamp="formatTime(item.createdAt)">
          {{ logText(item) }}
        </el-timeline-item>
      </el-timeline>
    </el-card>
    <el-card shadow="never" class="panel target-panel">
      <template #header>
        <div class="panel-title">
          <strong>目标设置</strong>
          <small>先选周期和对象，再拆分核心指标；保存后进入修改日志</small>
        </div>
      </template>
      <div class="target-layout">
        <el-form :model="targetForm" label-width="96px" class="target-form">
          <el-form-item label="周期类型">
            <el-segmented v-model="targetForm.periodType" :options="['MONTH', 'WEEK']" />
          </el-form-item>
          <el-form-item label="周期">
            <el-input v-model="targetForm.periodKey" :placeholder="`如 ${currentMonthKey()} 或 ${currentWeekKey()}`" />
          </el-form-item>
        <el-form-item label="目标 BD">
            <el-segmented v-model="targetForm.targetScope" :options="targetScopeOptions" @change="resetTargetObject" />
          </el-form-item>
          <el-form-item :label="targetForm.targetScope === 'REGION' ? '目标区域' : '目标BD'">
            <el-select v-model="targetObjectId" placeholder="选择目标对象" filterable @change="syncTargetObject">
              <el-option
                v-for="item in targetObjectOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="上线门店">
            <el-input-number v-model="targetForm.targetData.openedStores" :min="0" />
          </el-form-item>
          <el-form-item label="签约门店">
            <el-input-number v-model="targetForm.targetData.signedStores" :min="0" />
          </el-form-item>
          <el-form-item label="签约渠道">
            <el-input-number v-model="targetForm.targetData.signedChannels" :min="0" />
          </el-form-item>
        </el-form>
        <div class="target-summary">
          <strong>目标拆解</strong>
          <div v-for="item in targetSummary" :key="item.label" class="summary-row">
            <span>{{ item.label }}</span>
            <b>{{ item.value }}</b>
          </div>
          <el-alert title="周目标建议由月目标按自然周拆分，允许负责人手动覆盖。" type="info" :closable="false" />
        </div>
      </div>
    </el-card>
    <el-card shadow="never" class="panel target-panel">
      <template #header>
        <div class="panel-title"><strong>已下发目标</strong><el-button link @click="loadTargets">刷新</el-button></div>
      </template>
      <el-table :data="targets" stripe>
        <el-table-column prop="periodKey" label="周期" width="120" />
        <el-table-column prop="targetScopeText" label="范围" width="100" />
        <el-table-column prop="targetName" label="目标对象" />
        <el-table-column prop="openedStores" label="上线门店" />
        <el-table-column prop="signedStores" label="签约门店" />
        <el-table-column prop="signedChannels" label="签约渠道" />
        <el-table-column prop="updatedAt" label="更新时间" width="160" />
      </el-table>
    </el-card>
    <el-card shadow="never" class="panel report-panel">
      <template #header><strong>BD 手动填报审核视图</strong></template>
      <el-form :model="submissionForm" class="filter-form compact" label-width="82px">
        <el-form-item label="BD">
          <el-input v-model="submissionForm.targetUserId" placeholder="填报人姓名" />
        </el-form-item>
        <el-form-item label="周期">
          <el-input v-model="submissionForm.periodKey" :placeholder="currentWeekKey()" />
        </el-form-item>
        <el-form-item label="上线门店">
          <el-input-number v-model="submissionForm.data.openedStores" :min="0" />
        </el-form-item>
        <el-form-item label="签约门店">
          <el-input-number v-model="submissionForm.data.signedStores" :min="0" />
        </el-form-item>
        <el-form-item label="签约渠道">
          <el-input-number v-model="submissionForm.data.signedChannels" :min="0" />
        </el-form-item>
        <el-button type="primary" :loading="submitting" @click="submitPerformance">提交填报</el-button>
      </el-form>
      <div class="table-toolbar compact-toolbar">
        <div>
          <strong>BD 手动填报审核视图</strong>
          <small>用于复核填报数、查看修改轨迹和校正异常</small>
        </div>
        <el-button @click="confirmAllReports">批量确认</el-button>
      </div>
      <el-table :data="filteredReports" stripe>
        <el-table-column prop="bd" label="BD" />
        <el-table-column prop="period" label="周期" />
        <el-table-column prop="openedStores" label="上线门店" />
        <el-table-column prop="signedStores" label="签约门店" />
        <el-table-column prop="signedChannels" label="签约渠道" />
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === '已确认' ? 'success' : 'warning'" effect="light">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="提交时间" />
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button link type="primary" @click="openLog(row)">查看日志</el-button>
            <el-button link @click="correctReport(row)">校正</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无 BD 填报记录" />
        </template>
      </el-table>
    </el-card>
    <el-dialog v-model="logDialogVisible" title="填报日志详情" width="560px">
      <el-descriptions v-if="activeReport" :column="1" border>
        <el-descriptions-item label="BD">{{ activeReport.bd }}</el-descriptions-item>
        <el-descriptions-item label="周期">{{ activeReport.period }}</el-descriptions-item>
        <el-descriptions-item label="上线门店">{{ activeReport.openedStores }}</el-descriptions-item>
        <el-descriptions-item label="签约门店">{{ activeReport.signedStores }}</el-descriptions-item>
        <el-descriptions-item label="签约渠道">{{ activeReport.signedChannels }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ activeReport.status }}</el-descriptions-item>
        <el-descriptions-item label="提交时间">{{ activeReport.updatedAt }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import { UserRoleCode } from "@haojisong/shared";
import { http } from "@/api/http";

const filters = reactive({
  periodType: "MONTH",
  periodKey: currentMonthKey(),
  team: "",
  bd: ""
});

interface PerformanceLog extends Record<string, unknown> {
  id: string;
  operationType: string;
  operatorId: string;
  targetUserId: string;
  periodType: string;
  periodKey: string;
  newData?: Record<string, number>;
  remark?: string;
  createdAt: string;
}
type PersonRow = { id: string; name: string; roleCode: string; regionId?: string; region?: string };
type RegionRow = { id: string; name: string };
type SalesTarget = Record<string, unknown> & {
  id?: string;
  periodKey?: string;
  targetScope?: string;
  targetName?: string;
  targetData?: Record<string, number>;
  updatedAt?: string;
};

const overview = reactive({
  monthGoalRate: 0,
  openedStores: 0,
  signedStores: 0,
  signedChannels: 0
});

const targetForm = reactive({
  periodType: "MONTH",
  periodKey: currentMonthKey(),
  targetScope: "BD",
  targetUserId: "李仪航",
  targetName: "李仪航",
  regionId: "",
  targetData: {
    openedStores: 60,
    signedStores: 100,
    signedChannels: 5
  }
});
const targetObjectId = ref("user-bd-li");
const targetScopeOptions = [
  { label: "区域", value: "REGION" },
  { label: "BD", value: "BD" }
];

const submissionForm = reactive({
  periodType: "WEEK",
  periodKey: currentWeekKey(),
  targetUserId: "李仪航",
  data: {
    openedStores: 8,
    signedStores: 12,
    signedChannels: 1
  }
});

const logs = ref<PerformanceLog[]>([]);
const personnel = ref<PersonRow[]>([]);
const regions = ref<RegionRow[]>([]);
const rawTargets = ref<SalesTarget[]>([]);
const targetObjectOptions = computed(() => {
  if (targetForm.targetScope === "REGION") {
    return regions.value.map((item) => ({ label: item.name, value: item.id }));
  }
  return personnel.value
    .filter((item) => item.roleCode === UserRoleCode.Bd)
    .map((item) => ({ label: `${item.name}（${item.region || "未分配区域"}）`, value: item.id }));
});
const targets = computed(() =>
  rawTargets.value.map((item) => {
    const data = item.targetData || {};
    return {
      ...item,
      targetScopeText: item.targetScope === "REGION" ? "区域" : "BD",
      openedStores: data.openedStores ?? 0,
      signedStores: data.signedStores ?? 0,
      signedChannels: data.signedChannels ?? 0,
      updatedAt: formatTime(item.updatedAt)
    };
  })
);
type ReportRow = {
  id: string;
  bd: string;
  period: string;
  openedStores: number;
  signedStores: number;
  signedChannels: number;
  status: string;
  updatedAt: string;
};
const confirmedReportIds = computed(() =>
  logs.value
    .filter((item) => item.operationType === "CONFIRM" && item.newData?.submissionId)
    .map((item) => String(item.newData?.submissionId))
);
const reports = computed<ReportRow[]>(() =>
  logs.value
    .filter((item) => item.operationType === "SUBMIT")
    .map((item) => ({
      id: item.id,
      bd: item.targetUserId || item.operatorId,
      period: item.periodKey,
      openedStores: item.newData?.openedStores ?? 0,
      signedStores: item.newData?.signedStores ?? 0,
      signedChannels: item.newData?.signedChannels ?? 0,
      status: confirmedReportIds.value.includes(item.id) ? "已确认" : "待确认",
      updatedAt: formatTime(item.createdAt)
    }))
);
const filteredReports = computed(() =>
  reports.value.filter((item) => {
    const bdMatch = !filters.bd || item.bd.includes(filters.bd);
    const periodMatch = !filters.periodKey || item.period.includes(filters.periodKey);
    return bdMatch && periodMatch;
  })
);

const targetSummary = computed(() => [
  { label: "上线门店", value: `${targetForm.targetData.openedStores} 家` },
  { label: "签约门店", value: `${targetForm.targetData.signedStores} 家` },
  { label: "签约渠道", value: `${targetForm.targetData.signedChannels} 个` },
  {
    label: "预计周均签约门店",
    value: `${Math.ceil(targetForm.targetData.signedStores / 4)} 家`
  }
]);

const savingTarget = ref(false);
const submitting = ref(false);
const logsLoading = ref(false);
const logDialogVisible = ref(false);
const activeReport = ref<ReportRow | null>(null);

onMounted(() => {
  loadPersonnel();
  loadOverview();
  loadLogs();
  loadTargets();
});

async function saveTarget() {
  syncTargetObject();
  savingTarget.value = true;
  try {
    await http.post("/performance/targets", targetForm);
    await loadTargets();
    await loadLogs();
    await loadOverview();
    ElMessage.success("目标已保存");
  } finally {
    savingTarget.value = false;
  }
}

async function submitPerformance() {
  submitting.value = true;
  try {
    await http.post("/performance/submissions", submissionForm);
    await loadLogs();
    await loadOverview();
    ElMessage.success("填报已提交，日志已记录");
  } finally {
    submitting.value = false;
  }
}

async function loadOverview() {
  const { data } = await http.get<typeof overview>("/performance/overview");
  Object.assign(overview, data);
}

async function loadLogs() {
  logsLoading.value = true;
  try {
    const { data } = await http.get<PerformanceLog[]>("/performance/submission-logs");
    logs.value = data;
  } finally {
    logsLoading.value = false;
  }
}

function resetFilters() {
  filters.periodType = "MONTH";
  filters.periodKey = currentMonthKey();
  filters.team = "";
  filters.bd = "";
  loadLogs();
}

async function confirmAllReports() {
  const pendingIds = filteredReports.value.filter((item) => item.status !== "已确认").map((item) => item.id);
  if (!pendingIds.length) {
    ElMessage.info("没有待确认的填报");
    return;
  }
  await http.post("/performance/submissions/confirm", { submissionIds: pendingIds });
  await loadLogs();
  ElMessage.success(`已确认 ${pendingIds.length} 条填报`);
}

function openLog(row: ReportRow) {
  activeReport.value = row;
  logDialogVisible.value = true;
}

function correctReport(row: ReportRow) {
  submissionForm.targetUserId = row.bd;
  submissionForm.periodKey = row.period;
  submissionForm.data.openedStores = row.openedStores;
  submissionForm.data.signedStores = row.signedStores;
  submissionForm.data.signedChannels = row.signedChannels;
  ElMessage.info("已带入填报数据，可修改后重新提交");
}

function exportReport() {
  const headers = ["BD", "周期", "上线门店", "签约门店", "签约渠道", "状态", "提交时间"];
  const rows = filteredReports.value.map((item) => [
    item.bd,
    item.period,
    item.openedStores,
    item.signedStores,
    item.signedChannels,
    item.status,
    item.updatedAt
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `绩效报表-${filters.periodKey || "全部"}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function loadTargets() {
  const { data } = await http.get<SalesTarget[]>("/performance/targets");
  rawTargets.value = data;
}

async function loadPersonnel() {
  const { data } = await http.get<{ items: PersonRow[]; regions: RegionRow[] }>("/personnel");
  personnel.value = data.items || [];
  regions.value = data.regions || [];
  syncTargetObject();
}

function resetTargetObject() {
  targetObjectId.value = targetObjectOptions.value[0]?.value || "";
  syncTargetObject();
}

function syncTargetObject() {
  if (targetForm.targetScope === "REGION") {
    const region = regions.value.find((item) => item.id === targetObjectId.value);
    targetForm.regionId = region?.id || "";
    targetForm.targetUserId = "";
    targetForm.targetName = region?.name || "";
    return;
  }
  const bd = personnel.value.find((item) => item.id === targetObjectId.value);
  targetForm.targetUserId = bd?.name || "";
  targetForm.targetName = bd?.name || "";
  targetForm.regionId = "";
}

function logText(item: PerformanceLog) {
  const data = item.newData || {};
  const actor = item.targetUserId || item.operatorId || "销售负责人";
  if (item.operationType === "TARGET_UPSERT") {
    return `${item.targetName || actor} 目标调整：上线门店 ${data.openedStores ?? 0} 家，签约门店 ${data.signedStores ?? 0} 家，签约渠道 ${data.signedChannels ?? 0} 个`;
  }
  if (item.operationType === "CONFIRM") {
    return item.remark || `销售负责人确认填报：${data.submissionId ?? ""}`;
  }
  return `${actor} 提交绩效：上线门店 ${data.openedStores ?? 0} 家，签约门店 ${data.signedStores ?? 0} 家，签约渠道 ${data.signedChannels ?? 0} 个`;
}

function formatTime(value: unknown) {
  if (!value) {
    return "";
  }
  return String(value).replace("T", " ").slice(0, 16);
}

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function currentWeekKey() {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), 0, 1);
  const pastDays = Math.floor((Number(now) - Number(firstDay)) / 86400000);
  const week = Math.ceil((pastDays + firstDay.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
}
</script>
