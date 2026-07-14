import { Body, Controller, Get, Header, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsNumber, IsOptional, IsString } from "class-validator";
import { CurrentUser, type RequestUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ChannelService } from "./channel.service";

class FollowUpChannelDto {
  @IsOptional()
  @IsString()
  remark?: string;
}

class CreateChannelDto {
  @IsString()
  name!: string;

  @IsString()
  type!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  ownerBd?: string;

  @IsOptional()
  @IsNumber()
  monthlyTarget?: number;

  @IsOptional()
  @IsString()
  remark?: string;
}

class CreateIntendedChannelDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  ownerBd?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  nextStep?: string;

  @IsOptional()
  @IsString()
  followAt?: string;
}

class FollowUpIntendedChannelDto {
  @IsOptional()
  @IsString()
  remark?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  followAt?: string;
}

@ApiTags("channels")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("channels")
export class ChannelController {
  constructor(private readonly channels: ChannelService) {}

  @Get()
  async list(@CurrentUser() user: RequestUser) {
    return this.channels.list(user);
  }

  @Post()
  async create(@Body() dto: CreateChannelDto) {
    return this.channels.create(dto);
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() dto: CreateChannelDto) {
    return this.channels.update(id, dto);
  }

  @Get("export")
  @Header("Content-Type", "text/csv; charset=utf-8")
  @Header("Content-Disposition", "attachment; filename=channels.csv")
  async exportCsv(@CurrentUser() user: RequestUser) {
    return this.channels.exportCsv(user);
  }

  @Get("operation-logs")
  async listLogs(@CurrentUser() user: RequestUser) {
    return this.channels.listLogs(user);
  }

  @Post(":id/follow-up")
  followUp(@Param("id") id: string, @Body() dto: FollowUpChannelDto) {
    return this.channels.followUp(id, dto);
  }

  @Get("progress-summary")
  progressSummary(@CurrentUser() user: RequestUser) {
    return this.channels.progressSummary(user);
  }

  @Get("intended")
  async listIntended(@CurrentUser() user: RequestUser) {
    return this.channels.listIntended(user);
  }

  @Post("intended")
  async createIntended(@Body() dto: CreateIntendedChannelDto) {
    return this.channels.createIntended(dto);
  }

  @Post("intended/:id/follow-up")
  async followUpIntended(@Param("id") id: string, @Body() dto: FollowUpIntendedChannelDto) {
    return this.channels.followUpIntended(id, dto);
  }

  @Post("intended/:id/convert")
  async convertIntended(@Param("id") id: string) {
    return this.channels.convertIntended(id);
  }
}
