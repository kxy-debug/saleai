import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("system-log")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("system-log")
export class SystemLogController {
  @Get("recent")
  recent() {
    return [
      { id: "log-1", module: "performance", operation: "SUBMIT", operator: "李仪航", createdAt: new Date().toISOString() },
      { id: "log-2", module: "ai", operation: "AUTO_REVIEW_TOGGLE", operator: "张总", createdAt: new Date().toISOString() }
    ];
  }
}
