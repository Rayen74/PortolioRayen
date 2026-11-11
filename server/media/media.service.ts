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
  'image/avif',
  'image/gif',
  'video/mp4',
  'video/webm',
];

const MAX_IMAGE_SIZE = 15 * 1024 * 1024; // 15MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB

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

    const isVideo = file.mimetype.startsWith('video/');
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    if (file.size > maxSize) {
      throw new BadRequestException(
        `File too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Max limit: ${maxSize / 1024 / 1024} MB.`,
      );
    }

    const ext = path.extname(file.originalname).toLowerCase() || (isVideo ? '.mp4' : '.webp');
    const uuid = crypto.randomUUID();
    const folder = dto.projectId ? `projects/${dto.projectId}` : 'general';
    
    // Determine subfolder: cover, demo-video, or gallery
    let subfolder = 'gallery';
    if (dto.mediaType === 'cover' || dto.isCover) {
      subfolder = 'cover';
    } else if (dto.mediaType === 'video' || isVideo) {
      subfolder = 'demo-video';
    }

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

    const publicUrl = uploadResult.publicUrl || storageKey;

    // Save metadata in PostgreSQL
    const mediaAsset = await this.prisma.mediaAsset.create({
      data: {
        originalName: file.originalname,
        storageKey: publicUrl,
        bucketName: uploadResult.bucketName,
        mimeType: file.mimetype,
        size: BigInt(file.size),
        altText: dto.altText || null,
        projectId: dto.projectId || null,
      },
    });

    // If projectId is supplied, update Project relationships
    if (dto.projectId) {
      if (subfolder === 'cover') {
        await this.prisma.project
          .update({
            where: { id: dto.projectId },
            data: { coverImageId: mediaAsset.id },
          })
          .catch((err) => {
            this.logger.warn(`Could not link coverImageId to project ${dto.projectId}: ${err.message}`);
          });
      } else if (subfolder === 'demo-video') {
        await this.prisma.project
          .update({
            where: { id: dto.projectId },
            data: { videoUrl: publicUrl },
          })
          .catch((err) => {
            this.logger.warn(`Could not update videoUrl for project ${dto.projectId}: ${err.message}`);
          });
      }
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

  async listMedia(type?: string) {
    const where: any = {};
    if (type === 'image') {
      where.mimeType = { startsWith: 'image/' };
    } else if (type === 'video') {
      where.mimeType = { startsWith: 'video/' };
    }

    const assets = await this.prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        project: {
          select: { id: true, title: true, slug: true },
        },
      },
    });

    return assets.map((a) => ({
      id: a.id,
      originalName: a.originalName,
      storageKey: a.storageKey,
      bucketName: a.bucketName,
      mimeType: a.mimeType,
      size: Number(a.size),
      createdAt: a.createdAt,
      projectTitle: a.project?.title || null,
      projectSlug: a.project?.slug || null,
    }));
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
