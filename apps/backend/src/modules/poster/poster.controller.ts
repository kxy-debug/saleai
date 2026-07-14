import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsObject, IsOptional, IsString } from "class-validator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PosterService } from "./poster.service";

class GeneratePosterDto {
  @IsString()
  templateId!: string;

  @IsString()
  title!: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  sourceGenerationId?: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;
}

@ApiTags("posters")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("posters")
export class PosterController {
  constructor(private readonly posters: PosterService) {}

  @Get("templates")
  templates() {
    return this.posters.templates();
  }

  @Get("generated")
  generated() {
    return this.posters.generated();
  }

  @Post("generate")
  generate(@Body() dto: GeneratePosterDto) {
    return this.posters.generate(dto);
  }

  @Post("generated/:id/publish-material")
  publishMaterial(@Param("id") id: string) {
    return this.posters.publishAsMaterial(id);
  }
}
