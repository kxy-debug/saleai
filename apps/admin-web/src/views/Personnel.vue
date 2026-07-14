<template>
  <section class="page">
    <div class="page-heading">
      <div>
        <h2>人员管理</h2>
        <p>角色先保持简单：销售总负责人、区域经理、BD、渠道账号、超级管理员。</p>
      </div>
      <el-button type="primary" @click="openDialog()">新增人员</el-button>
    </div>

    <div class="personnel-summary">
      <div class="personnel-guide">
        <strong>人员怎么加和管理</strong>
        <small>从右上角“新增人员”录入姓名、手机号、角色和归属区域；后续登录账号、数据权限、目标归属都按这里的角色和区域扩展。</small>
      </div>
      <div v-for="item in summary" :key="item.label" class="personnel-stat">
        <strong>{{ item.value }}</strong>
        <small>{{ item.label }}</small>
      </div>
    </div>

    <div class="role-strip">
      <el-card v-for="role in roles" :key="String(role.code)" shadow="never" class="role-card">
        <strong>{{ role.name }}</strong>
        <small>{{ role.scope }}</small>
      </el-card>
    </div>

    <el-card shadow="never" class="panel permission-panel">
      <template #header>
        <div class="panel-title">
          <strong>角色权限矩阵</strong>
          <small>先保持 5 类角色，菜单和动作权限由后台接口返回。</small>
        </div>
      </template>
      <el-table :data="permissions" size="small" stripe>
        <el-table-column prop="name" label="角色" width="130" />
        <el-table-column prop="dataScope" label="数据范围" width="120" />
        <el-table-column label="菜单权限" min-width="260">
          <template #default="{ row }">
            <el-tag v-for="menu in row.menus" :key="menu" size="small" effect="plain">{{ menu }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="动作权限" min-width="260">
          <template #default="{ row }">
            <el-tag v-for="action in row.actions" :key="action" size="small" type="success" effect="plain">{{ action }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <div class="org-layout">
      <el-card shadow="never" class="panel org-tree-panel">
        <template #header>
          <div class="panel-title">
            <strong>组织层级</strong>
            <el-button link @click="activeNodeId = ''">全部</el-button>
          </div>
        </template>
        <el-tree
          :data="treeData"
          node-key="id"
          default-expand-all
          highlight-current
          :props="{ label: 'label', children: 'children' }"
          @node-click="selectNode"
        >
          <template #default="{ data }">
            <span class="org-node">
              <span>{{ data.label }}</span>
              <small v-if="data.count">{{ data.count }}</small>
            </span>
          </template>
        </el-tree>
      </el-card>

      <el-card shadow="never" class="panel">
        <template #header>
          <div class="panel-title">
            <strong>{{ activeNodeTitle }}</strong>
            <small>销售负责人 / 区域负责人 / BD / 渠道账号逐级管理</small>
          </div>
        </template>
        <el-table v-loading="loading" :data="people" stripe>
          <el-table-column prop="name" label="姓名" min-width="120" />
          <el-table-column prop="phone" label="手机号" min-width="140" />
          <el-table-column prop="roleName" label="角色/渠道类型" width="160" />
          <el-table-column prop="parentName" label="上级" min-width="120" />
          <el-table-column prop="region" label="区域/归属" min-width="140" />
          <el-table-column prop="statusLabel" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" effect="light">{{ row.statusLabel }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" min-width="180" />
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openDialog(row)">编辑</el-button>
              <el-button link @click="toggleStatus(row)">{{ row.status === "ACTIVE" ? "停用" : "启用" }}</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="panel-title">
          <strong>人员操作日志</strong>
          <small>新增、编辑、角色和归属变更都会记录。</small>
        </div>
      </template>
      <el-table :data="personnelLogs" size="small" stripe>
        <el-table-column prop="createdAtText" label="时间" width="170" />
        <el-table-column prop="operation" label="操作" width="130" />
        <el-table-column prop="targetName" label="对象" width="130" />
        <el-table-column prop="operatorId" label="操作人" width="150" />
        <el-table-column prop="remark" label="说明" min-width="220" />
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="人员信息" width="520px">
      <el-form :model="form" label-width="88px">
        <el-form-item label="姓名" required>
          <el-input v-model="form.name" placeholder="人员姓名" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" placeholder="登录手机号/联系方式" />
        </el-form-item>
        <el-form-item label="角色" required>
          <el-select v-model="form.roleCode">
            <el-option v-for="role in roles" :key="String(role.code)" :label="role.name" :value="String(role.code)" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.roleCode === UserRoleCode.Channel" label="渠道类型">
          <el-select v-model="form.channelType">
            <el-option v-for="type in channelTypes" :key="type" :label="type" :value="type" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.roleCode !== UserRoleCode.SalesLeader && form.roleCode !== UserRoleCode.SuperAdmin" label="上级">
          <el-select v-model="form.parentId" placeholder="选择直属上级">
            <el-option
              v-for="person in parentOptions"
              :key="String(person.id)"
              :label="`${person.name}（${person.roleName}）`"
              :value="String(person.id)"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="区域">
          <el-select v-model="form.regionId" placeholder="选择区域" @change="syncRegionName">
            <el-option label="全国" value="all" />
            <el-option v-for="region in regions" :key="region.id" :label="region.name" :value="region.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio-button label="ACTIVE">启用</el-radio-button>
            <el-radio-button label="DISABLED">停用</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="savePerson">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { UserRoleCode } from "@haojisong/shared";
import { http } from "@/api/http";

type RoleRow = { code: string; name: string; scope: string };
type PermissionRow = RoleRow & { dataScope: string; menus: string[]; actions: string[] };
type RegionRow = { id: string; name: string; parentId?: string; managerId?: string };
type OrgNode = { id: string; label: string; type: string; roleCode?: string; count?: number; children?: OrgNode[] };
type PersonRow = Record<string, unknown> & {
  id?: string;
  name?: string;
  status?: string;
  roleCode?: string;
  parentId?: string;
  regionId?: string;
  region?: string;
};

const loading = ref(false);
const saving = ref(false);
const dialogVisible = ref(false);
const editingId = ref("");
const rawPeople = ref<PersonRow[]>([]);
const roles = ref<RoleRow[]>([]);
const permissions = ref<PermissionRow[]>([]);
const personnelLogs = ref<Array<Record<string, unknown>>>([]);
const regions = ref<RegionRow[]>([]);
const orgTree = ref<OrgNode | null>(null);
const activeNodeId = ref("");
const activeNodeTitle = ref("全部人员");
const form = ref({
  name: "",
  phone: "",
  roleCode: UserRoleCode.Bd,
  channelType: "城市服务商",
  parentId: "user-region-east",
  regionId: "region-shandong",
  region: "",
  status: "ACTIVE",
  remark: ""
});

const channelTypes = ["核心合伙人", "城市合伙人", "城市服务商"];
const treeData = computed(() => (orgTree.value ? [orgTree.value] : []));
const people = computed(() =>
  filteredRawPeople.value.map((item) => {
    const role = roles.value.find((row) => row.code === item.roleCode);
    const isChannel = item.roleCode === UserRoleCode.Channel;
    const parent = rawPeople.value.find((row) => row.id === item.parentId);
    return {
      ...item,
      roleName: isChannel ? String(item.channelType || item.remark || role?.name || item.roleCode) : role?.name || item.roleCode,
      parentName: parent?.name || "无",
      statusLabel: item.status === "ACTIVE" ? "启用" : "停用"
    };
  })
);
const filteredRawPeople = computed(() => {
  if (!activeNodeId.value) return rawPeople.value;
  const selected = findNode(treeData.value, activeNodeId.value);
  if (!selected) return rawPeople.value;
  if (selected.type === "leader") return rawPeople.value;
  if (selected.type === "region") {
    return rawPeople.value.filter((item) => item.regionId === selected.id || item.parentId === selected.id || item.id === selected.id);
  }
  return rawPeople.value.filter((item) => item.id === selected.id || item.parentId === selected.id);
});
const summary = computed(() => [
  { label: "总人员", value: rawPeople.value.length },
  { label: "区域负责人", value: rawPeople.value.filter((item) => item.roleCode === UserRoleCode.RegionManager).length },
  { label: "BD", value: rawPeople.value.filter((item) => item.roleCode === UserRoleCode.Bd).length },
  { label: "渠道账号", value: rawPeople.value.filter((item) => item.roleCode === UserRoleCode.Channel).length },
]);
const parentOptions = computed(() => {
  const allowed = parentRoleMap[String(form.value.roleCode)] || [];
  return peopleWithRoleName.value.filter((item) => allowed.includes(String(item.roleCode)) && item.id !== editingId.value);
});
const peopleWithRoleName = computed(() =>
  rawPeople.value.map((item) => ({
    ...item,
    roleName: roles.value.find((row) => row.code === item.roleCode)?.name || item.roleCode || ""
  }))
);
const parentRoleMap: Record<string, string[]> = {
  [UserRoleCode.RegionManager]: [UserRoleCode.SalesLeader],
  [UserRoleCode.Bd]: [UserRoleCode.RegionManager],
  [UserRoleCode.Channel]: [UserRoleCode.Bd]
};

onMounted(loadPeople);

async function loadPeople() {
  loading.value = true;
  try {
    const [{ data }, permissionResult, logResult] = await Promise.all([
      http.get<{ items: PersonRow[]; roles: RoleRow[]; regions: RegionRow[]; tree: OrgNode }>("/personnel"),
      http.get<PermissionRow[]>("/personnel/permissions"),
      http.get<Array<Record<string, unknown>>>("/personnel/operation-logs")
    ]);
    rawPeople.value = data.items;
    roles.value = data.roles;
    permissions.value = permissionResult.data;
    personnelLogs.value = logResult.data.map((item) => ({
      ...item,
      createdAtText: formatTime(item.createdAt)
    }));
    regions.value = data.regions || [];
    orgTree.value = data.tree;
  } finally {
    loading.value = false;
  }
}

function openDialog(row?: PersonRow) {
  editingId.value = String(row?.id ?? "");
  form.value = {
    name: String(row?.name ?? ""),
    phone: String(row?.phone ?? ""),
    roleCode: String(row?.roleCode ?? UserRoleCode.Bd) as UserRoleCode,
    channelType: String(row?.channelType ?? "城市服务商"),
    parentId: String(row?.parentId ?? defaultParentId(String(row?.roleCode ?? UserRoleCode.Bd))),
    regionId: String(row?.regionId ?? defaultRegionId(String(row?.roleCode ?? UserRoleCode.Bd))),
    region: String(row?.region ?? "山东济南"),
    status: String(row?.status ?? "ACTIVE"),
    remark: String(row?.remark ?? "")
  };
  dialogVisible.value = true;
}

function selectNode(node: OrgNode) {
  activeNodeId.value = node.id;
  activeNodeTitle.value = node.label;
}

function findNode(nodes: OrgNode[], id: string): OrgNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children || [], id);
    if (found) return found;
  }
  return null;
}

function syncRegionName(regionId: string) {
  form.value.region = regionId === "all" ? "全国" : regions.value.find((item) => item.id === regionId)?.name || "";
}

function defaultParentId(roleCode: string) {
  if (roleCode === UserRoleCode.RegionManager) return "user-sales-leader";
  if (roleCode === UserRoleCode.Bd) return "user-region-east";
  if (roleCode === UserRoleCode.Channel) return "user-bd-li";
  return "";
}

function defaultRegionId(roleCode: string) {
  if (roleCode === UserRoleCode.SalesLeader || roleCode === UserRoleCode.SuperAdmin) return "all";
  return "region-shandong";
}

async function savePerson() {
  if (!form.value.name.trim()) {
    ElMessage.warning("请填写姓名");
    return;
  }
  syncRegionName(form.value.regionId);
  saving.value = true;
  try {
    if (editingId.value) {
      await http.patch(`/personnel/${editingId.value}`, form.value);
    } else {
      await http.post("/personnel", form.value);
    }
    ElMessage.success("人员已保存");
    dialogVisible.value = false;
    await loadPeople();
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(row: PersonRow) {
  await http.patch(`/personnel/${row.id}`, {
    ...row,
    status: row.status === "ACTIVE" ? "DISABLED" : "ACTIVE"
  });
  await loadPeople();
}

function formatTime(value: unknown) {
  if (!value) return "";
  return new Date(String(value)).toLocaleString("zh-CN", { hour12: false });
}
</script>
