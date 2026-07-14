import { Injectable } from "@nestjs/common";
import { ChannelType, DataScope, UserRoleCode } from "@haojisong/shared";
import { PrismaService } from "../prisma/prisma.service";
import { cleanRecords, isSmokeRecord } from "../../common/utils/smoke-filter";

@Injectable()
export class PersonnelService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly regions = [
    { id: "region-east", name: "华东一区", parentId: "user-sales-leader", managerId: "user-region-east" },
    { id: "region-shandong", name: "山东济南", parentId: "region-east", managerId: "user-region-east" }
  ];

  private readonly roles = [
    { code: UserRoleCode.SalesLeader, name: "销售总负责人", scope: "全局数据与目标设置" },
    { code: UserRoleCode.RegionManager, name: "区域负责人", scope: "区域数据与团队管理" },
    { code: UserRoleCode.Bd, name: "BD", scope: "本人门店、素材与业绩填报" },
    { code: UserRoleCode.Channel, name: "渠道账号", scope: "按渠道类型展示：核心合伙人、城市合伙人、城市服务商" },
    { code: UserRoleCode.SuperAdmin, name: "运营管理员", scope: "系统配置、素材审核与人员管理" }
  ];

  private readonly people: Array<Record<string, unknown>> = [
    {
      id: "user-sales-leader",
      name: "张总",
      phone: "13800000001",
      roleCode: UserRoleCode.SalesLeader,
      parentId: "",
      regionId: "all",
      region: "全国",
      status: "ACTIVE",
      remark: "销售总负责人",
      createdAt: "2026-05-18T08:00:00.000Z"
    },
    {
      id: "user-region-east",
      name: "周博",
      phone: "13800000004",
      roleCode: UserRoleCode.RegionManager,
      parentId: "user-sales-leader",
      regionId: "region-east",
      region: "华东一区",
      status: "ACTIVE",
      remark: "区域负责人",
      createdAt: "2026-05-18T08:05:00.000Z"
    },
    {
      id: "user-bd-li",
      name: "李仪航",
      phone: "13800000002",
      roleCode: UserRoleCode.Bd,
      parentId: "user-region-east",
      regionId: "region-shandong",
      region: "华东一区",
      status: "ACTIVE",
      remark: "济南 BD",
      createdAt: "2026-05-18T08:10:00.000Z"
    },
    {
      id: "user-channel-wang",
      name: "王老板",
      phone: "13800000003",
      roleCode: UserRoleCode.Channel,
      parentId: "user-bd-li",
      regionId: "region-shandong",
      channelType: ChannelType.CorePartner,
      region: "山东济南",
      status: "ACTIVE",
      remark: "城市服务商",
      createdAt: "2026-05-18T08:20:00.000Z"
    }
  ];

  async list() {
    await this.ensureSeedData();
    const [users, regions] = await Promise.all([
      this.prisma.user.findMany({ include: { role: true, region: true }, orderBy: { createdAt: "asc" } }),
      this.prisma.region.findMany({ orderBy: { level: "asc" } })
    ]);
    const people = cleanRecords(users.map(normalizeUser), ["id", "username", "name", "remark"]);
    return {
      items: people,
      roles: this.roles,
      regions: regions.map(normalizeRegion),
      tree: this.buildOrganizationTree(people, regions.map(normalizeRegion)),
      total: people.length
    };
  }

  listRoles() {
    return this.roles;
  }

  permissionMatrix() {
    return this.roles.map((role) => ({
      ...role,
      dataScope: dataScopeForRole(role.code),
      menus: menusForRole(role.code),
      actions: actionsForRole(role.code)
    }));
  }

  async logs() {
    const logs = await this.prisma.operationLog.findMany({
      where: { module: "PERSONNEL" },
      orderBy: { createdAt: "desc" },
      take: 80
    });
    return logs.map((log) => ({
      id: log.id,
      operation: log.operation,
      operatorId: log.operatorId,
      targetId: log.targetId,
      targetName: readLogName(log.afterData) || readLogName(log.beforeData) || log.targetId,
      beforeData: log.beforeData,
      afterData: log.afterData,
      remark: log.remark,
      createdAt: log.createdAt
    })).filter((log) => !isSmokeRecord(log, ["targetId", "targetName", "operatorId", "remark"]));
  }

  async organizationTree() {
    await this.ensureSeedData();
    const [users, regions] = await Promise.all([
      this.prisma.user.findMany({ include: { role: true, region: true }, orderBy: { createdAt: "asc" } }),
      this.prisma.region.findMany({ orderBy: { level: "asc" } })
    ]);
    return this.buildOrganizationTree(cleanRecords(users.map(normalizeUser), ["id", "username", "name", "remark"]), regions.map(normalizeRegion));
  }

  private buildOrganizationTree(people: Array<Record<string, unknown>>, regions: Array<{ id: string; name: string; parentId?: string; managerId?: string }>) {
    const leader = people.find((item) => item.roleCode === UserRoleCode.SalesLeader);
    return {
      id: String(leader?.id ?? "sales-leader"),
      label: String(leader?.name ?? "销售总负责人"),
      type: "leader",
      roleCode: UserRoleCode.SalesLeader,
      count: people.length,
      children: regions
        .filter((region) => region.parentId === String(leader?.id ?? "user-sales-leader"))
        .map((region) => this.buildRegionNode(region, people))
    };
  }

  async create(input: {
    name: string;
    phone?: string;
    roleCode: string;
    channelType?: string;
    region?: string;
    regionId?: string;
    parentId?: string;
    status?: string;
    remark?: string;
  }, operatorId = "system") {
    await this.ensureSeedData();
    const normalized = await this.normalizeOrgFields(input);
    const role = await this.roleByCode(String(input.roleCode ?? UserRoleCode.Bd));
    const item = await this.prisma.user.create({
      data: {
        id: `user-${Date.now()}`,
        username: this.usernameFrom(input.name, input.phone),
        passwordHash: "admin123",
        displayName: String(input.name ?? ""),
        phone: String(input.phone ?? ""),
        roleId: role?.id,
        channelType: input.roleCode === UserRoleCode.Channel ? String(input.channelType ?? ChannelType.CityServiceProvider) : "",
        supervisorId: normalized.parentId,
        regionId: normalized.regionId === "all" ? null : normalized.regionId,
        status: String(input.status ?? "ACTIVE") === "DISABLED" ? "DISABLED" : "ACTIVE",
        remark: String(input.remark ?? "")
      },
      include: { role: true, region: true }
    });
    await this.appendPersonnelLog("CREATE_USER", operatorId, item.id, null, normalizeUser(item), "新增人员");
    return normalizeUser(item);
  }

  async update(id: string, input: {
    name: string;
    phone?: string;
    roleCode: string;
    channelType?: string;
    region?: string;
    regionId?: string;
    parentId?: string;
    status?: string;
    remark?: string;
  }, operatorId = "system") {
    await this.ensureSeedData();
    const current = await this.prisma.user.findUnique({ where: { id }, include: { role: true, region: true } });
    const currentNormalized: Record<string, unknown> = current ? normalizeUser(current) : { id };
    const normalized = await this.normalizeOrgFields(input, currentNormalized);
    const role = await this.roleByCode(String(input.roleCode ?? currentNormalized.roleCode ?? UserRoleCode.Bd));
    const next = await this.prisma.user.upsert({
      where: { id },
      create: {
        id,
        username: this.usernameFrom(input.name, input.phone),
        passwordHash: "admin123",
        displayName: String(input.name ?? ""),
        phone: String(input.phone ?? ""),
        roleId: role?.id,
        channelType: String(input.roleCode ?? currentNormalized.roleCode) === UserRoleCode.Channel ? String(input.channelType ?? ChannelType.CityServiceProvider) : "",
        supervisorId: normalized.parentId,
        regionId: normalized.regionId === "all" ? null : normalized.regionId,
        status: String(input.status ?? "ACTIVE") === "DISABLED" ? "DISABLED" : "ACTIVE",
        remark: String(input.remark ?? "")
      },
      update: {
        displayName: String(input.name ?? currentNormalized.name ?? ""),
        phone: String(input.phone ?? currentNormalized.phone ?? ""),
        roleId: role?.id,
        channelType: String(input.roleCode ?? currentNormalized.roleCode) === UserRoleCode.Channel ? String(input.channelType ?? currentNormalized.channelType ?? ChannelType.CityServiceProvider) : "",
        supervisorId: normalized.parentId,
        regionId: normalized.regionId === "all" ? null : normalized.regionId,
        status: String(input.status ?? currentNormalized.status ?? "ACTIVE") === "DISABLED" ? "DISABLED" : "ACTIVE",
        remark: String(input.remark ?? currentNormalized.remark ?? "")
      },
      include: { role: true, region: true }
    });
    const normalizedNext = normalizeUser(next);
    await this.appendPersonnelLog("UPDATE_USER", operatorId, id, currentNormalized, normalizedNext, "更新人员/角色/归属");
    return normalizedNext;
  }

  private async appendPersonnelLog(
    operation: string,
    operatorId: string,
    targetId: string,
    beforeData: Record<string, unknown> | null,
    afterData: Record<string, unknown>,
    remark: string
  ) {
    await this.prisma.operationLog.create({
      data: {
        module: "PERSONNEL",
        operation,
        operatorId,
        targetType: "USER",
        targetId,
        beforeData: (beforeData || undefined) as never,
        afterData: afterData as never,
        remark
      }
    });
  }

  private buildRegionNode(region: { id: string; name: string; managerId?: string }, people: Array<Record<string, unknown>>) {
    const manager = people.find((item) => item.id === region.managerId);
    const bds = people.filter((item) => item.roleCode === UserRoleCode.Bd && item.parentId === region.managerId);
    return {
      id: region.id,
      label: region.name,
      type: "region",
      managerId: region.managerId,
      managerName: manager?.name ?? "",
      count: people.filter((item) => item.regionId === region.id || item.parentId === region.managerId).length,
      children: bds.map((bd) => ({
        id: String(bd.id),
        label: String(bd.name),
        type: "bd",
        roleCode: UserRoleCode.Bd,
        count: people.filter((item) => item.parentId === bd.id).length,
        children: people
          .filter((item) => item.roleCode === UserRoleCode.Channel && item.parentId === bd.id)
          .map((channel) => ({
            id: String(channel.id),
            label: `${String(channel.name)}（${String(channel.channelType ?? "渠道账号")}）`,
            type: "channel",
            roleCode: UserRoleCode.Channel,
            count: 0
          }))
      }))
    };
  }

  private async normalizeOrgFields(
    input: { roleCode?: string; parentId?: string; regionId?: string; region?: string },
    current: Record<string, unknown> = {}
  ) {
    const roleCode = String(input.roleCode ?? current.roleCode ?? UserRoleCode.Bd);
    const parentId = String(input.parentId ?? current.parentId ?? this.defaultParent(roleCode));
    const regionId = String(input.regionId ?? current.regionId ?? (await this.inferRegionId(roleCode, parentId)));
    const region = String(input.region ?? current.region ?? (await this.regionName(regionId)));
    return { parentId, regionId, region };
  }

  private defaultParent(roleCode: string) {
    if (roleCode === UserRoleCode.RegionManager) return "user-sales-leader";
    if (roleCode === UserRoleCode.Bd) return "user-region-east";
    if (roleCode === UserRoleCode.Channel) return "user-bd-li";
    return "";
  }

  private async inferRegionId(roleCode: string, parentId: string) {
    if (roleCode === UserRoleCode.SalesLeader || roleCode === UserRoleCode.SuperAdmin) return "all";
    const parent = await this.prisma.user.findUnique({ where: { id: parentId } });
    return String(parent?.regionId ?? "region-shandong");
  }

  private async regionName(regionId: string) {
    if (regionId === "all") return "全国";
    return (await this.prisma.region.findUnique({ where: { id: regionId } }))?.name ?? "";
  }

  private async roleByCode(code: string) {
    return this.prisma.role.findUnique({ where: { code } });
  }

  private usernameFrom(name?: string, phone?: string) {
    return phone || `user_${String(name || Date.now()).replace(/\s+/g, "_")}_${Date.now()}`;
  }

  private async ensureSeedData() {
    for (const role of this.roles) {
      await this.prisma.role.upsert({
        where: { code: role.code },
        create: {
          code: role.code,
          name: role.name,
          dataScope: dataScopeForRole(role.code),
          permissions: { scope: role.scope }
        },
        update: {
          name: role.name,
          dataScope: dataScopeForRole(role.code),
          permissions: { scope: role.scope }
        }
      });
    }
    for (const region of this.regions) {
      await this.prisma.region.upsert({
        where: { id: region.id },
        create: { id: region.id, name: region.name, parentId: region.parentId, level: region.id === "region-east" ? 1 : 2 },
        update: { name: region.name, parentId: region.parentId, level: region.id === "region-east" ? 1 : 2 }
      });
    }
    for (const person of this.people) {
      const role = await this.roleByCode(String(person.roleCode));
      await this.prisma.user.upsert({
        where: { id: String(person.id) },
        create: {
          id: String(person.id),
          username: defaultUsername(String(person.roleCode)),
          passwordHash: "admin123",
          displayName: String(person.name),
          phone: String(person.phone ?? ""),
          status: String(person.status) === "DISABLED" ? "DISABLED" : "ACTIVE",
          roleId: role?.id,
          regionId: String(person.regionId) === "all" ? null : String(person.regionId ?? ""),
          supervisorId: String(person.parentId ?? ""),
          channelType: String(person.channelType ?? ""),
          remark: String(person.remark ?? "")
        },
        update: {
          displayName: String(person.name),
          phone: String(person.phone ?? ""),
          roleId: role?.id,
          regionId: String(person.regionId) === "all" ? null : String(person.regionId ?? ""),
          supervisorId: String(person.parentId ?? ""),
          channelType: String(person.channelType ?? ""),
          remark: String(person.remark ?? "")
        }
      });
    }
  }
}

function dataScopeForRole(roleCode: UserRoleCode) {
  if (roleCode === UserRoleCode.SuperAdmin || roleCode === UserRoleCode.SalesLeader) return DataScope.All;
  if (roleCode === UserRoleCode.RegionManager) return DataScope.Region;
  if (roleCode === UserRoleCode.Channel) return DataScope.Channel;
  return DataScope.Self;
}

function defaultUsername(roleCode: string) {
  if (roleCode === UserRoleCode.SuperAdmin) return "admin";
  if (roleCode === UserRoleCode.SalesLeader) return "leader";
  if (roleCode === UserRoleCode.Bd) return "bd";
  if (roleCode === UserRoleCode.Channel) return "channel";
  return `user_${roleCode.toLowerCase()}`;
}

function menusForRole(roleCode: UserRoleCode) {
  if (roleCode === UserRoleCode.SuperAdmin) return ["dashboard", "channels", "stores", "materials", "ai", "performance", "feedback", "personnel", "settings"];
  if (roleCode === UserRoleCode.SalesLeader) return ["dashboard", "channels", "stores", "materials", "ai", "performance", "feedback", "personnel"];
  if (roleCode === UserRoleCode.RegionManager) return ["dashboard", "channels", "stores", "materials", "performance", "feedback", "personnel"];
  if (roleCode === UserRoleCode.Bd) return ["dashboard", "stores", "materials", "ai", "performance", "feedback"];
  if (roleCode === UserRoleCode.Channel) return ["dashboard", "stores", "materials", "feedback"];
  return ["dashboard"];
}

function actionsForRole(roleCode: UserRoleCode) {
  if (roleCode === UserRoleCode.SuperAdmin) return ["*"];
  if (roleCode === UserRoleCode.SalesLeader) return ["target:set", "performance:review", "ai:review", "material:publish", "personnel:manage"];
  if (roleCode === UserRoleCode.RegionManager) return ["performance:review", "store:view", "feedback:handle", "personnel:view"];
  if (roleCode === UserRoleCode.Bd) return ["performance:submit", "store:update", "material:download", "feedback:handle"];
  if (roleCode === UserRoleCode.Channel) return ["store:lead:create", "material:download", "feedback:create"];
  return [];
}

function readLogName(data: unknown) {
  if (!data || typeof data !== "object") return "";
  const record = data as Record<string, unknown>;
  return String(record.name ?? record.displayName ?? "");
}

function normalizeRegion(region: Record<string, unknown>) {
  return {
    id: String(region.id),
    name: String(region.name),
    parentId: String(region.parentId ?? ""),
    managerId: String(region.id) === "region-east" || String(region.id) === "region-shandong" ? "user-region-east" : ""
  };
}

function normalizeUser(user: Record<string, unknown>) {
  const role = typeof user.role === "object" && user.role ? (user.role as Record<string, unknown>) : {};
  const region = typeof user.region === "object" && user.region ? (user.region as Record<string, unknown>) : {};
  return {
    id: String(user.id),
    username: String(user.username ?? ""),
    name: String(user.displayName ?? user.name ?? ""),
    phone: String(user.phone ?? ""),
    roleCode: String(role.code ?? user.roleCode ?? UserRoleCode.Bd),
    channelType: String(user.channelType ?? ""),
    parentId: String(user.supervisorId ?? user.parentId ?? ""),
    regionId: String(user.regionId ?? "all"),
    region: String(region.name ?? user.region ?? ""),
    status: String(user.status ?? "ACTIVE"),
    remark: String(user.remark ?? ""),
    createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt ?? ""),
    updatedAt: user.updatedAt instanceof Date ? user.updatedAt.toISOString() : String(user.updatedAt ?? "")
  };
}
