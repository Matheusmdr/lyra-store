import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createS3StorageGateway } from "../lib/s3";

const config = {
  endpoint: "http://localhost:9000",
  region: "us-east-1",
  accessKeyId: "test-access",
  secretAccessKey: "test-secret",
  bucket: "test-products",
  publicUrl: "http://localhost:9000/test-products/",
};

afterEach(() => vi.restoreAllMocks());

describe("S3 storage gateway", () => {
  it("creates bucket policy once and uploads a normalized object key", async () => {
    const send = vi.spyOn(S3Client.prototype, "send").mockResolvedValue({} as never);
    const storage = createS3StorageGateway(config);
    const result = await storage.uploadObject({
      key: "/products/test.svg",
      body: Buffer.from("<svg />"),
      contentType: "image/svg+xml",
    });
    await storage.uploadObject({ key: "products/second.svg", body: Buffer.from("x"), contentType: "image/svg+xml" });

    expect(result).toEqual({ key: "products/test.svg", url: "http://localhost:9000/test-products/products/test.svg" });
    expect(send.mock.calls.map(([command]) => command.constructor)).toEqual([
      HeadBucketCommand,
      PutBucketPolicyCommand,
      PutObjectCommand,
      PutObjectCommand,
    ]);
  });

  it("creates the bucket when the initial head request fails", async () => {
    const send = vi.spyOn(S3Client.prototype, "send")
      .mockRejectedValueOnce(new Error("missing bucket"))
      .mockResolvedValue({} as never);
    const storage = createS3StorageGateway(config);

    await storage.uploadObject({ key: "products/a.png", body: Buffer.from("a"), contentType: "image/png" });

    expect(send.mock.calls[0]?.[0]).toBeInstanceOf(HeadBucketCommand);
    expect(send.mock.calls[1]?.[0]).toBeInstanceOf(CreateBucketCommand);
    expect(send.mock.calls[2]?.[0]).toBeInstanceOf(PutBucketPolicyCommand);
    expect(send.mock.calls[3]?.[0]).toBeInstanceOf(PutObjectCommand);
  });

  it("sanitizes uploaded image names and uses the MIME extension", async () => {
    vi.spyOn(S3Client.prototype, "send").mockResolvedValue({} as never);
    const storage = createS3StorageGateway(config);
    const result = await storage.uploadProductImage({
      body: Buffer.from("image"),
      contentType: "image/png",
      originalName: "../Álbum Final.svg",
    });

    expect(result.key).toMatch(/^products\/\d+-[a-f0-9]{8}-album-final\.png$/);
    expect(result.url).toBe(`${config.publicUrl.replace(/\/+$/, "")}/${result.key}`);
  });

  it("keeps the legacy downloads bucket private and rejects invalid object keys", async () => {
    const send = vi.spyOn(S3Client.prototype, "send").mockImplementation(async (command) => {
      if (command instanceof GetObjectCommand) {
        return { Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3]) } } as never;
      }
      return {} as never;
    });
    const storage = createS3StorageGateway({ ...config, bucket: "test-private", publicRead: false });
    await storage.ensureBucket();
    expect(send.mock.calls.map(([command]) => command.constructor)).toEqual([
      HeadBucketCommand,
    ]);
    expect(send.mock.calls.some(([command]) => command instanceof PutBucketPolicyCommand)).toBe(false);
    await expect(storage.downloadDigitalAsset("../public/secret.zip")).rejects.toThrow(/inválida/);
    await expect(storage.downloadDigitalAsset("downloads/lyra-design-system-starter.zip")).resolves.toEqual({
      body: Buffer.from([1, 2, 3]),
      filename: "lyra-design-system-starter.zip",
    });
  });
});
