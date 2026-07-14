# 豪急送销售赋能中台

基于 OpenSpec 的销售赋能中台工程骨架。开发前先阅读 `AGENTS.md` 与 `openspec/changes/haojisong-sales-enablement-mvp`。

## 技术栈

- 后端：NestJS + Prisma + MySQL 8 + Redis + Swagger
- 管理后台：Vue 3 + Vite + Element Plus + Pinia
- 移动端：UniApp + Vue 3
- 共享类型：`packages/shared`

## 本地启动

```bash
npm install
cp .env.example .env
npm run dev:backend
npm run dev:admin
```

移动端 H5：

```bash
npm run dev:mobile
```

当前开发骨架默认使用内存数据源，便于在没有 Prisma 引擎和本地 MySQL 的情况下快速跑通接口。接入真实数据库时执行：

```bash
npm run prisma:generate -w apps/backend
npm run prisma:migrate -w apps/backend
```

第一版没有生成迁移目录时，也可以用 `db push` 初始化测试库：

```bash
npm run prisma:push -w apps/backend
```

如果本机使用 Docker，可启动独立 MySQL/Redis：

```bash
docker compose up -d mysql redis
```

## 构建检查

```bash
npm run typecheck -w packages/shared
npm run typecheck -w apps/backend
npm run typecheck -w apps/admin-web
npm run typecheck -w apps/mobile-uniapp
npm run build -w apps/backend
npm run build -w apps/admin-web
```

## Git 说明

当前开发环境无法创建普通 `.git` 目录，项目内暂用 `.repo/git` 保存提交记录。日常提交和查看状态使用：

```bash
bash scripts/git-temp.sh status
bash scripts/git-temp.sh log --oneline
bash scripts/git-temp.sh commit -m "中文提交说明"
```

后续系统权限允许后，可再把 `.repo/git` 迁为标准 `.git`。

## 部署

服务器已有旧应用 `/opt/aishop`，新应用第一阶段建议挂载到 `/saleai/` 和 `/saleai-api/`，详见 [deploy/README.md](deploy/README.md)。

部署后可执行接口冒烟验证：

```bash
BASE_URL=http://127.0.0.1:3100/api bash scripts/smoke-api.sh
BASE_URL=http://127.0.0.1:3100/api bash scripts/full-smoke-api.sh
```

## 并行开发建议

先保持 `main` 或 `develop` 上的工程骨架稳定，再按模块开 worktree/分支：

- `feat/backend-core`：后端模型、权限、导入同步、AI 服务
- `feat/admin-console`：管理后台登录、首页、渠道、素材、绩效
- `feat/mobile-h5`：BD/渠道移动端页面
- `feat/poster-ai`：海报模板、生成记录、审核流

每个分支只改自己的目录和接口契约，公共枚举统一在 `packages/shared` 维护。
