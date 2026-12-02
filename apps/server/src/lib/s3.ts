import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import path from "node:path";

export type S3StorageConfig = {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
  publicRead?: boolean;
};

export type S3UploadResult = {
  key: string;
  url: string;
};

export interface StorageGateway {
  ensureBucket(): Promise<void>;
  uploadObject(params: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<S3UploadResult>;
  uploadProductImage(params: {
    body: Buffer;
    contentType: string;
    originalName: string;
  }): Promise<S3UploadResult>;
  downloadDigitalAsset(key: string): Promise<{ body: Buffer; filename: string }>;
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/avif": ".avif",
  "image/gif": ".gif",
};

function sanitizeBaseName(name: string): string {
  const base = path.basename(name, path.extname(name));
  const normalized = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return normalized || "image";
}

export function createS3StorageGateway(config: S3StorageConfig): StorageGateway {
  const client = new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    forcePathStyle: true,
  });

  const normalizedPublicUrl = config.publicUrl.replace(/\/+$/, "");
  let bucketReady = false;

  async function ensureBucket(): Promise<void> {
    if (bucketReady) {
      return;
    }

    try {
      await client.send(new HeadBucketCommand({ Bucket: config.bucket }));
    } catch {
      await client.send(new CreateBucketCommand({ Bucket: config.bucket }));
    }

    if (config.publicRead !== false) {
      const publicReadPolicy = {
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "PublicReadGetObject",
            Effect: "Allow",
            Principal: "*",
            Action: ["s3:GetObject"],
            Resource: [`arn:aws:s3:::${config.bucket}/*`],
          },
        ],
      };

      await client.send(
        new PutBucketPolicyCommand({
          Bucket: config.bucket,
          Policy: JSON.stringify(publicReadPolicy),
        }),
      );
    }

    bucketReady = true;
  }

  async function uploadObject(params: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<S3UploadResult> {
    await ensureBucket();

    const cleanKey = params.key.replace(/^\/+/, "");
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: cleanKey,
        Body: params.body,
        ContentType: params.contentType,
      CacheControl: config.publicRead === false ? "private, no-store" : "public, max-age=31536000, immutable",
      }),
    );

    return {
      key: cleanKey,
      url: `${normalizedPublicUrl}/${cleanKey}`,
    };
  }

  async function uploadProductImage(params: {
    body: Buffer;
    contentType: string;
    originalName: string;
  }): Promise<S3UploadResult> {
    const ext =
      MIME_EXTENSION_MAP[params.contentType.toLowerCase()] ??
      (path.extname(params.originalName).toLowerCase() || ".bin");
    const safeName = sanitizeBaseName(params.originalName);
    const key = `products/${Date.now()}-${randomUUID().slice(0, 8)}-${safeName}${ext}`;

    return uploadObject({
      key,
      body: params.body,
      contentType: params.contentType,
    });
  }

  async function downloadDigitalAsset(key: string): Promise<{ body: Buffer; filename: string }> {
    if (!/^downloads\/[a-z0-9-]+\.(zip|pdf)$/i.test(key)) {
      throw new Error("Chave de arquivo digital inválida.");
    }
    const result = await client.send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
    if (!result.Body) throw new Error("Arquivo digital não encontrado.");
    const body = Buffer.from(await result.Body.transformToByteArray());
    return { body, filename: path.basename(key) };
  }

  return {
    ensureBucket,
    uploadObject,
    uploadProductImage,
    downloadDigitalAsset,
  };
}
