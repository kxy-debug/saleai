import { Global, Module } from "@nestjs/common";
import { InMemoryDataStore } from "./in-memory-data.store";
import { PrismaModule } from "../prisma/prisma.module";
import { PrismaDataStore } from "./prisma-data.store";

export const DATA_STORE = Symbol("DATA_STORE");
const usePrismaStore = process.env.DATA_STORE === "prisma";

@Global()
@Module({
  imports: usePrismaStore ? [PrismaModule] : [],
  providers: [
    ...(usePrismaStore ? [PrismaDataStore] : []),
    InMemoryDataStore,
    {
      provide: DATA_STORE,
      useClass: usePrismaStore ? PrismaDataStore : InMemoryDataStore
    }
  ],
  exports: [DATA_STORE]
})
export class DataModule {}
