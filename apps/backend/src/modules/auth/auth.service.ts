import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { DataScope, UserRoleCode } from "@haojisong/shared";
import { PrismaService } from "../prisma/prisma.service";

interface RoleProfile {
    user: {
      id: string;
      username: string;
      displayName: string;
      roleCode: UserRoleCode;
      dataScope: DataScope;
      regionId?: string;
      channelId?: string;
      channelType?: string;
    };
  menus: string[];
  actions: string[];
}

const roleProfiles: Record<string, RoleProfile> = {
  admin: {
    user: {
      id: "dev-admin",
      username: "admin",
      displayName: "张总",
      roleCode: UserRoleCode.SuperAdmin,
      dataScope: DataScope.All
    },
    menus: ["dashboard", "channels", "stores", "materials", "ai", "performance", "feedback", "personnel", "settings"],
    actions: ["*"]
  },
  leader: {
    user: {
      id: "dev-leader",
      username: "leader",
      displayName: "销售总负责人",
      roleCode: UserRoleCode.SalesLeader,
      dataScope: DataScope.All
    },
    menus: ["dashboard", "channels", "stores", "materials", "ai", "performance", "feedback", "personnel"],
    actions: ["target:set", "performance:review", "ai:review", "material:publish", "personnel:manage"]
  },
  bd: {
    user: {
      id: "dev-bd",
      username: "bd",
      displayName: "李仪航",
      roleCode: UserRoleCode.Bd,
      dataScope: DataScope.Self,
      regionId: "shandong"
    },
    menus: ["dashboard", "stores", "materials", "ai", "performance", "feedback"],
    actions: ["performance:submit", "store:update", "material:download", "feedback:handle"]
  },
  channel: {
    user: {
      id: "dev-channel",
      username: "channel",
      displayName: "王老板",
      roleCode: UserRoleCode.Channel,
      dataScope: DataScope.Channel,
      channelId: "channel-1",
      channelType: "核心合伙人"
    },
    menus: ["dashboard", "stores", "materials", "feedback"],
    actions: ["store:lead:create", "material:download", "feedback:create"]
  }
};

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  async login(username: string, password: string) {
    const profile = await this.resolveProfile(username);
    if (!profile || password !== "admin123") {
      throw new UnauthorizedException("账号或密码错误");
    }
    return {
      token: this.jwt.sign(profile.user),
      user: profile.user,
      menus: profile.menus,
      actions: profile.actions
    };
  }

  async permissions(username = "admin") {
    const profile = (await this.resolveProfile(username)) ?? roleProfiles.admin;
    return {
      user: profile.user,
      menus: profile.menus,
      actions: profile.actions,
      dataScope: profile.user.dataScope
    };
  }

  getDevProfile(username: string) {
    return roleProfiles[username]?.user;
  }

  private async resolveProfile(username: string): Promise<RoleProfile | undefined> {
    const user = await this.prisma.user.findUnique({ where: { username }, include: { role: true } }).catch(() => null);
    if (!user?.role) {
      return roleProfiles[username];
    }
    const roleCode = user.role.code as UserRoleCode;
    const dataScope = String(user.role.dataScope) as DataScope;
    return {
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        roleCode,
        dataScope,
        regionId: user.regionId || undefined,
        channelId: roleCode === UserRoleCode.Channel ? "channel-1" : undefined,
        channelType: user.channelType || undefined
      },
      menus: menusForRole(roleCode),
      actions: actionsForRole(roleCode)
    };
  }
}

function menusForRole(roleCode: UserRoleCode) {
  if (roleCode === UserRoleCode.SuperAdmin) return roleProfiles.admin.menus;
  if (roleCode === UserRoleCode.SalesLeader) return roleProfiles.leader.menus;
  if (roleCode === UserRoleCode.Bd) return roleProfiles.bd.menus;
  if (roleCode === UserRoleCode.Channel) return roleProfiles.channel.menus;
  return ["dashboard", "channels", "stores", "materials", "performance"];
}

function actionsForRole(roleCode: UserRoleCode) {
  if (roleCode === UserRoleCode.SuperAdmin) return ["*"];
  if (roleCode === UserRoleCode.SalesLeader) return roleProfiles.leader.actions;
  if (roleCode === UserRoleCode.Bd) return roleProfiles.bd.actions;
  if (roleCode === UserRoleCode.Channel) return roleProfiles.channel.actions;
  return [];
}
