import { Module } from "@nestjs/common";
import { MaterialModule } from "../material/material.module";
import { PosterController } from "./poster.controller";
import { PosterService } from "./poster.service";

@Module({ imports: [MaterialModule], controllers: [PosterController], providers: [PosterService] })
export class PosterModule {}
