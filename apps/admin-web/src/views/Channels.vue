<template>
  <section class="page">
    <div class="page-heading">
      <div><h2>渠道与门店</h2><p>支持 Excel 导入和外部 API 同步，字段保留来源与冲突状态。</p></div>
      <div class="heading-actions">
        <el-button @click="openSyncConfig">API 同步配置</el-button>
        <el-button type="primary" @click="activeTab = 'import'">导入进度表</el-button>
      </div>
    </div>
    <el-alert
      v-if="loadError"
      class="page-alert"
      :title="loadError"
      type="warning"
      show-icon
      :closable="true"
      @close="loadError = ''"
    >
      <template #default>
        <el-button link type="primary" @click="loadInitialData">重新加载</el-button>
      </template>
    </el-alert>
    <el-card shadow="never" class="panel filter-panel">
      <el-form :model="filters" class="filter-form" label-width="72px">
        <el-form-item label="城市">
          <el-select v-model="filters.city" placeholder="全部城市" clearable>
            <el-option label="济南" value="济南" />
            <el-option label="青岛" value="青岛" />
            <el-option label="潍坊" value="潍坊" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人">
          <el-select v-model="filters.owner" placeholder="全部 BD" clearable>
            <el-option v-for="bd in bdOptions" :key="bd.value" :label="bd.label" :value="bd.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源">
          <el-select v-model="filters.sourceType" placeholder="全部来源" clearable>
            <el-option label="Excel 导入" :value="ImportSourceType.Excel" />
            <el-option label="API 同步" :value="ImportSourceType.Api" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" placeholder="渠道/门店名称" clearable />
        </el-form-item>
        <div class="filter-actions">
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="primary" :loading="progressLoading" @click="loadProgressData">查询</el-button>
        </div>
      </el-form>
    </el-card>
    <el-card shadow="never" class="panel">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="导入/同步" name="import">
          <div class="import-layout">
            <el-upload
              drag
              action="#"
              :auto-upload="false"
              :show-file-list="false"
              :on-change="handleImportFile"
            >
              <div class="upload-title">上传【渠道】签约进度 Excel</div>
              <div class="upload-note">支持门店目标进度、渠道代理商目标、意向渠道三张表预览后入库</div>
            </el-upload>
            <div class="sync-card">
              <strong>外部 API 同步预留</strong>
              <p>同一套字段映射、冲突检测和同步日志，第一阶段可先跑 Excel，已有接口后直接接入。</p>
              <div class="sync-meta">
                <span>{{ latestSyncText }}</span>
                <span>{{ syncStatText }}</span>
              </div>
              <el-button plain @click="openDataSourceDialog">新增数据源</el-button>
              <el-button type="primary" plain @click="triggerFirstEnabledSource">立即同步</el-button>
            </div>
          </div>
          <div v-if="importLoading" class="import-status">正在解析 Excel...</div>
          <el-empty v-if="!importLoading && !preview" description="上传 Excel 后在这里预览渠道、门店和意向渠道数据" />
          <div v-if="preview" class="preview-grid">
            <div class="commit-bar">
              <span>
                已解析：渠道 {{ preview.summary.channels }} 条，门店 {{ preview.summary.stores }} 条，意向渠道
                {{ preview.summary.intendedChannels }} 条
              </span>
              <el-button type="primary" :loading="commitLoading" @click="commitImport">确认导入</el-button>
            </div>
            <el-card shadow="never">
              <template #header>渠道签约预览</template>
              <el-table :data="preview.channels" max-height="280" stripe>
                <el-table-column prop="channelName" label="渠道信息" min-width="160" />
                <el-table-column prop="channelType" label="渠道类型" width="120" />
                <el-table-column prop="city" label="城市" width="100" />
                <el-table-column prop="salesOwner" label="负责人" width="110" />
                <el-table-column prop="monthlyTarget" label="月目标" width="90" />
                <el-table-column prop="monthlyCompleted" label="月完成" width="90" />
              </el-table>
            </el-card>
            <el-card shadow="never">
              <template #header>门店进度预览</template>
              <el-table :data="preview.stores" max-height="280" stripe>
                <el-table-column prop="storeName" label="门店名称" min-width="160" />
                <el-table-column prop="storeStatus" label="状态" width="120" />
                <el-table-column prop="city" label="城市" width="100" />
                <el-table-column prop="responsibleBd" label="负责销售" width="110" />
              </el-table>
            </el-card>
            <el-card shadow="never">
              <template #header>意向渠道预览</template>
              <el-table :data="preview.intendedChannels" max-height="280" stripe>
                <el-table-column prop="channelName" label="渠道信息" min-width="160" />
                <el-table-column prop="intentLevel" label="意向度" width="90" />
                <el-table-column prop="followUpStatus" label="跟进情况" min-width="180" />
              </el-table>
            </el-card>
          </div>
        </el-tab-pane>
        <el-tab-pane label="导入日志" name="logs">
          <div class="table-toolbar">
            <div>
              <strong>导入/同步日志</strong>
              <small>记录 Excel 批次、API 同步和人工冲突处理结果</small>
            </div>
            <el-button :loading="logsLoading" @click="loadImportLogs">刷新日志</el-button>
          </div>
          <el-table v-loading="logsLoading" :data="importLogs" stripe>
            <el-table-column prop="batchId" label="批次" min-width="180" />
            <el-table-column prop="operation" label="操作" width="110" />
            <el-table-column prop="strategy" label="策略" width="130" />
            <el-table-column prop="message" label="结果" min-width="220" />
            <el-table-column prop="createdAt" label="时间" width="180" />
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openImportLog(row)">查看明细</el-button>
                <el-button link @click="downloadImportLog(row)">下载</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无导入或同步日志" />
            </template>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="API 同步" name="sync">
          <div class="sync-list">
            <el-card v-for="item in dataSources" :key="String(item.id)" shadow="never">
              <div class="sync-source-card">
                <div>
                  <strong>{{ item.name }}</strong>
                  <small>{{ item.sourceSystem }} · {{ item.sourceType }} · {{ item.enabled ? "已启用" : "未启用" }}</small>
                </div>
                <el-button type="primary" plain @click="triggerSync(String(item.id))">触发同步</el-button>
              </div>
            </el-card>
          </div>
          <el-table :data="syncJobs" stripe>
            <el-table-column prop="id" label="任务 ID" min-width="170" />
            <el-table-column prop="sourceSystem" label="来源系统" />
            <el-table-column prop="targetType" label="同步对象" />
            <el-table-column prop="status" label="状态" />
            <el-table-column prop="startedAt" label="开始时间" min-width="180" />
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="渠道签约进度" name="channels">
          <div class="table-toolbar">
            <div>
              <strong>渠道签约进度</strong>
              <small>按负责人跟进签约目标和完成情况</small>
            </div>
            <div class="heading-actions">
              <el-button @click="downloadExport('/channels/export', '渠道签约进度.csv')">导出</el-button>
              <el-button type="primary" @click="openChannelDialog()">新增渠道</el-button>
            </div>
          </div>
          <el-table v-loading="progressLoading" :data="filteredChannels" stripe>
            <el-table-column prop="name" label="渠道信息" />
            <el-table-column prop="type" label="渠道类型" />
            <el-table-column prop="city" label="城市" />
            <el-table-column prop="ownerBd" label="负责 BD" />
            <el-table-column prop="monthlyTarget" label="月目标" />
            <el-table-column prop="monthlyCompleted" label="月完成" />
            <el-table-column prop="sourceType" label="来源" />
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="followUpChannel(row)">跟进</el-button>
                <el-button link @click="openChannelDialog(row)">编辑</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无真实渠道签约进度，导入 Excel 或新增渠道后显示" />
            </template>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="门店目标进度" name="stores">
          <div class="table-toolbar">
            <div>
              <strong>门店目标进度</strong>
              <small>展示签约、资料收集、上线等关键阶段</small>
            </div>
            <div class="heading-actions">
              <el-button @click="downloadExport('/stores/export', '门店目标进度.csv')">导出</el-button>
              <el-button type="primary" @click="storeDialogVisible = true">新增门店</el-button>
            </div>
          </div>
          <el-table v-loading="progressLoading" :data="filteredStores" stripe>
            <el-table-column prop="name" label="门店名称" min-width="160" />
            <el-table-column prop="city" label="城市" width="100" />
            <el-table-column prop="status" label="状态" width="120">
              <template #default="{ row }">
                <el-tag :type="row.status === '已上线' ? 'success' : 'warning'" effect="light">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="ownerBd" label="负责 BD" width="120" />
            <el-table-column prop="targetDate" label="目标上线" width="130" />
            <el-table-column prop="lastAction" label="最近动作" min-width="180" />
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="advanceStore(row)">更新进度</el-button>
                <el-button link @click="showStoreLogs(row)">日志</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无门店目标进度" />
            </template>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="跟进日志" name="businessLogs">
          <div class="table-toolbar">
            <div>
              <strong>渠道/门店操作日志</strong>
              <small>记录后台和移动端推进动作，便于销售负责人追踪过程</small>
            </div>
            <el-button :loading="businessLogsLoading" @click="loadBusinessLogs">刷新日志</el-button>
          </div>
          <el-table v-loading="businessLogsLoading" :data="businessLogs" stripe>
            <el-table-column prop="typeLabel" label="类型" width="120" />
            <el-table-column prop="targetName" label="对象" min-width="160" />
            <el-table-column prop="operatorName" label="操作人" width="120" />
            <el-table-column prop="message" label="动作说明" min-width="240" />
            <el-table-column prop="createdAt" label="时间" width="190" />
            <template #empty>
              <el-empty description="暂无渠道或门店操作日志" />
            </template>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="意向渠道" name="intended">
          <div class="table-toolbar">
            <div>
              <strong>意向渠道</strong>
              <small>沉淀招商线索、意向等级和下一步计划</small>
            </div>
            <el-button type="primary" @click="intendedDialogVisible = true">新增意向</el-button>
          </div>
          <el-table v-loading="progressLoading" :data="filteredIntendedChannels" stripe>
            <el-table-column prop="name" label="渠道信息" min-width="160" />
            <el-table-column prop="level" label="意向度" width="100">
              <template #default="{ row }">
                <el-tag :type="row.level === 'A' ? 'danger' : 'info'" effect="light">{{ row.level }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="city" label="城市" width="100" />
            <el-table-column prop="ownerBd" label="负责 BD" width="120" />
            <el-table-column prop="nextStep" label="下一步" min-width="180" />
            <el-table-column prop="followAt" label="计划跟进" width="130" />
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="convertIntended(row)">转签约</el-button>
                <el-button link @click="followUpIntended(row)">跟进</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无意向渠道跟进" />
            </template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="channelDialogVisible" title="新增渠道" width="520px">
      <el-form :model="channelForm" label-width="88px">
        <el-form-item label="渠道名称" required>
          <el-input v-model="channelForm.name" placeholder="例如：济南核心合伙人" />
        </el-form-item>
        <el-form-item label="渠道类型" required>
          <el-select v-model="channelForm.type" placeholder="请选择">
            <el-option label="核心合伙人" :value="ChannelType.CorePartner" />
            <el-option label="城市合伙人" :value="ChannelType.CityPartner" />
            <el-option label="城市服务商" :value="ChannelType.CityServiceProvider" />
          </el-select>
        </el-form-item>
        <el-form-item label="城市">
          <el-input v-model="channelForm.city" placeholder="城市" />
        </el-form-item>
        <el-form-item label="负责BD">
          <el-select v-model="channelForm.ownerBd" placeholder="选择负责 BD" filterable allow-create default-first-option>
            <el-option v-for="bd in bdOptions" :key="bd.value" :label="bd.label" :value="bd.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="月目标">
          <el-input-number v-model="channelForm.monthlyTarget" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="channelForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="channelDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingChannel" @click="createChannel">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="storeDialogVisible" title="新增门店" width="520px">
      <el-form :model="storeForm" label-width="88px">
        <el-form-item label="门店名称" required>
          <el-input v-model="storeForm.name" placeholder="例如：鑫旺生活超市" />
        </el-form-item>
        <el-form-item label="城市">
          <el-input v-model="storeForm.city" placeholder="城市" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="storeForm.status" placeholder="请选择">
            <el-option v-for="status in storeStatuses" :key="status" :label="status" :value="status" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责BD">
          <el-select v-model="storeForm.responsibleBd" placeholder="选择负责 BD" filterable allow-create default-first-option>
            <el-option v-for="bd in bdOptions" :key="bd.value" :label="bd.label" :value="bd.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="storeForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="storeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingStore" @click="createStore">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="logDialogVisible" :title="logDialogTitle" width="720px">
      <el-table :data="selectedLogs" stripe>
        <el-table-column prop="typeLabel" label="类型" width="120" />
        <el-table-column prop="message" label="动作说明" min-width="240" />
        <el-table-column prop="operatorName" label="操作人" width="120" />
        <el-table-column prop="createdAt" label="时间" width="190" />
      </el-table>
    </el-dialog>

    <el-dialog v-model="importLogDialogVisible" title="导入/同步日志明细" width="680px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="批次">{{ activeImportLog.batchId || activeImportLog.id || "-" }}</el-descriptions-item>
        <el-descriptions-item label="操作">{{ activeImportLog.operation || "-" }}</el-descriptions-item>
        <el-descriptions-item label="策略">{{ activeImportLog.strategy || "-" }}</el-descriptions-item>
        <el-descriptions-item label="结果">{{ activeImportLog.message || "-" }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ activeImportLog.createdAt || "-" }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <el-dialog v-model="dataSourceDialogVisible" title="新增 API 数据源" width="560px">
      <el-form :model="dataSourceForm" label-width="92px">
        <el-form-item label="名称" required>
          <el-input v-model="dataSourceForm.name" placeholder="例如：渠道签约进度接口" />
        </el-form-item>
        <el-form-item label="来源系统" required>
          <el-input v-model="dataSourceForm.sourceSystem" placeholder="例如：channel_progress" />
        </el-form-item>
        <el-form-item label="接口地址">
          <el-input v-model="dataSourceForm.endpoint" placeholder="https://..." />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="dataSourceForm.enabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dataSourceDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingDataSource" @click="createDataSource">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="intendedDialogVisible" title="新增意向渠道" width="520px">
      <el-form :model="intendedForm" label-width="88px">
        <el-form-item label="渠道名称" required>
          <el-input v-model="intendedForm.name" placeholder="例如：鲁中社区团购联盟" />
        </el-form-item>
        <el-form-item label="城市">
          <el-input v-model="intendedForm.city" placeholder="城市" />
        </el-form-item>
        <el-form-item label="负责BD">
          <el-select v-model="intendedForm.ownerBd" placeholder="选择负责 BD" filterable allow-create default-first-option>
            <el-option v-for="bd in bdOptions" :key="bd.value" :label="bd.label" :value="bd.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="意向度">
          <el-select v-model="intendedForm.level">
            <el-option label="A" value="A" />
            <el-option label="B" value="B" />
            <el-option label="C" value="C" />
          </el-select>
        </el-form-item>
        <el-form-item label="下一步">
          <el-input v-model="intendedForm.nextStep" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="计划跟进">
          <el-date-picker v-model="intendedForm.followAt" value-format="YYYY-MM-DD" type="date" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="intendedDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingIntended" @click="createIntended">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage, type UploadFile } from "element-plus";
import { ChannelType, ImportSourceType, UserRoleCode, type ChannelSigningImportPreview } from "@haojisong/shared";
import { http } from "@/api/http";

interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface ProgressRow extends Record<string, unknown> {
  id?: string;
  name?: string;
  type?: string;
  city?: string;
  ownerBd?: string;
  sourceType?: string;
}

type PersonRow = { id: string; name: string; roleCode: string; region?: string; parentId?: string };

const channels = ref<ProgressRow[]>([]);
const stores = ref<ProgressRow[]>([]);
const intendedChannels = ref<ProgressRow[]>([]);

const filters = ref({
  city: "",
  owner: "",
  sourceType: "",
  keyword: ""
});

const importLoading = ref(false);
const commitLoading = ref(false);
const logsLoading = ref(false);
const preview = ref<ChannelSigningImportPreview | null>(null);
const importLogs = ref<Array<Record<string, unknown>>>([]);
const businessLogs = ref<ProgressRow[]>([]);
const dataSources = ref<Array<Record<string, unknown>>>([]);
const syncJobs = ref<Array<Record<string, unknown>>>([]);
const personnel = ref<PersonRow[]>([]);
const loadError = ref("");
const progressLoading = ref(false);
const businessLogsLoading = ref(false);
const channelDialogVisible = ref(false);
const storeDialogVisible = ref(false);
const savingChannel = ref(false);
const savingStore = ref(false);
const editingChannelId = ref("");
const editingStoreId = ref("");
const logDialogVisible = ref(false);
const intendedDialogVisible = ref(false);
const logDialogTitle = ref("操作日志");
const selectedLogs = ref<ProgressRow[]>([]);
const savingIntended = ref(false);
const activeTab = ref("import");
const importLogDialogVisible = ref(false);
const activeImportLog = ref<Record<string, unknown>>({});
const dataSourceDialogVisible = ref(false);
const savingDataSource = ref(false);
const dataSourceForm = ref({
  name: "渠道签约进度 API",
  sourceSystem: "channel_progress",
  sourceType: "API",
  endpoint: "",
  enabled: true
});
const storeStatuses = ["待签约", "收集建店资料", "收集商品资料", "资料全部收集", "已开业", "搁置"];
const channelForm = ref({
  name: "",
  type: ChannelType.CityServiceProvider,
  city: "",
  ownerBd: "",
  monthlyTarget: 0,
  remark: ""
});
const storeForm = ref({
  name: "",
  city: "",
  status: "待签约",
  responsibleBd: "",
  remark: ""
});
const intendedForm = ref({
  name: "",
  city: "",
  ownerBd: "",
  level: "B",
  nextStep: "",
  followAt: ""
});

const filteredChannels = computed(() => filterRows(channels.value));
const filteredStores = computed(() => filterRows(stores.value));
const filteredIntendedChannels = computed(() => filterRows(intendedChannels.value));
const latestSyncText = computed(() => {
  const latest = [...syncJobs.value, ...importLogs.value]
    .map((item) => String(item.startedAt ?? item.createdAt ?? ""))
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a))[0];
  return latest ? `上次同步：${formatDateTime(latest)}` : "上次同步：暂无真实同步记录";
});
const syncStatText = computed(() => {
  const done = syncJobs.value.filter((item) => ["SUCCESS", "DONE", "COMPLETED"].includes(String(item.status ?? "").toUpperCase())).length;
  const failed = syncJobs.value.filter((item) => ["FAILED", "ERROR"].includes(String(item.status ?? "").toUpperCase())).length;
  if (syncJobs.value.length) {
    return `同步任务 ${syncJobs.value.length} 个，成功 ${done} 个，失败 ${failed} 个`;
  }
  return importLogs.value.length ? `导入日志 ${importLogs.value.length} 条` : "暂无 API 同步任务";
});
const bdOptions = computed(() =>
  personnel.value
    .filter((item) => item.roleCode === UserRoleCode.Bd)
    .map((item) => ({
      value: item.id,
      name: item.name,
      label: `${item.name}${item.region ? `（${item.region}）` : ""}`
    }))
);

onMounted(() => {
  void loadInitialData();
});

async function loadInitialData() {
  loadError.value = "";
  const tasks = [
    { name: "人员选项", run: loadPersonnel },
    { name: "导入日志", run: loadImportLogs },
    { name: "跟进日志", run: loadBusinessLogs },
    { name: "API 同步", run: loadSyncData },
    { name: "渠道/门店进度", run: loadProgressData }
  ];
  const failed: string[] = [];
  await Promise.all(
    tasks.map(async (task) => {
      try {
        await task.run();
      } catch {
        failed.push(task.name);
      }
    })
  );
  if (failed.length) {
    loadError.value = `${failed.join("、")}加载失败，请点击重新加载。`;
  }
}

async function loadPersonnel() {
  const { data } = await http.get<{ items: PersonRow[] }>("/personnel");
  personnel.value = (data.items || []).filter((item) => !isSmokeRecord(item as unknown as Record<string, unknown>, ["id", "name", "username", "remark"]));
}

async function handleImportFile(file: UploadFile) {
  const raw = file.raw;
  if (!raw) {
    return;
  }
  importLoading.value = true;
  try {
    const form = new FormData();
    form.append("file", raw);
    const { data } = await http.post<ChannelSigningImportPreview>("/imports/channel-signing-progress/preview", form);
    preview.value = data;
  } finally {
    importLoading.value = false;
  }
}

async function commitImport() {
  if (!preview.value) {
    return;
  }
  commitLoading.value = true;
  try {
    await http.post("/imports/channel-signing-progress/commit", {
      batchId: preview.value.batchId,
      strategy: "manual_review"
    });
    preview.value = null;
    await loadProgressData();
    await loadImportLogs();
  } finally {
    commitLoading.value = false;
  }
}

async function loadImportLogs() {
  logsLoading.value = true;
  try {
    const { data } = await http.get<Array<Record<string, unknown>>>("/imports/logs");
    importLogs.value = data.filter((item) => !isSmokeRecord(item));
  } finally {
    logsLoading.value = false;
  }
}

async function loadSyncData() {
  const [{ data: sources }, { data: jobs }] = await Promise.all([
    http.get<Array<Record<string, unknown>>>("/sync/data-sources"),
    http.get<Array<Record<string, unknown>>>("/sync/jobs")
  ]);
  dataSources.value = sources;
  syncJobs.value = jobs.filter((item) => !isSmokeRecord(item));
}

async function openSyncConfig() {
  activeTab.value = "sync";
  await loadSyncData();
}

async function triggerSync(id: string) {
  await http.post(`/sync/data-sources/${id}/trigger`);
  ElMessage.success("同步任务已创建");
  await loadSyncData();
  await loadProgressData();
}

async function triggerFirstEnabledSource() {
  const source = dataSources.value.find((item) => item.enabled) ?? dataSources.value[0];
  if (!source?.id) {
    ElMessage.warning("请先新增 API 数据源");
    return;
  }
  activeTab.value = "sync";
  await triggerSync(String(source.id));
}

function openDataSourceDialog() {
  dataSourceDialogVisible.value = true;
}

async function createDataSource() {
  if (!dataSourceForm.value.name.trim() || !dataSourceForm.value.sourceSystem.trim()) {
    ElMessage.warning("请填写数据源名称和来源系统");
    return;
  }
  savingDataSource.value = true;
  try {
    await http.post("/sync/data-sources", {
      ...dataSourceForm.value,
      mappingConfig: { mode: "same_as_excel", targetTypes: ["channels", "stores", "intendedChannels"] }
    });
    ElMessage.success("数据源已新增");
    dataSourceDialogVisible.value = false;
    dataSourceForm.value = {
      name: "渠道签约进度 API",
      sourceSystem: "channel_progress",
      sourceType: "API",
      endpoint: "",
      enabled: true
    };
    activeTab.value = "sync";
    await loadSyncData();
  } finally {
    savingDataSource.value = false;
  }
}

function openImportLog(row: Record<string, unknown>) {
  activeImportLog.value = row;
  importLogDialogVisible.value = true;
}

function downloadImportLog(row: Record<string, unknown>) {
  const content = JSON.stringify(row, null, 2);
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `导入同步日志-${String(row.batchId ?? row.id ?? Date.now())}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function downloadExport(url: string, filename: string) {
  const { data } = await http.get<string>(url, { responseType: "text" });
  const blob = new Blob(["\uFEFF", data], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function createChannel() {
  if (!channelForm.value.name.trim()) {
    ElMessage.warning("请填写渠道名称");
    return;
  }
  savingChannel.value = true;
  try {
    if (editingChannelId.value) {
      await http.patch(`/channels/${editingChannelId.value}`, channelForm.value);
    } else {
      await http.post("/channels", channelForm.value);
    }
    ElMessage.success(editingChannelId.value ? "渠道已更新" : "渠道已新增");
    channelDialogVisible.value = false;
    editingChannelId.value = "";
    channelForm.value = {
      name: "",
      type: ChannelType.CityServiceProvider,
      city: "",
      ownerBd: "",
      monthlyTarget: 0,
      remark: ""
    };
    await loadProgressData();
    await loadBusinessLogs();
  } finally {
    savingChannel.value = false;
  }
}

async function createStore() {
  if (!storeForm.value.name.trim()) {
    ElMessage.warning("请填写门店名称");
    return;
  }
  savingStore.value = true;
  try {
    if (editingStoreId.value) {
      await http.patch(`/stores/${editingStoreId.value}`, storeForm.value);
    } else {
      await http.post("/stores", storeForm.value);
    }
    ElMessage.success(editingStoreId.value ? "门店已更新" : "门店已新增");
    storeDialogVisible.value = false;
    editingStoreId.value = "";
    storeForm.value = {
      name: "",
      city: "",
      status: "待签约",
      responsibleBd: "",
      remark: ""
    };
    await loadProgressData();
    await loadBusinessLogs();
  } finally {
    savingStore.value = false;
  }
}

function openChannelDialog(row?: ProgressRow) {
  editingChannelId.value = String(row?.id ?? "");
  channelForm.value = {
    name: String(row?.name ?? ""),
    type: normalizeChannelTypeValue(row?.type),
    city: String(row?.city ?? ""),
    ownerBd: String(row?.ownerBd ?? ""),
    monthlyTarget: Number(row?.monthlyTarget ?? 0),
    remark: String(row?.remark ?? "")
  };
  channelDialogVisible.value = true;
}

function showStoreLogs(row: ProgressRow) {
  selectedLogs.value = businessLogs.value.filter((item) => item.targetId === row.id || item.targetName === row.name);
  logDialogTitle.value = `${row.name ?? "门店"}操作日志`;
  logDialogVisible.value = true;
}

async function createIntended() {
  if (!intendedForm.value.name.trim()) {
    ElMessage.warning("请填写渠道名称");
    return;
  }
  savingIntended.value = true;
  try {
    await http.post("/channels/intended", intendedForm.value);
    ElMessage.success("意向渠道已新增");
    intendedDialogVisible.value = false;
    intendedForm.value = { name: "", city: "", ownerBd: "", level: "B", nextStep: "", followAt: "" };
    await loadProgressData();
  } finally {
    savingIntended.value = false;
  }
}

async function followUpIntended(row: ProgressRow) {
  if (!row.id) {
    ElMessage.warning("缺少意向渠道 ID");
    return;
  }
  await http.post(`/channels/intended/${row.id}/follow-up`, {
    remark: "后台记录一次意向渠道跟进",
    level: row.level || "B",
    followAt: row.followAt
  });
  ElMessage.success("意向渠道跟进已记录");
  await loadProgressData();
  await loadBusinessLogs();
}

async function convertIntended(row: ProgressRow) {
  if (!row.id) {
    ElMessage.warning("缺少意向渠道 ID");
    return;
  }
  await http.post(`/channels/intended/${row.id}/convert`);
  ElMessage.success("已转为签约渠道");
  await loadProgressData();
  await loadBusinessLogs();
}

function normalizeChannelTypeValue(value: unknown) {
  const text = String(value ?? "");
  if (text === ChannelType.CorePartner || text === "CORE_PARTNER") {
    return ChannelType.CorePartner;
  }
  if (text === ChannelType.CityPartner || text === "CITY_PARTNER") {
    return ChannelType.CityPartner;
  }
  return ChannelType.CityServiceProvider;
}

async function loadBusinessLogs() {
  businessLogsLoading.value = true;
  try {
    const [{ data: channelLogs }, { data: storeLogs }] = await Promise.all([
      http.get<Array<Record<string, unknown>>>("/channels/operation-logs"),
      http.get<Array<Record<string, unknown>>>("/stores/operation-logs")
    ]);
    businessLogs.value = [...channelLogs, ...storeLogs]
      .filter((item) => !isSmokeRecord(item))
      .map(normalizeBusinessLog)
      .sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  } finally {
    businessLogsLoading.value = false;
  }
}

async function advanceStore(row: ProgressRow) {
  if (!row.id) {
    ElMessage.warning("缺少门店 ID，无法更新");
    return;
  }
  const nextStatus = nextStoreStatus(String(row.status ?? ""));
  const { data } = await http.post<{ accepted: boolean; message: string }>(`/stores/${row.id}/progress`, {
    status: nextStatus,
    remark: `由后台更新为：${nextStatus}`
  });
  if (data.accepted) {
    ElMessage.success(data.message);
    await loadProgressData();
    await loadBusinessLogs();
  }
}

async function followUpChannel(row: ProgressRow) {
  if (!row.id) {
    ElMessage.warning("缺少渠道 ID，无法记录跟进");
    return;
  }
  const { data } = await http.post<{ accepted: boolean; message: string }>(`/channels/${row.id}/follow-up`, {
    remark: "后台记录一次渠道跟进"
  });
  if (data.accepted) {
    ElMessage.success(data.message);
    await loadProgressData();
    await loadBusinessLogs();
  }
}

async function loadProgressData() {
  progressLoading.value = true;
  try {
    const [{ data: channelPage }, { data: storePage }, { data: intendedPage }] = await Promise.all([
      http.get<PageResult<Record<string, unknown>>>("/channels"),
      http.get<PageResult<Record<string, unknown>>>("/stores"),
      http.get<PageResult<Record<string, unknown>>>("/channels/intended")
    ]);
    channels.value = channelPage.items.filter((item) => !isSmokeRecord(item)).map(normalizeChannel);
    stores.value = storePage.items.filter((item) => !isSmokeRecord(item, ["id", "name", "storeName", "externalId"])).map(normalizeStore);
    intendedChannels.value = intendedPage.items.filter((item) => !isSmokeRecord(item)).map(normalizeIntendedChannel);
  } finally {
    progressLoading.value = false;
  }
}

function resetFilters() {
  filters.value = {
    city: "",
    owner: "",
    sourceType: "",
    keyword: ""
  };
}

function filterRows(rows: ProgressRow[]) {
  const keyword = filters.value.keyword.trim();
  return rows.filter((row) => {
    const rowText = [row.name, row.type, row.city, row.ownerBd, row.sourceType].filter(Boolean).join(" ");
    return (
      (!filters.value.city || row.city === filters.value.city) &&
      (!filters.value.owner || row.ownerBd === filters.value.owner) &&
      (!filters.value.sourceType || row.sourceType === filters.value.sourceType) &&
      (!keyword || rowText.includes(keyword))
    );
  });
}

function normalizeChannel(row: Record<string, unknown>): ProgressRow {
  return {
    ...row,
    name: String(row.name ?? row.channelName ?? ""),
    type: String(row.type ?? row.channelType ?? ChannelType.CityServiceProvider),
    ownerBd: String(row.ownerBd ?? row.salesOwner ?? ""),
    city: String(row.city ?? ""),
    sourceType: String(row.sourceType ?? ImportSourceType.Manual),
    monthlyTarget: Number(row.monthlyTarget ?? 0),
    monthlyCompleted: Number(row.monthlyCompleted ?? 0)
  };
}

function normalizeStore(row: Record<string, unknown>): ProgressRow {
  return {
    ...row,
    name: String(row.name ?? row.storeName ?? ""),
    ownerBd: String(row.ownerBd ?? row.responsibleBd ?? ""),
    city: String(row.city ?? ""),
    status: String(row.status ?? row.storeStatus ?? "待签约"),
    sourceType: String(row.sourceType ?? ImportSourceType.Manual),
    lastAction: String(row.lastAction ?? row.remark ?? "等待下一步跟进")
  };
}

function nextStoreStatus(status: string) {
  const flow = ["待签约", "收集建店资料", "收集商品资料", "资料全部收集", "已开业"];
  const index = flow.indexOf(status);
  return flow[Math.min(index + 1, flow.length - 1)] || flow[1];
}

function normalizeBusinessLog(row: Record<string, unknown>): ProgressRow {
  const type = String(row.type ?? "");
  return {
    ...row,
    typeLabel: type === "CHANNEL_FOLLOW_UP" ? "渠道跟进" : "门店推进",
    targetName: String(row.targetName ?? row.targetId ?? ""),
    operatorName: String(row.operatorName ?? "后台"),
    message: String(row.message ?? ""),
    createdAt: String(row.createdAt ?? "")
  };
}

function normalizeIntendedChannel(row: Record<string, unknown>): ProgressRow {
  return {
    ...row,
    name: String(row.name ?? row.channelName ?? ""),
    level: String(row.level ?? row.intentLevel ?? "B"),
    ownerBd: String(row.ownerBd ?? row.salesOwner ?? ""),
    city: String(row.city ?? ""),
    nextStep: String(row.nextStep ?? row.followUpStatus ?? ""),
    sourceType: String(row.sourceType ?? ImportSourceType.Manual)
  };
}

function isSmokeRecord(row: Record<string, unknown>, keys?: string[]) {
  const scopedKeys = keys ?? [
    "id",
    "name",
    "channelName",
    "storeName",
    "targetName",
    "message",
    "operatorName",
    "batchId",
    "sourceSystem",
    "externalId"
  ];
  return scopedKeys.some((key) => /端到端检查|验收线索|验收门店|阶段验收|真实模型验收|配置测试|测试BD|bd-demo/i.test(String(row[key] ?? "")));
}

function formatDateTime(value: string) {
  return value.replace("T", " ").slice(0, 16);
}
</script>
