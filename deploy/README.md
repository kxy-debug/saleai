# 部署说明

目标服务器已有 Nginx、MySQL、Redis 和旧应用 `/opt/aishop`，新系统第一阶段使用独立路径部署，避免覆盖旧应用。

## 目录

```bash
/opt/haojisong-sales
├── admin-web
├── current
├── releases
├── logs
└── uploads
```

## 数据库

```bash
DB_PASSWORD='change-me' bash deploy/create-mysql-db.sh
```

切换到 MySQL 持久化前，先在服务器或有网络权限的环境生成 Prisma Client，并初始化表结构：

```bash
npm run prisma:generate -w apps/backend
npm run prisma:push -w apps/backend
```

然后把 `/opt/haojisong-sales/.env` 中的 `DATA_STORE` 改为 `prisma`，确认 `DATABASE_URL` 指向上面创建的数据库，再重启 PM2。

## 构建

```bash
npm install
npm run build -w packages/shared
npm run build -w apps/backend
VITE_PUBLIC_BASE=/saleai/ VITE_API_BASE_URL=/saleai-api npm run build -w apps/admin-web
VITE_PUBLIC_BASE=/saleai-mobile/ VITE_API_BASE_URL=/saleai-api npm run build:h5 -w apps/mobile-uniapp
```

## 发布

推荐使用发布脚本，它会保留 workspace 目录结构、准备 release 软链，并可安装生产依赖：

```bash
INSTALL_DEPS=1 bash deploy/release-server.sh
```

把 `deploy/nginx-saleai.conf` 合并到现有 `/etc/nginx/conf.d/aishop.conf` 的 `server` 块内：

```bash
bash deploy/merge-nginx-saleai.sh /etc/nginx/conf.d/aishop.conf
```

后端建议用 PM2：

```bash
npm install -g pm2
pm2 start /opt/haojisong-sales/ecosystem.config.cjs
pm2 save
```

该脚本只准备 release 目录和软链，不会修改旧应用 `/opt/aishop`。首次发布前修改 `/opt/haojisong-sales/.env`，之后执行：

```bash
pm2 startOrReload /opt/haojisong-sales/ecosystem.config.cjs --env production
pm2 save
```

## 文件存储

默认使用服务器本地目录，适合一期演示：

```env
FILE_STORAGE_DRIVER=local
LOCAL_UPLOAD_DIR=/opt/haojisong-sales/uploads
```

正式使用建议切换阿里云 OSS。开通 Bucket 后把后端环境变量改为：

```env
FILE_STORAGE_DRIVER=oss
OSS_BUCKET=your-bucket
OSS_REGION=cn-beijing
OSS_PREFIX=saleai/uploads
OSS_ACCESS_KEY_ID=your-access-key-id
OSS_ACCESS_KEY_SECRET=your-access-key-secret
OSS_PUBLIC_BASE_URL=https://your-cdn-or-bucket-domain
```

`OSS_PUBLIC_BASE_URL` 可填 CDN 域名或 Bucket 公网域名；不填时系统使用 `https://{bucket}.oss-{region}.aliyuncs.com/{objectKey}`。

## 冒烟验证

服务启动后执行：

```bash
BASE_URL=http://127.0.0.1:3100/api bash scripts/smoke-api.sh
BASE_URL=http://127.0.0.1:3100/api bash scripts/full-smoke-api.sh
```

基础脚本会验证登录、权限、渠道、门店、素材、AI 配置、海报模板、绩效和反馈接口；完整脚本会实际执行渠道跟进、门店推进、AI 生成、海报发布、素材发布、绩效填报和反馈提交。

## 当前演示部署

- 管理后台入口：`http://39.105.168.41/saleai/`
- 移动端 H5：`http://39.105.168.41/saleai-mobile/`
- API 入口：`http://39.105.168.41/saleai-api`
- 服务器已安装 Node.js 20、npm、PM2；当前演示后端以 `DATA_STORE=memory` 启动。
- 旧应用仍保留 `/` 和 `/api/`，新系统走 `/saleai/` 与 `/saleai-api/`，互不覆盖。

服务器侧冒烟命令：

```bash
cd /opt/haojisong-src
BASE_URL=http://127.0.0.1/saleai-api bash scripts/smoke-api.sh
BASE_URL=http://127.0.0.1/saleai-api bash scripts/full-smoke-api.sh
```
