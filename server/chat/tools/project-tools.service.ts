import { Injectable, Logger, Inject } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StrictTechnologyMatcher } from './strict-tech-matcher';
import { EvidenceRecord } from '../agent/agent.types';

export interface ProjectToolResult {
  data: any;
  evidence: EvidenceRecord[];
}

@Injectable()
export class ProjectToolsService {
  private readonly logger = new Logger(ProjectToolsService.name);

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Tool 0: list_published_projects
   * Lists all published portfolio projects for general project overview questions.
   */
  async listPublishedProjects(args?: { limit?: number }): Promise<ProjectToolResult> {
    const limit = Math.min(Math.max(Number(args?.limit || 10), 1), 20);

    try {
      const projects = await this.prisma.project.findMany({
        where: {
          status: 'PUBLISHED',
        },
        take: limit,
        orderBy: [{ featured: 'desc' }, { displayOrder: 'asc' }],
        include: {
          technologies: {
            include: { technology: true },
          },
          categories: {
            include: { category: true },
          },
        },
      });

      const formatted = projects.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        award: p.award,
        githubUrl: p.githubUrl,
        liveDemoUrl: p.liveDemoUrl,
        technologies: p.technologies.map((t) => t.technology.name),
        categories: p.categories.map((c) => c.category.name),
      }));

      const evidence: EvidenceRecord[] = formatted.map((p) => ({
        recordType: 'PROJECT',
        id: p.id,
        title: p.title,
        sourceCategory: 'Project',
        content: p,
      }));

      return {
        data: {
          count: formatted.length,
          projects: formatted,
        },
        evidence,
      };
    } catch (err: any) {
      this.logger.error(`Error in listPublishedProjects: ${err.message}`, err.stack);
      return {
        data: { count: 0, projects: [], error: 'Database retrieval error occurred.' },
        evidence: [],
      };
    }
  }

  /**
   * Tool 1: find_projects_by_technology
   * Mandatory technology filter with strict evidence verification.
   * NEVER returns unrelated projects on zero matches.
   */
  async findProjectsByTechnology(args: {
    technology: string;
    limit?: number;
  }): Promise<ProjectToolResult> {
    const rawTech = String(args?.technology || '').trim();
    const limit = Math.min(Math.max(Number(args?.limit || 5), 1), 10);

    if (!rawTech) {
      return {
        data: { count: 0, projects: [], message: 'Technology argument is required.' },
        evidence: [],
      };
    }

    const normalized = StrictTechnologyMatcher.normalize(rawTech);
    this.logger.debug(
      `Strict technology lookup for "${rawTech}" (Canonical: ${normalized.canonicalName}, Aliases: ${normalized.aliases.join(', ')})`,
    );

    try {
      // 1. Fetch published projects with their relations
      const candidates = await this.prisma.project.findMany({
        where: {
          status: 'PUBLISHED',
        },
        orderBy: [{ featured: 'desc' }, { displayOrder: 'asc' }],
        include: {
          technologies: {
            include: { technology: true },
          },
          categories: {
            include: { category: true },
          },
        },
      });

      // 2. Strictly filter and verify evidence for each candidate
      const matchedProjects: any[] = [];
      const evidenceRecords: EvidenceRecord[] = [];

      for (const p of candidates) {
        const evidenceCheck = StrictTechnologyMatcher.verifyEvidence(p, normalized);
        if (evidenceCheck.matched) {
          const techNames = p.technologies.map((t) => t.technology.name);
          const categoryNames = p.categories.map((c) => c.category.name);

          const projectData = {
            id: p.id,
            title: p.title,
            slug: p.slug,
            shortDescription: p.shortDescription,
            description: p.description,
            award: p.award,
            githubUrl: p.githubUrl,
            liveDemoUrl: p.liveDemoUrl,
            technologies: techNames,
            categories: categoryNames,
            matchEvidence: {
              field: evidenceCheck.field || 'technologies',
              value: evidenceCheck.matchedValue || normalized.canonicalName,
            },
          };

          matchedProjects.push(projectData);

          evidenceRecords.push({
            recordType: 'PROJECT',
            id: p.id,
            title: p.title,
            sourceCategory: 'Project',
            content: projectData,
            matchEvidence: projectData.matchEvidence,
          });

          if (matchedProjects.length >= limit) {
            break;
          }
        }
      }

      this.logger.debug(
        `Technology search for "${normalized.canonicalName}": ${matchedProjects.length} matched from ${candidates.length} published projects.`,
      );

      // If zero matches: return clean empty result, NEVER substitute unrelated projects
      if (matchedProjects.length === 0) {
        return {
          data: {
            count: 0,
            requestedTechnology: normalized.canonicalName,
            projects: [],
            message: `No published projects found in Rayen's portfolio documenting the use of ${normalized.canonicalName}.`,
          },
          evidence: [],
        };
      }

      return {
        data: {
          count: matchedProjects.length,
          requestedTechnology: normalized.canonicalName,
          projects: matchedProjects,
        },
        evidence: evidenceRecords,
      };
    } catch (err: any) {
      this.logger.error(`Error in findProjectsByTechnology: ${err.message}`, err.stack);
      return {
        data: { count: 0, projects: [], error: 'Database retrieval error occurred.' },
        evidence: [],
      };
    }
  }

  /**
   * Tool 2: search_projects
   * General keyword search across title, shortDescription, and description.
   */
  async searchProjects(args: { query: string; limit?: number }): Promise<ProjectToolResult> {
    const query = String(args?.query || '').trim();
    const limit = Math.min(Math.max(Number(args?.limit || 5), 1), 10);

    if (!query) {
      return {
        data: { count: 0, projects: [], message: 'Search query is required.' },
        evidence: [],
      };
    }

    try {
      const projects = await this.prisma.project.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { shortDescription: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { slug: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: limit,
        orderBy: [{ featured: 'desc' }, { displayOrder: 'asc' }],
        include: {
          technologies: {
            include: { technology: true },
          },
          categories: {
            include: { category: true },
          },
        },
      });

      const formatted = projects.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        award: p.award,
        githubUrl: p.githubUrl,
        liveDemoUrl: p.liveDemoUrl,
        technologies: p.technologies.map((t) => t.technology.name),
        categories: p.categories.map((c) => c.category.name),
      }));

      const evidence: EvidenceRecord[] = formatted.map((p) => ({
        recordType: 'PROJECT',
        id: p.id,
        title: p.title,
        sourceCategory: 'Project',
        content: p,
      }));

      return {
        data: {
          count: formatted.length,
          query,
          projects: formatted,
        },
        evidence,
      };
    } catch (err: any) {
      this.logger.error(`Error in searchProjects: ${err.message}`);
      return {
        data: { count: 0, projects: [], error: 'Failed to search projects.' },
        evidence: [],
      };
    }
  }

  /**
   * Tool 3: get_project_details
   * Retrieve full details of a specific published project by ID, slug, or title.
   */
  async getProjectDetails(args: { projectIdentifier: string }): Promise<ProjectToolResult> {
    const identifier = String(args?.projectIdentifier || '').trim();

    if (!identifier) {
      return {
        data: { error: 'projectIdentifier argument is required.' },
        evidence: [],
      };
    }

    try {
      const project = await this.prisma.project.findFirst({
        where: {
          status: 'PUBLISHED',
          OR: [
            { id: identifier.length === 36 ? identifier : undefined },
            { slug: { equals: identifier, mode: 'insensitive' } },
            { title: { contains: identifier, mode: 'insensitive' } },
          ].filter(Boolean) as any,
        },
        include: {
          technologies: {
            include: { technology: true },
          },
          categories: {
            include: { category: true },
          },
        },
      });

      if (!project) {
        return {
          data: {
            found: false,
            message: `No published project found matching "${identifier}".`,
          },
          evidence: [],
        };
      }

      const formatted = {
        id: project.id,
        title: project.title,
        slug: project.slug,
        shortDescription: project.shortDescription,
        description: project.description,
        award: project.award,
        githubUrl: project.githubUrl,
        liveDemoUrl: project.liveDemoUrl,
        videoUrl: project.videoUrl,
        caption: project.caption,
        technologies: project.technologies.map((t) => t.technology.name),
        categories: project.categories.map((c) => c.category.name),
      };

      const evidence: EvidenceRecord[] = [
        {
          recordType: 'PROJECT',
          id: project.id,
          title: project.title,
          sourceCategory: 'Project',
          content: formatted,
        },
      ];

      return {
        data: { found: true, project: formatted },
        evidence,
      };
    } catch (err: any) {
      this.logger.error(`Error in getProjectDetails: ${err.message}`);
      return {
        data: { error: 'Failed to retrieve project details.' },
        evidence: [],
      };
    }
  }
}

