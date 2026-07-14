import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { CurrentUser, type RequestUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PersonnelService } from "./personnel.service";

class UpsertPersonDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsString()
  roleCode!: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  regionId?: string;

  @IsOptional()
  @IsString()
  parentId?: string;

  @IsOptional()
  @IsString()
  channelType?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  remark?: string;
}

@ApiTags("personnel")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("personnel")
export class PersonnelController {
  constructor(private readonly personnel: PersonnelService) {}

  @Get()
  list() {
    return this.personnel.list();
  }

  @Get("roles")
  roles() {
    return this.personnel.listRoles();
  }

  @Get("permissions")
  permissions() {
    return this.personnel.permissionMatrix();
  }

  @Get("operation-logs")
  logs() {
    return this.personnel.logs();
  }

  @Get("organization-tree")
  organizationTree() {
    return this.personnel.organizationTree();
  }

  @Post()
  create(@Body() dto: UpsertPersonDto, @CurrentUser() user: RequestUser) {
    return this.personnel.create(dto, user?.id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpsertPersonDto, @CurrentUser() user: RequestUser) {
    return this.personnel.update(id, dto, user?.id);
  }
}
