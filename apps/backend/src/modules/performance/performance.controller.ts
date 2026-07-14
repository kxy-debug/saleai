import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsArray, IsObject, IsOptional, IsString } from "class-validator";
import { CurrentUser, type RequestUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PerformanceService } from "./performance.service";

class SubmitPerformanceDto {
  @IsString()
  periodType!: "MONTH" | "WEEK";

  @IsString()
  periodKey!: string;

  @IsString()
  targetUserId!: string;

  @IsObject()
  data!: Record<string, number>;

  @IsOptional()
  @IsString()
  remark?: string;
}

class UpsertTargetDto {
  @IsString()
  periodType!: "MONTH" | "WEEK";

  @IsString()
  periodKey!: string;

  @IsOptional()
  @IsString()
  targetUserId?: string;

  @IsOptional()
  @IsString()
  regionId?: string;

  @IsOptional()
  @IsString()
  targetScope?: "REGION" | "BD";

  @IsOptional()
  @IsString()
  targetName?: string;

  @IsObject()
  targetData!: Record<string, number>;
}

class ConfirmSubmissionsDto {
  @IsArray()
  @IsString({ each: true })
  submissionIds!: string[];
}

@ApiTags("performance")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("performance")
export class PerformanceController {
  constructor(private readonly performance: PerformanceService) {}

  @Get("overview")
  overview(@CurrentUser() user: RequestUser) {
    return this.performance.overview(user);
  }

  @Post("submissions")
  async submit(@Body() dto: SubmitPerformanceDto) {
    return this.performance.submit(dto);
  }

  @Post("submissions/confirm")
  async confirm(@Body() dto: ConfirmSubmissionsDto) {
    return this.performance.confirmSubmissions(dto.submissionIds);
  }

  @Get("submission-logs")
  async logs() {
    return this.performance.logs();
  }

  @Post("targets")
  upsertTarget(@Body() dto: UpsertTargetDto) {
    return this.performance.upsertTarget(dto);
  }

  @Get("targets")
  targets() {
    return this.performance.targets();
  }

  @Get("channel-progress")
  channelProgress() {
    return this.performance.channelProgress();
  }
}
