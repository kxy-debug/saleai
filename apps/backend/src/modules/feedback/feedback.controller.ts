import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { CurrentUser, type RequestUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { FeedbackService } from "./feedback.service";

class CreateFeedbackDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  store?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

class UpdateFeedbackDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  assignedBdId?: string;

  @IsOptional()
  @IsString()
  remark?: string;
}

class RateFeedbackDto {
  score?: number;

  @IsOptional()
  @IsString()
  comment?: string;
}

class ConvertFaqDto {
  @IsOptional()
  @IsString()
  question?: string;

  @IsOptional()
  @IsString()
  answer?: string;
}

class CreateCaseDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  store?: string;

  @IsOptional()
  @IsString()
  bd?: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  sourceFeedbackId?: string;
}

@ApiTags("feedback")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("feedback")
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Get("recent")
  recent(@CurrentUser() user: RequestUser) {
    return this.feedback.recent(user);
  }

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.feedback.list(user);
  }

  @Get(":id/logs")
  logs(@Param("id") id: string) {
    return this.feedback.logs(id);
  }

  @Get("ratings/list")
  ratings() {
    return this.feedback.ratingsList();
  }

  @Get("faqs/list")
  faqs() {
    return this.feedback.listFaqs();
  }

  @Get("cases/list")
  cases() {
    return this.feedback.listCases();
  }

  @Post()
  create(@Body() dto: CreateFeedbackDto, @CurrentUser() user: RequestUser) {
    return this.feedback.create(dto, user);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateFeedbackDto, @CurrentUser() user: RequestUser) {
    return this.feedback.update(id, dto, user);
  }

  @Post(":id/rate")
  rate(@Param("id") id: string, @Body() dto: RateFeedbackDto, @CurrentUser() user: RequestUser) {
    return this.feedback.rate(id, dto, user);
  }

  @Post(":id/convert-faq")
  convertFaq(@Param("id") id: string, @Body() dto: ConvertFaqDto) {
    return this.feedback.convertToFaq(id, dto);
  }

  @Post("cases")
  createCase(@Body() dto: CreateCaseDto) {
    return this.feedback.createCase(dto);
  }

  @Post("cases/:id/to-material")
  caseToMaterial(@Param("id") id: string) {
    return this.feedback.caseToMaterial(id);
  }

  @Post("cases/:id/to-poster")
  caseToPoster(@Param("id") id: string) {
    return this.feedback.caseToPoster(id);
  }
}
