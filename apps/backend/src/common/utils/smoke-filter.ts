const SMOKE_PATTERN = /端到端检查|验收|阶段验收|真实模型验收|配置测试|测试BD|烟测|bd-demo|百佳便利店|鑫旺生活超市|本周手动填报/i;

export function isSmokeRecord(item: Record<string, unknown>, keys?: string[]) {
  const scopedKeys = keys ?? [
    "id",
    "username",
    "title",
    "name",
    "displayName",
    "description",
    "store",
    "relatedStoreName",
    "channelName",
    "storeName",
    "targetName",
    "message",
    "remark",
    "operatorName",
    "batchId",
    "sourceSystem",
    "externalId"
  ];
  return scopedKeys.some((key) => SMOKE_PATTERN.test(String(item[key] ?? "")));
}

export function cleanRecords<T extends Record<string, unknown>>(items: T[], keys?: string[]) {
  return items.filter((item) => !isSmokeRecord(item, keys));
}

export function sanitizeSmokeFields<T extends Record<string, unknown>>(item: T): T {
  const next = { ...item };
  for (const key of ["remark", "lastAction", "nextStep", "followUpStatus", "rawSnapshot", "previousData", "newData"]) {
    if (key in next && SMOKE_PATTERN.test(JSON.stringify(next[key] ?? ""))) {
      delete next[key];
    }
  }
  return next as T;
}
