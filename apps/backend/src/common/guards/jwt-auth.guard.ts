import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { DataScope, UserRoleCode } from "@haojisong/shared";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string>; user?: unknown }>();
    const auth = request.headers.authorization;
    if (!auth?.startsWith("Bearer ")) {
      return false;
    }
    request.user = this.decodeDevToken(auth.slice("Bearer ".length));
    return true;
  }

  private decodeDevToken(token: string) {
    if (token === "dev-channel") {
      return {
        id: "dev-channel",
        username: "channel",
        displayName: "王老板",
        roleCode: UserRoleCode.Channel,
        dataScope: DataScope.Channel,
        channelId: "channel-1",
        channelType: "核心合伙人"
      };
    }
    if (token === "dev-bd") {
      return {
        id: "dev-bd",
        username: "bd",
        displayName: "李仪航",
        roleCode: UserRoleCode.Bd,
        dataScope: DataScope.Self,
        regionId: "shandong"
      };
    }
    try {
      const payload = token.split(".")[1];
      const json = Buffer.from(payload, "base64url").toString("utf8");
      return JSON.parse(json) as Record<string, unknown>;
    } catch {
      return { id: "dev-user", username: "admin", roleCode: "SUPER_ADMIN", dataScope: "ALL" };
    }
  }
}
