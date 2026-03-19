import { Injectable, Logger } from "@nestjs/common";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly bucket: string;
  private readonly client: S3Client;
  private readonly enabled: boolean;

  constructor() {
    const bucket = (process.env.CLOUD_BUCKET || "").trim();
    this.bucket = bucket;
    this.enabled = !!bucket;
    if (!this.enabled) {
      this.logger.warn(
        "Object storage is disabled: CLOUD_BUCKET is not set (uploads and image rendering will be skipped).",
      );
    }

    const endpoint = process.env.CLOUD_ENDPOINT?.trim();
    const region = process.env.CLOUD_REGION?.trim();

    const accessKeyId = process.env.CLOUD_KEY_ID;
    const secretAccessKey = process.env.CLOUD_KEY;

    this.client = new S3Client({
      region,
      endpoint,
      forcePathStyle: true,
      credentials:
        accessKeyId && secretAccessKey
          ? { accessKeyId, secretAccessKey }
          : undefined, // fall back to default AWS credential chain (e.g., ~/.aws/credentials)
    });
  }

  isEnabled() {
    return this.enabled;
  }

  private assertEnabled() {
    if (!this.enabled) {
      throw new Error("Object storage is not configured (CLOUD_BUCKET is missing)");
    }
  }

  private extensionForMime(mime: string): string {
    switch (mime) {
      case "image/jpeg":
        return "jpg";
      case "image/png":
        return "png";
      case "image/webp":
        return "webp";
      case "image/gif":
        return "gif";
      default:
        return "bin";
    }
  }

  async uploadPostImage(params: {
    postId: string;
    bytes: Buffer;
    contentType: string;
  }): Promise<{ key: string }> {
    this.assertEnabled();
    const ext = this.extensionForMime(params.contentType);
    const key = `posts/${params.postId}/${randomUUID()}.${ext}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: params.bytes,
        ContentType: params.contentType,
      }),
    );

    return { key };
  }

  async getSignedImageUrl(key: string, expiresInSeconds = 60 * 60) {
    this.assertEnabled();
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: expiresInSeconds },
    );
  }

  async deleteObject(key: string) {
    this.assertEnabled();
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async deleteObjectSafe(key: string) {
    if (!this.enabled) return;
    try {
      await this.deleteObject(key);
    } catch (err) {
      // Prefer not to leak object keys in high-volume logs.
      this.logger.warn("Failed to delete object from storage");
      throw err;
    }
  }
}
