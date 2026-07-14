import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { request as httpsRequest } from "node:https";
import { extname, join } from "node:path";

@Injectable()
export class FileService {
  constructor(private readonly config: ConfigService) {}

  async save(file: Express.Multer.File) {
    if (this.driver() === "oss" && this.ossReady()) {
      return this.saveOss(file);
    }
    return this.saveLocal(file);
  }

  storageInfo() {
    const driver = this.driver();
    return {
      driver,
      mode: driver === "oss" && this.ossReady() ? "oss" : "local",
      uploadDir: this.config.get<string>("LOCAL_UPLOAD_DIR", "uploads"),
      ossBucket: mask(this.config.get<string>("OSS_BUCKET", "")),
      ossRegion: this.config.get<string>("OSS_REGION", ""),
      ossPublicBaseUrl: this.config.get<string>("OSS_PUBLIC_BASE_URL", ""),
      message:
        driver === "oss" && this.ossReady()
          ? "已启用阿里云 OSS 上传"
          : "当前使用本地上传；配置 OSS_BUCKET/OSS_REGION/OSS_ACCESS_KEY_ID/OSS_ACCESS_KEY_SECRET 后可切换 OSS"
    };
  }

  private async saveLocal(file: Express.Multer.File) {
    const uploadDir = this.config.get<string>("LOCAL_UPLOAD_DIR", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const filename = this.buildFilename(file.originalname);
    const path = join(uploadDir, filename);
    await writeFile(path, file.buffer);
    return {
      id: `file-${Date.now()}`,
      filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      driver: this.config.get<string>("FILE_STORAGE_DRIVER", "local"),
      path,
      url: `/saleai-uploads/${filename}`,
      createdAt: new Date().toISOString()
    };
  }

  private async saveOss(file: Express.Multer.File) {
    const bucket = this.config.getOrThrow<string>("OSS_BUCKET");
    const endpoint = this.ossEndpoint();
    const objectKey = `${this.config.get<string>("OSS_PREFIX", "saleai/uploads").replace(/^\/|\/$/g, "")}/${this.buildFilename(file.originalname)}`;
    const date = new Date().toUTCString();
    const contentType = file.mimetype || "application/octet-stream";
    const signature = this.signOssRequest("PUT", bucket, objectKey, contentType, date);
    await putObject({
      bucket,
      endpoint,
      objectKey,
      contentType,
      date,
      authorization: `OSS ${this.config.getOrThrow<string>("OSS_ACCESS_KEY_ID")}:${signature}`,
      body: file.buffer
    });
    const publicBaseUrl = this.config.get<string>("OSS_PUBLIC_BASE_URL", "").replace(/\/$/, "");
    const encodedKey = encodeObjectKey(objectKey);
    return {
      id: `file-${Date.now()}`,
      filename: objectKey.split("/").pop(),
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      driver: "oss",
      path: objectKey,
      url: publicBaseUrl ? `${publicBaseUrl}/${encodedKey}` : `https://${bucket}.${endpoint}/${encodedKey}`,
      bucket,
      createdAt: new Date().toISOString()
    };
  }

  private buildFilename(originalName: string) {
    const ext = extname(originalName);
    return `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
  }

  private driver() {
    return this.config.get<string>("FILE_STORAGE_DRIVER", "local").toLowerCase();
  }

  private ossReady() {
    return Boolean(
      this.config.get<string>("OSS_BUCKET") &&
        this.config.get<string>("OSS_REGION") &&
        this.config.get<string>("OSS_ACCESS_KEY_ID") &&
        this.config.get<string>("OSS_ACCESS_KEY_SECRET")
    );
  }

  private ossEndpoint() {
    const customEndpoint = this.config.get<string>("OSS_ENDPOINT", "");
    if (customEndpoint) {
      return customEndpoint.replace(/^https?:\/\//, "").replace(/\/$/, "");
    }
    return `oss-${this.config.getOrThrow<string>("OSS_REGION")}.aliyuncs.com`;
  }

  private signOssRequest(method: string, bucket: string, objectKey: string, contentType: string, date: string) {
    const stringToSign = [method, "", contentType, date, `/${bucket}/${objectKey}`].join("\n");
    return createHmac("sha1", this.config.getOrThrow<string>("OSS_ACCESS_KEY_SECRET"))
      .update(stringToSign)
      .digest("base64");
  }
}

function putObject(input: {
  bucket: string;
  endpoint: string;
  objectKey: string;
  contentType: string;
  date: string;
  authorization: string;
  body: Buffer;
}) {
  return new Promise<void>((resolve, reject) => {
    const req = httpsRequest(
      {
        method: "PUT",
        hostname: `${input.bucket}.${input.endpoint}`,
        path: `/${encodeObjectKey(input.objectKey)}`,
        headers: {
          Authorization: input.authorization,
          Date: input.date,
          "Content-Type": input.contentType,
          "Content-Length": input.body.length
        }
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve();
          return;
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          reject(new Error(`OSS upload failed: ${res.statusCode} ${body.slice(0, 200)}`));
        });
      }
    );
    req.on("error", reject);
    req.end(input.body);
  });
}

function encodeObjectKey(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

function mask(value: string) {
  if (!value) return "";
  if (value.length <= 6) return "***";
  return `${value.slice(0, 3)}***${value.slice(-3)}`;
}
