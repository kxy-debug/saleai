import type {
  ChannelType,
  ConflictStatus,
  ImportSourceType,
  ReviewStatus,
  StoreStatus
} from "./enums";

export interface PageQuery {
  page?: number;
  pageSize?: number;
  keyword?: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SyncMetadata {
  sourceType: ImportSourceType;
  sourceSystem?: string;
  externalId?: string;
  rawSnapshot?: unknown;
  lastSyncAt?: string;
  syncStatus?: string;
  conflictStatus?: ConflictStatus;
}

export interface ChannelProgressSnapshot extends SyncMetadata {
  id: string;
  salesOwner?: string;
  region?: string;
  province?: string;
  city?: string;
  channelName: string;
  channelType: ChannelType;
  contactName?: string;
  sampleStore?: string;
  started?: boolean;
  signingAmount?: number;
  totalTarget?: number;
  monthlyTarget?: number;
  totalCompleted?: number;
  monthlyCompleted?: number;
  needsAuthorizationBoard?: boolean;
  referrer?: string;
}

export interface StoreProgressSnapshot extends SyncMetadata {
  id: string;
  registeredAt?: string;
  province?: string;
  city?: string;
  channelName?: string;
  storeName: string;
  storeStatus: StoreStatus;
  setupDocsCompletedAt?: string;
  allDocsCompletedAt?: string;
  responsibleBd?: string;
  referrer?: string;
  paymentStatus?: string;
  remark?: string;
}

export interface AiGenerationRecord {
  id: string;
  scenario: string;
  prompt: string;
  output: string;
  reviewStatus: ReviewStatus;
  createdAt: string;
}

export interface ChannelSigningImportPreview {
  batchId: string;
  summary: {
    channels: number;
    stores: number;
    intendedChannels: number;
  };
  channels: ChannelProgressSnapshot[];
  stores: StoreProgressSnapshot[];
  intendedChannels: Array<Record<string, unknown>>;
}

export interface ImportCommitResult {
  batchId?: string;
  strategy: string;
  accepted: boolean;
  created: {
    channels: number;
    stores: number;
    intendedChannels: number;
  };
  updated: {
    channels: number;
    stores: number;
    intendedChannels: number;
  };
  conflicts: Array<Record<string, unknown>>;
  message: string;
}

export interface AiRuntimeConfig {
  provider: string;
  model: string;
  autoReview: boolean;
  templateFallback: boolean;
}

export interface RiskCheckResult {
  passed: boolean;
  hits: string[];
  level: "LOW" | "MEDIUM" | "HIGH";
  rules: string[];
}
