import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsBoolean, IsNumber, IsObject, IsOptional, IsString } from "class-validator";
import type { GenerateInput } from "./ai.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AiService } from "./ai.service";

class GenerateBriefDto {
  @IsString()
  scenario!: string;

  @IsString()
  prompt!: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsString()
  contentType?: string;

  @IsOptional()
  @IsString()
  templateId?: string;

  @IsOptional()
  @IsString()
  posterTemplateId?: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;
}

class UpdateAiConfigDto {
  @IsOptional()
  @IsBoolean()
  autoReview?: boolean;

  @IsOptional()
  @IsBoolean()
  firstReviewRequired?: boolean;

  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  baseUrl?: string;

  @IsOptional()
  @IsNumber()
  temperature?: number;

  @IsOptional()
  @IsNumber()
  maxTokens?: number;

  @IsOptional()
  @IsBoolean()
  scheduledAutoGenerate?: boolean;
}

class SaveGenerationDto {
  @IsString()
  generationId!: string;
}

class RunDueScheduledTasksDto {
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}

@ApiTags("ai")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get("config")
  config() {
    return this.ai.getConfig();
  }

  @Get("prompt-templates")
  promptTemplates() {
    return this.ai.listPromptTemplates();
  }

  @Get("generations")
  generations() {
    return this.ai.listGenerations();
  }

  @Get("scheduled-tasks")
  scheduledTasks() {
    return this.ai.listScheduledTasks();
  }

  @Post("test-connection")
  testConnection() {
    return this.ai.testConnection();
  }

  @Post("generate")
  generate(@Body() dto: GenerateBriefDto) {
    return this.ai.generateBrief(dto as GenerateInput);
  }

  @Post("generations/save-material")
  saveMaterial(@Body() dto: SaveGenerationDto) {
    return this.ai.saveGenerationAsMaterial(dto.generationId);
  }

  @Post("generations/approve-material")
  approveMaterial(@Body() dto: SaveGenerationDto) {
    return this.ai.approveGenerationAsMaterial(dto.generationId);
  }

  @Post("scheduled-tasks/run-due")
  runDueScheduledTasks(@Body() dto: RunDueScheduledTasksDto) {
    return this.ai.runDueScheduledTasks(dto);
  }

  @Post("scheduled-tasks/:id/run")
  runScheduledTask(@Param("id") id: string) {
    return this.ai.runScheduledTask(id);
  }

  @Patch("config")
  updateConfig(@Body() dto: UpdateAiConfigDto) {
    return this.ai.updateConfig(dto);
  }

  @Post("risk-check")
  riskCheck(@Body() dto: GenerateBriefDto) {
    return this.ai.riskCheck(dto.prompt);
  }
}
