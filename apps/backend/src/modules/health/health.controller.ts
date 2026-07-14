import { Controller, Get } from "@nestjs/common";

@Controller("health")
export class HealthController {
  @Get()
  check() {
    return {
      ok: true,
      service: "haojisong-sales-enablement",
      time: new Date().toISOString()
    };
  }
}
