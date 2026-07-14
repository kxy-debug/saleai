import { Body, Controller, Get, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ImportService } from "./import.service";

class CommitImportDto {
  batchId?: string;
  strategy?: "skip_conflict" | "overwrite_external" | "manual_review";
}

@ApiTags("imports")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("imports")
export class ImportController {
  constructor(private readonly imports: ImportService) {}

  @Post("channel-signing-progress/preview")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file"))
  previewChannelSigningProgress(@UploadedFile() file: Express.Multer.File) {
    return this.imports.previewChannelSigningProgress(file.buffer);
  }

  @Post("channel-signing-progress/commit")
  commitChannelSigningProgress(@Body() dto: CommitImportDto) {
    return this.imports.commitChannelSigningProgress(dto);
  }

  @Get("logs")
  logs() {
    return this.imports.logs();
  }
}
