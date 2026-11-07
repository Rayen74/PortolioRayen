import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
  Inject,
} from '@nestjs/common';
import * as path from 'path';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { UploadMediaDto } from './dto/upload-media.dto';

const ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/webm',
];

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

export interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(StorageService) private readonly storage: StorageService,
  ) {}

  async uploadFile(file: MulterFile, dto: UploadMediaDto) {
    if (!file || !file.buffer) {
      throw new BadRequestException('No file provided');
    }

    if (!ALLOWED_MIMES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type '${file.mimetype}'. Allowed: JPEG, PNG, WebP, GIF, WebM.`,
      );
    }

    const isVideo = file.mimetype === 'video/webm';
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    if (file.size > maxSize) {
      throw new BadRequestException(
        `File too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Max limit: ${maxSize / 1024 / 1024} MB.`,
      );
    }

    const ext = path.extname(file.originalname).toLowerCase() || (isVideo ? '.webm' : '.webp');
    const uuid = crypto.randomUUID();
    const folder = dto.projectId ? `projects/${dto.projectId}` : 'general';
    const subfolder = dto.isCover ? 'cover' : 'gallery';
    const storageKey = `${folder}/${subfolder}/${uuid}${ext}`;

    // Upload to Neon S3 Public Bucket
    const uploadResult = await this.storage.upload(
      {
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
      },
      {
        isPublic: true,
        key: storageKey,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    );

    // Save metadata in PostgreSQL
    const mediaAsset = await this.prisma.mediaAsset.create({
      data: {
        originalName: file.originalname,
        storageKey: uploadResult.publicUrl || storageKey,
        bucketName: uploadResult.bucketName,
        mimeType: file.mimetype,
        size: BigInt(file.size),
        altText: dto.altText || null,
        projectId: dto.projectId || null,
      },
    });

    // If marked as cover and projectId is supplied, update Project
    if (dto.projectId && dto.isCover) {
      await this.prisma.project
        .update({
          where: { id: dto.projectId },
          data: { coverImageId: mediaAsset.id },
        })
        .catch((err) => {
          this.logger.warn(`Could not link coverImageId to project ${dto.projectId}: ${err.message}`);
        });
    }

    return {
      id: mediaAsset.id,
      storageKey: mediaAsset.storageKey,
      publicUrl: uploadResult.publicUrl,
      originalName: mediaAsset.originalName,
      size: Number(mediaAsset.size),
      mimeType: mediaAsset.mimeType,
    };
  }

  async deleteFile(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) {
      throw new NotFoundException('Media asset not found');
    }

    // Unlink from project if cover
    await this.prisma.project
      .updateMany({
        where: { coverImageId: id },
        data: { coverImageId: null },
      })
      .catch(() => {});

    // Delete database record
    await this.prisma.mediaAsset.delete({ where: { id } });

    // Extract raw S3 key from URL if needed
    const rawKey = asset.storageKey.includes('/')
      ? asset.storageKey.split(`${asset.bucketName}/`)[1] || asset.storageKey
      : asset.storageKey;

    await this.storage.delete(asset.bucketName, rawKey);

    return { success: true, deletedId: id };
  }
}
