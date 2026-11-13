import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  Inject,
} from '@nestjs/common';
import * as path from 'path';
import { ProjectStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProjectDto,
  UpdateProjectDto,
  ReorderProjectsDto,
} from './dto/project.dto';

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  // 1. PUBLIC: Find all published projects ordered by displayOrder
  async findPublishedProjects() {
    const projects = await this.prisma.project.findMany({
      where: { status: ProjectStatus.PUBLISHED },
      orderBy: { displayOrder: 'asc' },
      include: {
        coverImage: true,
        mediaAssets: { orderBy: { orderIndex: 'asc' } },
        categories: { include: { category: true } },
        technologies: { include: { technology: true } },
      },
    });

    return projects.map((p, idx) => ({
      id: p.slug,
      dbId: p.id,
      number: String(idx + 1).padStart(2, '0'),
      title: p.title,
      slug: p.slug,
      category: p.categories[0]?.category.name || 'FULL-STACK PLATFORM',
      categorySlug: p.categories[0]?.category.slug || 'full-stack',
      description: p.description,
      shortDescription: p.shortDescription,
      award: p.award,
      technologies: p.technologies.map((t) => t.technology.name),
      githubUrl: p.githubUrl || undefined,
      isPrivate: p.slug === 'yajoura',
      liveUrl: p.liveDemoUrl || undefined,
      videoUrl: p.videoUrl || undefined,
      videoPoster: p.videoPoster || undefined,
      caption: p.caption || undefined,
      coverImage: p.coverImage?.storageKey || '/assets/' + p.slug + '.png',
      galleryImages: p.mediaAssets.map((m) => m.storageKey),
      featured: p.featured,
      displayOrder: p.displayOrder,
    }));
  }

  // 2. PUBLIC: Find project by slug
  async findPublishedBySlug(slug: string) {
    const p = await this.prisma.project.findUnique({
      where: { slug },
      include: {
        coverImage: true,
        mediaAssets: { orderBy: { orderIndex: 'asc' } },
        categories: { include: { category: true } },
        technologies: { include: { technology: true } },
      },
    });

    if (!p || p.status !== ProjectStatus.PUBLISHED) {
      throw new NotFoundException(`Project '${slug}' not found`);
    }

    return p;
  }

  // 3. ADMIN: List all projects (draft, published, archived)
  async findAllForAdmin(status?: ProjectStatus, search?: string) {
    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { shortDescription: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    const projects = await this.prisma.project.findMany({
      where,
      orderBy: { displayOrder: 'asc' },
      include: {
        coverImage: true,
        categories: { include: { category: true } },
        technologies: { include: { technology: true } },
      },
    });

    return projects.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      shortDescription: p.shortDescription,
      description: p.description,
      award: p.award,
      status: p.status,
      featured: p.featured,
      displayOrder: p.displayOrder,
      githubUrl: p.githubUrl,
      liveDemoUrl: p.liveDemoUrl,
      videoUrl: p.videoUrl,
      videoPoster: p.videoPoster,
      caption: p.caption,
      categoryName: p.categories[0]?.category.name || '',
      technologies: p.technologies.map((t) => t.technology.name),
      coverImage: p.coverImage?.storageKey || null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      publishedAt: p.publishedAt,
    }));
  }

  // 4. ADMIN: Get stats for dashboard
  async getDashboardStats() {
    const [total, published, draft, archived, categoriesCount, technologiesCount] =
      await Promise.all([
        this.prisma.project.count(),
        this.prisma.project.count({ where: { status: ProjectStatus.PUBLISHED } }),
        this.prisma.project.count({ where: { status: ProjectStatus.DRAFT } }),
        this.prisma.project.count({ where: { status: ProjectStatus.ARCHIVED } }),
        this.prisma.category.count(),
        this.prisma.technology.count(),
      ]);

    const recentProjects = await this.prisma.project.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        updatedAt: true,
        displayOrder: true,
      },
    });

    return {
      stats: {
        total,
        published,
        draft,
        archived,
        categoriesCount,
        technologiesCount,
      },
      recentProjects,
    };
  }

  // 5. ADMIN: Create Project
  async create(dto: CreateProjectDto) {
    const slug = dto.slug ? generateSlug(dto.slug) : generateSlug(dto.title);

    const existing = await this.prisma.project.findUnique({ where: { slug } });
    if (existing) {
      throw new ConflictException(`A project with slug '${slug}' already exists`);
    }

    const maxOrder = await this.prisma.project.aggregate({
      _max: { displayOrder: true },
    });
    const displayOrder = dto.displayOrder ?? (maxOrder._max.displayOrder ?? 0) + 1;

    return this.prisma.$transaction(async (tx) => {
      // Create Project
      const project = await tx.project.create({
        data: {
          title: dto.title,
          slug,
          shortDescription: dto.shortDescription,
          description: dto.description,
          award: dto.award,
          status: dto.status || ProjectStatus.DRAFT,
          featured: dto.featured ?? false,
          displayOrder,
          githubUrl: dto.githubUrl,
          liveDemoUrl: dto.liveDemoUrl,
          videoUrl: dto.videoUrl,
          videoPoster: dto.videoPoster,
          caption: dto.caption,
          publishedAt: dto.status === ProjectStatus.PUBLISHED ? new Date() : null,
        },
      });

      // Handle Category
      if (dto.categoryName) {
        const trimmedName = dto.categoryName.trim();
        const catSlug = generateSlug(trimmedName);
        let category = await tx.category.findFirst({
          where: {
            OR: [
              { name: { equals: trimmedName, mode: 'insensitive' } },
              { slug: catSlug },
            ],
          },
        });

        if (!category) {
          category = await tx.category.create({
            data: { name: trimmedName, slug: catSlug },
          });
        }

        await tx.projectCategory.create({
          data: {
            projectId: project.id,
            categoryId: category.id,
          },
        });
      }

      // Handle Technologies
      if (dto.technologies && dto.technologies.length > 0) {
        for (const techName of dto.technologies) {
          const trimmed = techName.trim();
          if (!trimmed) continue;
          let tech = await tx.technology.findFirst({
            where: { name: { equals: trimmed, mode: 'insensitive' } },
          });

          if (!tech) {
            tech = await tx.technology.create({
              data: { name: trimmed },
            });
          }

          await tx.projectTechnology.create({
            data: {
              projectId: project.id,
              technologyId: tech.id,
            },
          });
        }
      }

      // Handle Cover Image
      if (dto.coverImage) {
        let media = await tx.mediaAsset.findUnique({
          where: { storageKey: dto.coverImage },
        });
        if (!media) {
          media = await tx.mediaAsset.create({
            data: {
              originalName: path.basename(dto.coverImage),
              storageKey: dto.coverImage,
              bucketName: process.env.S3_BUCKET_PUBLIC || 'portfolio-public',
              mimeType: 'image/png',
              size: BigInt(0),
              projectId: project.id,
            },
          });
        }
        await tx.project.update({
          where: { id: project.id },
          data: { coverImageId: media.id },
        });
      }

      return project;
    });
  }

  // 6. ADMIN: Update Project
  async update(id: string, dto: UpdateProjectDto) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project not found`);
    }

    let slug = project.slug;
    if (dto.slug && dto.slug !== project.slug) {
      slug = generateSlug(dto.slug);
      const existing = await this.prisma.project.findUnique({ where: { slug } });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Slug '${slug}' is already in use`);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.project.update({
        where: { id },
        data: {
          title: dto.title ?? project.title,
          slug,
          shortDescription: dto.shortDescription ?? project.shortDescription,
          description: dto.description ?? project.description,
          award: dto.award !== undefined ? dto.award : project.award,
          status: dto.status ?? project.status,
          featured: dto.featured ?? project.featured,
          displayOrder: dto.displayOrder ?? project.displayOrder,
          githubUrl: dto.githubUrl !== undefined ? dto.githubUrl : project.githubUrl,
          liveDemoUrl: dto.liveDemoUrl !== undefined ? dto.liveDemoUrl : project.liveDemoUrl,
          videoUrl: dto.videoUrl !== undefined ? dto.videoUrl : project.videoUrl,
          videoPoster: dto.videoPoster !== undefined ? dto.videoPoster : project.videoPoster,
          caption: dto.caption !== undefined ? dto.caption : project.caption,
          publishedAt:
            dto.status === ProjectStatus.PUBLISHED && !project.publishedAt
              ? new Date()
              : project.publishedAt,
        },
      });

      // Update Category if provided
      if (dto.categoryName) {
        await tx.projectCategory.deleteMany({ where: { projectId: id } });
        const trimmedName = dto.categoryName.trim();
        const catSlug = generateSlug(trimmedName);
        let category = await tx.category.findFirst({
          where: {
            OR: [
              { name: { equals: trimmedName, mode: 'insensitive' } },
              { slug: catSlug },
            ],
          },
        });

        if (!category) {
          category = await tx.category.create({
            data: { name: trimmedName, slug: catSlug },
          });
        }

        await tx.projectCategory.create({
          data: { projectId: id, categoryId: category.id },
        });
      }

      // Update Technologies if provided
      if (dto.technologies) {
        await tx.projectTechnology.deleteMany({ where: { projectId: id } });
        for (const techName of dto.technologies) {
          const trimmed = techName.trim();
          if (!trimmed) continue;
          let tech = await tx.technology.findFirst({
            where: { name: { equals: trimmed, mode: 'insensitive' } },
          });

          if (!tech) {
            tech = await tx.technology.create({
              data: { name: trimmed },
            });
          }

          await tx.projectTechnology.create({
            data: { projectId: id, technologyId: tech.id },
          });
        }
      }

      // Update Cover Image if provided
      if (dto.coverImage) {
        let media = await tx.mediaAsset.findUnique({
          where: { storageKey: dto.coverImage },
        });
        if (!media) {
          media = await tx.mediaAsset.create({
            data: {
              originalName: path.basename(dto.coverImage),
              storageKey: dto.coverImage,
              bucketName: process.env.S3_BUCKET_PUBLIC || 'portfolio-public',
              mimeType: 'image/png',
              size: BigInt(0),
              projectId: id,
            },
          });
        }
        await tx.project.update({
          where: { id },
          data: { coverImageId: media.id },
        });
      }

      return updated;
    });
  }

  // 7. ADMIN: Update Project Status
  async updateStatus(id: string, status: ProjectStatus) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    return this.prisma.project.update({
      where: { id },
      data: {
        status,
        publishedAt: status === ProjectStatus.PUBLISHED ? new Date() : project.publishedAt,
      },
    });
  }

  // 8. ADMIN: Reorder Projects
  async reorder(dto: ReorderProjectsDto) {
    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.project.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
    return { success: true };
  }

  // 9. ADMIN: Delete Project
  async delete(id: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    await this.prisma.project.delete({ where: { id } });
    return { success: true, deletedId: id };
  }

  // 10. PUBLIC/ADMIN: Categories list
  async getCategories() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { projects: true } } },
    });
  }

  // 11. PUBLIC/ADMIN: Technologies list
  async getTechnologies() {
    return this.prisma.technology.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { projects: true } } },
    });
  }
}
