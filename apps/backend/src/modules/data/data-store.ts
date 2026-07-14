export interface DataStore {
  listChannels(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  updateChannelFollowUp(id: string, patch: Record<string, unknown>): Record<string, unknown> | Promise<Record<string, unknown>>;
  listStores(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  updateStoreProgress(id: string, patch: Record<string, unknown>): Record<string, unknown> | Promise<Record<string, unknown>>;
  appendBusinessLog(log: Record<string, unknown>): void | Promise<void>;
  listBusinessLogs(type?: string): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  listIntendedChannels(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  listMaterials(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  createMaterial(item: Record<string, unknown>): Record<string, unknown> | Promise<Record<string, unknown>>;
  updateMaterial(id: string, patch: Record<string, unknown>): Record<string, unknown> | Promise<Record<string, unknown>>;
  transitionMaterial(id: string, patch: Record<string, unknown>): Record<string, unknown> | Promise<Record<string, unknown>>;
  appendMaterialLog(log: Record<string, unknown>): void | Promise<void>;
  listMaterialLogs(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  listPerformanceLogs(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  prependPerformanceLog(log: Record<string, unknown>): void | Promise<void>;
  upsertSalesTarget(target: Record<string, unknown>): Promise<Record<string, unknown>>;
  listSalesTargets(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
  upsertChannels(items: Array<Record<string, unknown>>): Promise<{ created: number; updated: number }>;
  upsertStores(items: Array<Record<string, unknown>>): Promise<{ created: number; updated: number }>;
  upsertIntendedChannels(items: Array<Record<string, unknown>>): Promise<{ created: number; updated: number }>;
  appendImportLog(log: Record<string, unknown>): Promise<void>;
  listImportLogs(): Array<Record<string, unknown>> | Promise<Array<Record<string, unknown>>>;
}
