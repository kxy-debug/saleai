## 1. Foundation

- [x] 1.1 Scaffold monorepo with NestJS backend, Vue 3 admin-web, UniApp mobile app, shared types package, and Docker Compose development environment.
- [x] 1.2 Configure MySQL 8, Redis, Prisma ORM, Swagger/OpenAPI, linting, formatting, and environment management.
- [x] 1.3 Create module structure for auth, user, region, material, document, training, ai, poster, channel, store, performance, feedback, case, file, import, sync, and log.
- [x] 1.4 Define shared enums for roles, data scopes, publish statuses, channel types, store statuses, material types, document categories, feedback statuses, and review statuses.
- [x] 1.5 Implement common pagination, search, filtering, file metadata, operation log, and permission guard patterns.
- [x] 1.6 Define external data source metadata fields including source system, external ID, raw snapshot, last sync time, sync status, and conflict status.
- [x] 1.7 Define unified Excel import and external API sync task pattern for channel, store, BD, and target progress integrations.

## 2. Identity And Access

- [x] 2.1 Implement login, user, role, permission, region, supervisor, and user status data models.
- [x] 2.2 Implement role-based menu and action permission APIs.
- [x] 2.3 Implement data scope filtering for headquarters, region, BD, and channel users.
- [x] 2.4 Add operation logs for permission and user management changes.
- [x] 2.5 Build branded login page with logo, system name, red growth visual, case poster carousel, daily motivational quote, and responsive login card.
- [x] 2.6 Implement configurable login poster image and daily quote fallback list.
- [x] 2.7 Build Web admin pages for users, roles, regions, and permission settings.

## 3. Materials, Documents, And Training Resources

- [x] 3.1 Implement material data model, categories, tags, visibility, publish status, file relation, and usage logs.
- [x] 3.2 Implement material upload, edit, publish, unpublish, preview, copy, download, favorite, and usage tracking APIs.
- [x] 3.3 Build Web admin material management pages and H5/mini-app material browsing pages.
- [x] 3.4 Implement document library with category, file type, visibility, version, publish status, preview, and download.
- [x] 3.5 Enforce P0 document boundary so channel-facing pages expose only the merchant contract template among contract materials.
- [x] 3.6 Implement training resource library for PDF, PPT, Word, Excel, image, and video resources.
- [x] 3.7 Build training resource pages for backend management and mobile search, preview, download, and favorite.
- [x] 3.8 Import or configure initial categories based on existing doc, samplePic, and video assets.

## 4. AI And Poster Generation

- [x] 4.1 Implement prompt template, AI generation task, structured input, structured output, review status, and generated material relation models.
- [x] 4.2 Implement real large model provider integration with model configuration, API key configuration, timeout, retry, and error logging.
- [x] 4.3 Implement AI generation API with scenario, target audience, prompt template, variables, output storage, template fallback, and failure handling.
- [x] 4.4 Implement one-step AI review, reject, publish, and auto-review switch.
- [x] 4.5 Implement forbidden/risky expression checks before approval or automatic publishing.
- [x] 4.6 Implement poster template model with type, preview image, size, variable schema, visibility, and status.
- [x] 4.7 Implement poster generation using fixed templates and variable filling for BD/channel/store/case data.
- [x] 4.8 Implement first poster templates with high fidelity to current samples where practical and safety rules for long text, QR code, and mobile download.
- [x] 4.9 Support initial poster types: 招商宣传, 渠道签约案例, 门店100单案例, S/A级门店数据模板, and 0风险开店宣传.
- [x] 4.10 Build Web admin pages for AI templates, AI generation records, reviews, poster templates, and generated posters.
- [x] 4.11 Build H5/mini-app flows for selecting templates, filling variables, generating, previewing, and downloading posters.

## 5. Channel And Store Management

- [x] 5.1 Implement channel model with type limited to 核心合伙人, 城市合伙人, and 城市服务商.
- [x] 5.2 Implement channel CRUD, assignment to BD, region filtering, status tracking, and channel detail statistics.
- [x] 5.3 Implement channel signing progress fields for sample store, start status, signing amount, targets, completions, gaps, authorization牌 requirement, referrer, source, and sync metadata.
- [x] 5.4 Implement intended channel model with intent level and follow-up status.
- [x] 5.5 Implement store model with channel, BD, city, address, expanded status values, setup progress dates, photos, screenshots, remarks, source, and sync metadata.
- [x] 5.6 Implement store CRUD, status update, attachment upload, and store status operation logs.
- [x] 5.7 Implement lightweight opening checklist for contract, setup documents, storefront photo, platform setup, product setup, training, and opening.
- [x] 5.8 Implement configurable channel-side store lead creation.
- [x] 5.9 Implement Excel import for channel signing progress, store setup progress, and intended channel sheets.
- [x] 5.10 Implement external API sync adapter using the same mapping and conflict rules as Excel import.
- [x] 5.11 Implement external data conflict detection for channel and store sync fields.
- [x] 5.12 Build Web admin channel, intended channel, channel progress, import result, sync log, and store pages with filters, detail views, and export where needed.
- [x] 5.13 Build H5/mini-app pages for my channels, my stores, store detail, status update, and opening checklist.

## 6. Performance Reporting

- [x] 6.1 Implement monthly and weekly target models for BD users and regions.
- [x] 6.2 Implement sales owner target setting APIs and Web admin target setting pages.
- [x] 6.3 Implement channel target progress APIs for total target, monthly target, total completion, monthly completion, total gap, and monthly gap.
- [x] 6.4 Implement manual BD performance submission and update APIs for configured periods.
- [x] 6.5 Implement performance operation logs including operator, time, operation type, period, target user, previous data, new data, remark, and optional IP/device.
- [x] 6.6 Implement performance summaries, completion rate, ranking, and difference calculations from manual submissions, channel progress, and targets.
- [x] 6.7 Build BD H5/mini-app performance submission page and performance overview.
- [x] 6.8 Build region manager and sales owner Web admin performance dashboards, channel target progress views, and log detail views.
- [x] 6.9 Ensure store status changes do not automatically overwrite P0 performance results.

## 7. Feedback And Case Center

- [x] 7.1 Implement feedback model with type, title, description, related store, images, contact, assigned BD, and status.
- [x] 7.2 Implement channel feedback submission, BD handling, transfer, resolve, and close APIs.
- [x] 7.3 Implement BD rating after feedback closure or configured milestones.
- [x] 7.4 Implement FAQ conversion from resolved feedback with source reference.
- [x] 7.5 Implement case records for channel cases, store cases, BD reports, and region reports.
- [x] 7.6 Implement case-to-material and case-to-poster input flows.
- [x] 7.7 Build Web admin feedback, FAQ, rating, and case management pages.
- [x] 7.8 Build H5/mini-app feedback submission, feedback tracking, rating, and case browsing pages.

## 8. Verification

- [x] 8.1 Add backend tests for permissions, data scopes, document boundary, performance logs, and status transitions.
- [x] 8.2 Add API tests for material usage logs, AI review flow, poster generation task creation, channel/store CRUD, and feedback handling.
- [x] 8.3 Add frontend smoke tests for major Web admin and H5/mini-app workflows.
- [x] 8.4 Verify initial content categories and templates against existing PRD, training materials, samplePic images, and videos.
- [x] 8.5 Verify channel signing progress field mapping against `doc/【渠道】签约进度.xlsx`.
- [x] 8.6 Run end-to-end acceptance checks for P0 workflows before implementation is marked complete.
