import { Module } from "@nestjs/common";
import { MaterialController, MaterialSeedAssetController } from "./material.controller";
import { MaterialService } from "./material.service";

@Module({ controllers: [MaterialController, MaterialSeedAssetController], providers: [MaterialService], exports: [MaterialService] })
export class MaterialModule {}
