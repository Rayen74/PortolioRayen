export interface UploadFileInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}

export interface UploadOptions {
  isPublic?: boolean;
  key?: string;
  cacheControl?: string;
}

export interface UploadResult {
  storageKey: string;
  bucketName: string;
  publicUrl?: string;
  size: number;
}

export interface StorageProvider {
  upload(file: UploadFileInput, options?: UploadOptions): Promise<UploadResult>;
  delete(bucket: string, key: string): Promise<void>;
  exists(bucket: string, key: string): Promise<boolean>;
  getPublicUrl(key: string): string;
  getPresignedDownloadUrl(key: string, expiresInSeconds?: number): Promise<string>;
}

