export enum UserRoleCode {
  SuperAdmin = "SUPER_ADMIN",
  SalesLeader = "SALES_LEADER",
  RegionManager = "REGION_MANAGER",
  Bd = "BD",
  Channel = "CHANNEL"
}

export enum DataScope {
  All = "ALL",
  Region = "REGION",
  Self = "SELF",
  Channel = "CHANNEL"
}

export enum ChannelType {
  CorePartner = "核心合伙人",
  CityPartner = "城市合伙人",
  CityServiceProvider = "城市服务商"
}

export enum StoreStatus {
  PendingSign = "待签约",
  SetupDocCollecting = "收集建店资料",
  ProductDocCollecting = "收集商品资料",
  AllDocsCollected = "资料全部收集",
  Opened = "已开业",
  Suspended = "搁置",
  DuplicateQualification = "资质重复"
}

export enum PublishStatus {
  Draft = "DRAFT",
  Published = "PUBLISHED",
  Unpublished = "UNPUBLISHED",
  Archived = "ARCHIVED"
}

export enum ReviewStatus {
  Pending = "PENDING",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  AutoApproved = "AUTO_APPROVED"
}

export enum MaterialType {
  Poster = "POSTER",
  Script = "SCRIPT",
  Case = "CASE",
  Training = "TRAINING",
  Document = "DOCUMENT",
  Video = "VIDEO"
}

export enum DocumentCategory {
  MerchantContractTemplate = "MERCHANT_CONTRACT_TEMPLATE",
  Policy = "POLICY",
  Training = "TRAINING",
  Other = "OTHER"
}

export enum FeedbackStatus {
  Pending = "PENDING",
  Processing = "PROCESSING",
  Resolved = "RESOLVED",
  Closed = "CLOSED"
}

export enum ImportSourceType {
  Excel = "EXCEL",
  Api = "API",
  Manual = "MANUAL"
}

export enum ConflictStatus {
  None = "NONE",
  Pending = "PENDING",
  Resolved = "RESOLVED"
}
