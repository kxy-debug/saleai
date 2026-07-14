import { Body, Controller, Get, Param, Patch, Post, Req, Res, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import type { Request, Response } from "express";
import { CurrentUser, type RequestUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { MaterialService } from "./material.service";

class CreateMaterialDto {
  @IsString()
  title!: string;

  @IsString()
  type!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  fileAssetId?: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  previewUrl?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  owner?: string;
}

class TransitionMaterialDto {
  @IsString()
  action!: string;

  @IsOptional()
  @IsString()
  remark?: string;
}

@ApiTags("materials")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("materials")
export class MaterialController {
  constructor(private readonly materials: MaterialService) {}

  @Get("featured")
  async featured() {
    return this.materials.listFeatured();
  }

  @Get("mobile-visible")
  async mobileVisible(@CurrentUser() user: RequestUser) {
    return this.materials.listMobileVisible(user);
  }

  @Get("training-resources")
  async trainingResources(@CurrentUser() user: RequestUser) {
    return this.materials.listTrainingResources(user);
  }

  @Post()
  create(@Body() dto: CreateMaterialDto) {
    return this.materials.create(dto);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: CreateMaterialDto) {
    return this.materials.update(id, dto);
  }

  @Post(":id/transition")
  transition(@Param("id") id: string, @Body() dto: TransitionMaterialDto) {
    return this.materials.transition(id, dto);
  }

  @Get("logs")
  logs() {
    return this.materials.logs();
  }

  @Get("channel-documents")
  channelDocuments() {
    return this.materials.listChannelVisibleDocuments();
  }

  @Get("upload-policy")
  uploadPolicy() {
    return this.materials.uploadPolicy();
  }
}

@ApiTags("materials")
@Controller("materials/seed-assets")
export class MaterialSeedAssetController {
  constructor(private readonly materials: MaterialService) {}

  @Get(":kind/:filename")
  seedAsset(
    @Param("kind") kind: string,
    @Param("filename") filename: string,
    @Req() request: Request,
    @Res() response: Response
  ) {
    return this.materials.streamSeedAsset(kind, filename, request, response);
  }
}
