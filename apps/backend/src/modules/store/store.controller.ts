import { Body, Controller, Get, Header, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { CurrentUser, type RequestUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { StoreService } from "./store.service";

class UpdateStoreProgressDto {
  @IsString()
  status!: string;

  @IsOptional()
  @IsString()
  remark?: string;
}

class CreateStoreDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  responsibleBd?: string;

  @IsOptional()
  @IsString()
  remark?: string;
}

class CreateStoreLeadDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  contact?: string;

  @IsOptional()
  @IsString()
  remark?: string;
}

@ApiTags("stores")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("stores")
export class StoreController {
  constructor(private readonly stores: StoreService) {}

  @Get()
  async list(@CurrentUser() user: RequestUser) {
    return this.stores.list(user);
  }

  @Post()
  async create(@Body() dto: CreateStoreDto) {
    return this.stores.create(dto);
  }

  @Post("leads")
  async createLead(@Body() dto: CreateStoreLeadDto, @CurrentUser() user: RequestUser) {
    return this.stores.createLead(dto, user);
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() dto: CreateStoreDto) {
    return this.stores.update(id, dto);
  }

  @Get("export")
  @Header("Content-Type", "text/csv; charset=utf-8")
  @Header("Content-Disposition", "attachment; filename=stores.csv")
  async exportCsv(@CurrentUser() user: RequestUser) {
    return this.stores.exportCsv(user);
  }

  @Get("operation-logs")
  async listLogs(@CurrentUser() user: RequestUser) {
    return this.stores.listLogs(user);
  }

  @Get(":id/checklist")
  async checklist(@Param("id") id: string, @CurrentUser() user: RequestUser) {
    return this.stores.checklist(id, user);
  }

  @Post(":id/progress")
  updateProgress(@Param("id") id: string, @Body() dto: UpdateStoreProgressDto, @CurrentUser() user: RequestUser) {
    return this.stores.updateProgress(id, dto, user);
  }
}
