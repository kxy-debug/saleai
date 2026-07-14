import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { AiModule } from "./modules/ai/ai.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ChannelModule } from "./modules/channel/channel.module";
import { DataModule } from "./modules/data/data.module";
import { FeedbackModule } from "./modules/feedback/feedback.module";
import { FileModule } from "./modules/file/file.module";
import { HealthModule } from "./modules/health/health.module";
import { ImportModule } from "./modules/import/import.module";
import { MaterialModule } from "./modules/material/material.module";
import { PerformanceModule } from "./modules/performance/performance.module";
import { PersonnelModule } from "./modules/personnel/personnel.module";
import { PosterModule } from "./modules/poster/poster.module";
import { StoreModule } from "./modules/store/store.module";
import { SyncModule } from "./modules/sync/sync.module";
import { SystemLogModule } from "./modules/system-log/system-log.module";

@Module({
  imports: [
    ConfigModule.forRoot({ envFilePath: [".env.local", ".env"], isGlobal: true }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.get<string>("REDIS_URL", "redis://127.0.0.1:6379")
        }
      })
    }),
    DataModule,
    HealthModule,
    AuthModule,
    ImportModule,
    FileModule,
    MaterialModule,
    AiModule,
    PosterModule,
    ChannelModule,
    StoreModule,
    SyncModule,
    PerformanceModule,
    PersonnelModule,
    FeedbackModule,
    SystemLogModule
  ]
})
export class AppModule {}
