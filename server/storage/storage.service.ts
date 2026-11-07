import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as crypto from 'crypto';
import * as path from 'path';
import {
  StorageProvider,
  UploadFileInput,
  UploadOptions,
  UploadResult,
} from './storage.interface';

@Injectable()
export class StorageService implements StorageProvider, OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private s3Client!: S3Client;
  private endpoint!: string;
  private publicBucket!: string;
  private privateBucket!: string;
  private cdnBaseUrl?: string;

  onModuleInit() {
    this.endpoint = process.env.AWS_ENDPOINT_URL_S3 || '';
    const region = process.env.AWS_REGION || 'eu-central-1';
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID || '';
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || '';
    this.publicBucket = process.env.S3_BUCKET_PUBLIC || 'portfolio-public';
    this.privateBucket = process.env.S3_BUCKET_PRIVATE || 'portfolio-private';
    this.cdnBaseUrl = process.env.MEDIA_PUBLIC_BASE_URL?.replace(/\/+$/, '');

    if (!this.endpoint || !accessKeyId || !secretAccessKey) {
      this.logger.warn('Neon S3 Storage credentials not fully configured in environment.');
      return;
    }

    this.s3Client = new S3Client({
      region,
      endpoint: this.endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true,
    });

    this.logger.log(`Neon S3 Storage initialized: endpoint=${this.endpoint}, public=${this.publicBucket}`);
  }

  getPublicUrl(key: string): string {
    const cleanKey = key.replace(/^\/+/, '');
    if (this.cdnBaseUrl) {
      return `${this.cdnBaseUrl}/${cleanKey}`;
    }
    return `${this.endpoint.replace(/\/+$/, '')}/${this.publicBucket}/${cleanKey}`;
  }

  async upload(file: UploadFileInput, options: UploadOptions = {}): Promise<UploadResult> {
    const isPublic = options.isPublic !== false;
    const bucketName = isPublic ? this.publicBucket : this.privateBucket;

    let storageKey = options.key;
    if (!storageKey) {
      const ext = path.extname(file.originalName).toLowerCase() || '.bin';
      const cleanName = path
        .basename(file.originalName, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .substring(0, 40);
      const uuid = crypto.randomUUID();
      storageKey = `uploads/${new Date().getFullYear()}/${uuid}-${cleanName}${ext}`;
    }

    const cacheControl =
      options.cacheControl || (isPublic ? 'public, max-age=31536000, immutable' : 'private, no-cache');

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: storageKey,
        Body: file.buffer,
        ContentType: file.mimeType,
        CacheControl: cacheControl,
      }),
    );

    const publicUrl = isPublic ? this.getPublicUrl(storageKey) : undefined;

    return {
      storageKey,
      bucketName,
      publicUrl,
      size: file.buffer.length,
    };
  }

  async delete(bucket: string, key: string): Promise<void> {
    try {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
      this.logger.log(`Deleted object '${key}' from bucket '${bucket}'`);
    } catch (err: any) {
      this.logger.error(`Failed to delete object '${key}' from bucket '${bucket}': ${err.message}`);
    }
  }

  async exists(bucket: string, key: string): Promise<boolean> {
    try {
      await this.s3Client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  async getPresignedDownloadUrl(key: string, expiresInSeconds = 900): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.privateBucket,
      Key: key,
    });
    return getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });
  }
}

