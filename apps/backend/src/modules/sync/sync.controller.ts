import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsBoolean, IsObject, IsOptional, IsString } from "class-validator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SyncService } from "./sync.service";

class CreateDataSourceDto {
  @IsString()
  name!: string;

  @IsString()
  sourceSystem!: string;

  @IsString()
  sourceType!: string;

  @IsOptional()
  @IsString()
  endpoint?: string;

  @IsOptional()
  @IsObject()
  mappingConfig?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

@ApiTags("sync")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("sync")
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Get("data-sources")
  listDataSources() {
    return this.sync.listDataSources();
  }

  @Post("data-sources")
  createDataSource(@Body() dto: CreateDataSourceDto) {
    return this.sync.createDataSource(dto);
  }

  @Post("data-sources/:id/trigger")
  trigger(@Param("id") id: string) {
    return this.sync.trigger(id);
  }

  @Get("jobs")
  jobs() {
    return this.sync.listJobs();
  }

  @Get("conflicts")
  conflicts() {
    return this.sync.conflicts();
  }
}
