#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-${BASE_URL:-http://127.0.0.1:3100/api}}"

post_json() {
  curl -fsS -X POST "$BASE_URL$1" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "$2"
}

get_auth() {
  curl -fsS "$BASE_URL$1" -H "Authorization: Bearer $TOKEN"
}

assert_contains() {
  local data="$1"
  local needle="$2"
  local label="$3"
  if [[ "$data" != *"$needle"* ]]; then
    echo "FAIL $label" >&2
    echo "$data" >&2
    exit 1
  fi
  echo "OK $label"
}

json_pick() {
  node -e "let s=''; process.stdin.on('data', d => s += d).on('end', () => { const j = JSON.parse(s); console.log($1); })"
}

TOKEN="$(
  curl -fsS -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"admin123"}' |
    sed -n 's/.*"token":"\([^"]*\)".*/\1/p'
)"
RUN_SUFFIX="$(date +%s%N)"
SMOKE_PHONE="139${RUN_SUFFIX: -8}"

if [[ -z "$TOKEN" ]]; then
  echo "FAIL login token" >&2
  exit 1
fi
echo "OK login"

assert_contains "$(get_auth /auth/permissions)" "dashboard" "permissions"
assert_contains "$(get_auth /auth/permissions)" "personnel" "personnel menu permission"
assert_contains "$(get_auth /files/storage)" "mode" "file storage status"
assert_contains "$(get_auth /personnel)" "销售总负责人" "personnel list"
assert_contains "$(get_auth /personnel/permissions)" "渠道账号" "personnel permissions"
assert_contains "$(get_auth /personnel/organization-tree)" "李仪航" "personnel organization tree"
NEW_PERSON="$(post_json /personnel "{\"name\":\"端到端检查人员\",\"phone\":\"$SMOKE_PHONE\",\"roleCode\":\"BD\",\"region\":\"山东济南\",\"status\":\"ACTIVE\",\"remark\":\"端到端检查新增人员\"}")"
assert_contains "$NEW_PERSON" "端到端检查人员" "personnel create"
NEW_PERSON_ID="$(echo "$NEW_PERSON" | json_pick "j.id")"
assert_contains "$(curl -fsS -X PATCH "$BASE_URL/personnel/$NEW_PERSON_ID" -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d "{\"name\":\"端到端检查人员已编辑\",\"phone\":\"$SMOKE_PHONE\",\"roleCode\":\"CHANNEL\",\"channelType\":\"城市服务商\",\"parentId\":\"user-bd-li\",\"regionId\":\"region-shandong\",\"region\":\"山东济南\",\"status\":\"ACTIVE\",\"remark\":\"端到端检查编辑人员\"}")" "端到端检查人员已编辑" "personnel edit"
assert_contains "$(get_auth /personnel/operation-logs)" "UPDATE_USER" "personnel operation logs"

CHANNEL_ID="$(get_auth /channels | json_pick "j.items[0].id")"
STORE_ID="$(get_auth /stores | json_pick "j.items[0].id")"

NEW_CHANNEL="$(post_json /channels '{"name":"端到端检查渠道","type":"城市服务商","city":"济南","ownerBd":"测试BD","monthlyTarget":12,"remark":"端到端检查新增渠道"}')"
assert_contains "$NEW_CHANNEL" "端到端检查渠道" "channel create"
NEW_CHANNEL_ID="$(echo "$NEW_CHANNEL" | json_pick "j.id")"
assert_contains "$(curl -fsS -X PATCH "$BASE_URL/channels/$NEW_CHANNEL_ID" -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"name":"端到端检查渠道已编辑","type":"城市服务商","city":"济南","ownerBd":"测试BD","monthlyTarget":15,"remark":"端到端检查编辑渠道"}')" "端到端检查渠道已编辑" "channel edit"
assert_contains "$(post_json "/channels/$CHANNEL_ID/follow-up" '{"remark":"端到端检查：渠道跟进"}')" "渠道跟进已记录" "channel follow-up"
assert_contains "$(get_auth /channels/operation-logs)" "端到端检查：渠道跟进" "channel logs"
assert_contains "$(get_auth /channels/export)" "渠道名称" "channel export"
assert_contains "$(curl -fsS "$BASE_URL/channels" -H "Authorization: Bearer dev-channel")" "济南核心合伙人" "channel scoped list"
NEW_INTENDED="$(post_json /channels/intended '{"name":"端到端检查意向渠道","city":"济南","ownerBd":"测试BD","level":"A","nextStep":"约负责人演示","followAt":"2026-05-20"}')"
assert_contains "$NEW_INTENDED" "端到端检查意向渠道" "intended channel create"
NEW_INTENDED_ID="$(echo "$NEW_INTENDED" | json_pick "j.id")"
assert_contains "$(post_json "/channels/intended/$NEW_INTENDED_ID/follow-up" '{"remark":"端到端检查：意向跟进","level":"A","followAt":"2026-05-21"}')" "意向渠道跟进已记录" "intended channel follow-up"
assert_contains "$(post_json "/channels/intended/$NEW_INTENDED_ID/convert" '{}')" "已转为签约渠道" "intended channel convert"

NEW_STORE="$(post_json /stores '{"name":"端到端检查门店","city":"济南","status":"待签约","responsibleBd":"测试BD","remark":"端到端检查新增门店"}')"
assert_contains "$NEW_STORE" "端到端检查门店" "store create"
NEW_STORE_ID="$(echo "$NEW_STORE" | json_pick "j.id")"
assert_contains "$(curl -fsS -X PATCH "$BASE_URL/stores/$NEW_STORE_ID" -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"name":"端到端检查门店已编辑","city":"济南","status":"收集建店资料","responsibleBd":"测试BD","remark":"端到端检查编辑门店"}')" "端到端检查门店已编辑" "store edit"
assert_contains "$(post_json "/stores/$STORE_ID/progress" '{"status":"收集商品资料","remark":"端到端检查：门店推进"}')" "门店进度已更新" "store progress"
assert_contains "$(curl -fsS -X POST "$BASE_URL/stores/$STORE_ID/progress" -H "Content-Type: application/json" -H "Authorization: Bearer dev-bd" -d '{"status":"收集商品资料","remark":"端到端检查：移动端跟进"}')" "门店进度已更新" "mobile store follow"
assert_contains "$(curl -fsS "$BASE_URL/stores" -H "Authorization: Bearer dev-channel")" "李仪航" "channel scoped stores"
assert_contains "$(get_auth /stores/operation-logs)" "端到端检查：门店推进" "store logs"
assert_contains "$(get_auth /stores/operation-logs)" "端到端检查：移动端跟进" "mobile store follow logs"
assert_contains "$(get_auth /stores/export)" "门店名称" "store export"
STORE_LEAD="$(curl -fsS -X POST "$BASE_URL/stores/leads" -H "Content-Type: application/json" -H "Authorization: Bearer dev-channel" -d '{"name":"端到端检查线索门店","city":"济南","contact":"王老板","remark":"渠道推荐"}')"
assert_contains "$STORE_LEAD" "门店线索已提交" "store lead create"
STORE_LEAD_ID="$(echo "$STORE_LEAD" | json_pick "j.store.id")"
assert_contains "$(get_auth "/stores/$STORE_LEAD_ID/checklist")" "上线开业" "store opening checklist"
SYNC_SOURCE="$(post_json /sync/data-sources '{"name":"端到端检查同步源","sourceSystem":"channel_progress","sourceType":"API","endpoint":"https://example.test/channel-progress","mappingConfig":{"mode":"same_as_excel","targetTypes":["channels","stores","intendedChannels"]},"enabled":true}')"
assert_contains "$SYNC_SOURCE" "端到端检查同步源" "sync data source create"
SYNC_SOURCE_ID="$(echo "$SYNC_SOURCE" | json_pick "j.id")"
assert_contains "$(post_json "/sync/data-sources/$SYNC_SOURCE_ID/trigger" '{}')" "channel_signing_progress" "sync trigger"
assert_contains "$(get_auth /sync/jobs)" "channel_signing_progress" "sync jobs"
assert_contains "$(get_auth /sync/conflicts)" "conflictStatus" "sync conflict list"

GENERATION="$(
  post_json /ai/generate '{"scenario":"门店上线","prompt":"生成一段门店上线喜报","contentType":"poster"}'
)"
assert_contains "$GENERATION" "output" "ai generate"
GENERATION_ID="$(echo "$GENERATION" | json_pick "j.generation?.id || j.id")"
assert_contains "$(post_json /ai/generations/save-material "{\"generationId\":\"$GENERATION_ID\"}")" "material" "ai save material"
assert_contains "$(get_auth /ai/prompt-templates)" "视频脚本" "ai prompt templates"
assert_contains "$(get_auth /posters/templates)" "samplePic/宣传.png" "poster sample templates"
assert_contains "$(get_auth /materials/featured)" "豪急送即时零售运营方案" "training material seeds"
assert_contains "$(get_auth /materials/featured)" "豪急送宣传视频" "video material seeds"
assert_contains "$(get_auth /materials/training-resources)" "TRAINING_RESOURCE" "training resource library"
assert_contains "$(get_auth /ai/scheduled-tasks)" "每周一朋友圈文案" "ai scheduled tasks"
assert_contains "$(post_json /ai/scheduled-tasks/run-due '{"force":true}')" "generatedCount" "ai scheduled due run"
SCHEDULED="$(post_json /ai/scheduled-tasks/schedule-weekly-moments/run '{}')"
assert_contains "$SCHEDULED" "待审核" "ai scheduled run"
SCHEDULED_ID="$(echo "$SCHEDULED" | json_pick "j.generation?.id || j.id")"
assert_contains "$(post_json /ai/generations/approve-material "{\"generationId\":\"$SCHEDULED_ID\"}")" "发布到增长素材中心" "ai approve material"

POSTER="$(
  post_json /posters/generate "{\"templateId\":\"poster-store-100\",\"title\":\"端到端检查海报\",\"content\":\"门店上线，增长加速\",\"sourceGenerationId\":\"$GENERATION_ID\"}"
)"
assert_contains "$POSTER" "poster" "poster generate"
POSTER_ID="$(echo "$POSTER" | json_pick "j.poster?.id || j.id")"
assert_contains "$(post_json "/posters/generated/$POSTER_ID/publish-material" '{}')" "material" "poster publish material"

MATERIAL="$(
  post_json /materials '{"title":"端到端检查素材","type":"SCRIPT"}'
)"
assert_contains "$MATERIAL" "端到端检查素材" "material create"
MATERIAL_ID="$(echo "$MATERIAL" | json_pick "j.id")"
assert_contains "$(curl -fsS -X PATCH "$BASE_URL/materials/$MATERIAL_ID" -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"title":"端到端检查素材已编辑","type":"SCRIPT","note":"端到端检查编辑说明","content":"可直接转发的话术内容"}')" "素材信息已保存" "material edit"
assert_contains "$(post_json "/materials/$MATERIAL_ID/transition" '{"action":"PUBLISH","remark":"端到端检查发布"}')" "PUBLISHED" "material publish"
assert_contains "$(curl -fsS "$BASE_URL/materials/mobile-visible" -H "Authorization: Bearer dev-channel")" "0风险开店宣传" "mobile material visibility"
REJECT_MATERIAL="$(post_json /materials '{"title":"端到端检查驳回素材","type":"SCRIPT"}')"
REJECT_MATERIAL_ID="$(echo "$REJECT_MATERIAL" | json_pick "j.id")"
assert_contains "$(post_json "/materials/$REJECT_MATERIAL_ID/transition" '{"action":"SUBMIT_REVIEW","remark":"端到端检查送审"}')" "已提交审核" "material submit review"
assert_contains "$(post_json "/materials/$REJECT_MATERIAL_ID/transition" '{"action":"REJECT","remark":"端到端检查驳回"}')" "已驳回" "material reject"

assert_contains "$(post_json /performance/targets '{"periodType":"MONTH","periodKey":"2026-05","targetUserId":"bd-demo","targetData":{"openedStores":10,"signedStores":20}}')" "2026-05" "performance target"
PERFORMANCE_SUBMISSION="$(post_json /performance/submissions '{"periodType":"WEEK","periodKey":"2026-W21","targetUserId":"bd-demo","data":{"openedStores":2,"signedStores":5},"remark":"端到端检查填报"}')"
assert_contains "$PERFORMANCE_SUBMISSION" "accepted" "performance submit"
PERFORMANCE_SUBMISSION_ID="$(echo "$PERFORMANCE_SUBMISSION" | json_pick "j.submissionId")"
assert_contains "$(post_json /performance/submissions/confirm "{\"submissionIds\":[\"$PERFORMANCE_SUBMISSION_ID\"]}")" "confirmedCount" "performance confirm"
assert_contains "$(get_auth /performance/submission-logs)" "端到端检查填报" "performance logs"
assert_contains "$(get_auth /performance/channel-progress)" "monthlyGap" "performance channel progress"

FEEDBACK_CREATED="$(post_json /feedback '{"title":"端到端检查反馈","store":"鑫旺生活超市","description":"资料补齐提醒"}')"
assert_contains "$FEEDBACK_CREATED" "端到端检查反馈" "feedback create"
FEEDBACK_ID="$(echo "$FEEDBACK_CREATED" | json_pick "j.id")"
assert_contains "$(get_auth /feedback)" "端到端检查反馈" "feedback list"
assert_contains "$(curl -fsS -X PATCH "$BASE_URL/feedback/$FEEDBACK_ID" -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"status":"RESOLVED","assignedBdId":"李仪航","remark":"端到端检查：反馈已解决"}')" "反馈状态已更新" "feedback resolve"
assert_contains "$(post_json "/feedback/$FEEDBACK_ID/rate" '{"score":5,"comment":"端到端检查评分"}')" "反馈评分已记录" "feedback rating"
assert_contains "$(post_json "/feedback/$FEEDBACK_ID/convert-faq" '{"question":"端到端检查FAQ","answer":"提交反馈后由BD闭环"}')" "已沉淀为 FAQ" "feedback faq"
CASE_CREATED="$(post_json /feedback/cases '{"title":"端到端检查案例","store":"鑫旺生活超市","bd":"李仪航","summary":"反馈到案例闭环"}')"
assert_contains "$CASE_CREATED" "端到端检查案例" "case create"
CASE_ID="$(echo "$CASE_CREATED" | json_pick "j.id")"
assert_contains "$(post_json "/feedback/cases/$CASE_ID/to-material" '{}')" "已生成素材输入" "case to material"
assert_contains "$(post_json "/feedback/cases/$CASE_ID/to-poster" '{}')" "已生成海报输入" "case to poster"
assert_contains "$(get_auth "/feedback/$FEEDBACK_ID/logs")" "端到端检查：反馈已解决" "feedback logs"
assert_contains "$(get_auth /feedback/recent)" "端到端检查反馈" "feedback recent"
assert_contains "$(get_auth /feedback/recent)" "鑫旺生活超市" "feedback related store"

assert_contains "$(get_auth /materials/channel-documents)" "商家合同模板" "channel documents boundary"

echo "Full smoke API passed: $BASE_URL"
