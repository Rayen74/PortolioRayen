import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ProjectToolsService } from './project-tools.service';
import { ToolRegistryService } from './tool.registry';

function createMockPrisma(overrides: {
  findMany?: (args?: any) => Promise<any[]>;
  findFirst?: (args?: any) => Promise<any | null>;
} = {}) {
  return {
    project: {
      findMany: overrides.findMany ?? (async () => []),
      findFirst: overrides.findFirst ?? (async () => null),
    },
  } as any;
}

const SAMPLE_PROJECTS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'Yajoura — Advanced Project Management Platform',
    slug: 'yajoura',
    shortDescription: 'Jira-inspired collaborative tool',
    description: 'Full-stack Kanban and sprint telemetry platform.',
    award: null,
    githubUrl: null,
    liveDemoUrl: null,
    videoUrl: null,
    caption: 'Kanban Dashboard',
    status: 'PUBLISHED',
    featured: true,
    displayOrder: 1,
    technologies: [
      { technology: { name: 'React' } },
      { technology: { name: 'Node.js' } },
      { technology: { name: 'PostgreSQL' } },
    ],
    categories: [{ category: { name: 'Full-Stack Platform' } }],
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    title: 'OliveRAR — Intelligent Olive Harvest Management System',
    slug: 'oliverar',
    shortDescription: 'Enterprise Agritech platform',
    description: 'Spring Boot and Angular orchard logistics system.',
    award: null,
    githubUrl: 'https://github.com/Rayen74/OliveRAR',
    liveDemoUrl: null,
    videoUrl: null,
    caption: 'Orchard Logistics',
    status: 'PUBLISHED',
    featured: true,
    displayOrder: 2,
    technologies: [
      { technology: { name: 'Spring Boot' } },
      { technology: { name: 'Angular' } },
      { technology: { name: 'MongoDB' } },
    ],
    categories: [{ category: { name: 'Enterprise AgriTech' } }],
  },
];

describe('ProjectToolsService', () => {
  describe('listPublishedProjects', () => {
    it('returns published projects and evidence records', async () => {
      const prisma = createMockPrisma({
        findMany: async (args) => {
          assert.equal(args.where.status, 'PUBLISHED');
          assert.equal(args.take, 10);
          return SAMPLE_PROJECTS;
        },
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.listPublishedProjects();

      assert.equal(result.data.count, 2);
      assert.equal(result.data.projects.length, 2);
      assert.equal(result.evidence.length, 2);
      assert.equal(result.evidence[0].recordType, 'PROJECT');
    });

    it('handles empty published projects list', async () => {
      const service = new ProjectToolsService(createMockPrisma());
      const result = await service.listPublishedProjects({ limit: 5 });

      assert.equal(result.data.count, 0);
      assert.deepEqual(result.data.projects, []);
      assert.deepEqual(result.evidence, []);
    });

    it('handles database errors gracefully without inventing data', async () => {
      const prisma = createMockPrisma({
        findMany: async () => {
          throw new Error('Connection refused');
        },
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.listPublishedProjects();

      assert.equal(result.data.count, 0);
      assert.equal(result.data.error, 'Database retrieval error occurred.');
      assert.deepEqual(result.evidence, []);
    });
  });

  describe('findProjectsByTechnology', () => {
    it('returns only strictly matching projects (React)', async () => {
      const prisma = createMockPrisma({
        findMany: async () => SAMPLE_PROJECTS,
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.findProjectsByTechnology({ technology: 'React' });

      assert.equal(result.data.count, 1);
      assert.equal(result.data.projects[0].slug, 'yajoura');
      assert.equal(result.evidence.length, 1);
    });

    it('returns 0 projects for C# and never substitutes unrelated projects', async () => {
      const prisma = createMockPrisma({
        findMany: async () => SAMPLE_PROJECTS,
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.findProjectsByTechnology({ technology: 'C#' });

      assert.equal(result.data.count, 0);
      assert.deepEqual(result.data.projects, []);
      assert.deepEqual(result.evidence, []);
    });

    it('returns 0 when technology argument is empty', async () => {
      const service = new ProjectToolsService(createMockPrisma());
      const result = await service.findProjectsByTechnology({ technology: '   ' });

      assert.equal(result.data.count, 0);
      assert.equal(result.data.message, 'Technology argument is required.');
    });

    it('handles database errors gracefully', async () => {
      const prisma = createMockPrisma({
        findMany: async () => {
          throw new Error('DB timeout');
        },
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.findProjectsByTechnology({ technology: 'React' });

      assert.equal(result.data.count, 0);
      assert.equal(result.data.error, 'Database retrieval error occurred.');
      assert.deepEqual(result.evidence, []);
    });
  });

  describe('searchProjects', () => {
    it('returns matching projects for keyword query', async () => {
      const prisma = createMockPrisma({
        findMany: async () => [SAMPLE_PROJECTS[1]],
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.searchProjects({ query: 'olive' });

      assert.equal(result.data.count, 1);
      assert.equal(result.data.projects[0].slug, 'oliverar');
      assert.equal(result.evidence.length, 1);
    });

    it('returns empty for blank query', async () => {
      const service = new ProjectToolsService(createMockPrisma());
      const result = await service.searchProjects({ query: '' });

      assert.equal(result.data.count, 0);
      assert.equal(result.data.message, 'Search query is required.');
    });

    it('handles database errors gracefully', async () => {
      const prisma = createMockPrisma({
        findMany: async () => {
          throw new Error('DB error');
        },
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.searchProjects({ query: 'olive' });

      assert.equal(result.data.count, 0);
      assert.equal(result.data.error, 'Failed to search projects.');
    });
  });

  describe('getProjectDetails', () => {
    it('returns project details when found', async () => {
      const prisma = createMockPrisma({
        findFirst: async () => SAMPLE_PROJECTS[0],
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.getProjectDetails({ projectIdentifier: 'yajoura' });

      assert.equal(result.data.found, true);
      assert.equal(result.data.project.slug, 'yajoura');
      assert.equal(result.evidence.length, 1);
    });

    it('returns found: false when project is not found', async () => {
      const service = new ProjectToolsService(createMockPrisma());
      const result = await service.getProjectDetails({ projectIdentifier: 'nonexistent' });

      assert.equal(result.data.found, false);
      assert.deepEqual(result.evidence, []);
    });

    it('handles database errors gracefully', async () => {
      const prisma = createMockPrisma({
        findFirst: async () => {
          throw new Error('DB error');
        },
      });
      const service = new ProjectToolsService(prisma);
      const result = await service.getProjectDetails({ projectIdentifier: 'yajoura' });

      assert.equal(result.data.error, 'Failed to retrieve project details.');
      assert.deepEqual(result.evidence, []);
    });
  });

  describe('ToolRegistryService', () => {
    it('registers and dispatches list_published_projects', async () => {
      const prisma = createMockPrisma({
        findMany: async () => SAMPLE_PROJECTS,
      });
      const projectTools = new ProjectToolsService(prisma);
      const knowledgeTools = {} as any;
      const registry = new ToolRegistryService(projectTools, knowledgeTools);

      const defs = registry.getToolDefinitions();
      assert.ok(defs.some((t) => t.function.name === 'list_published_projects'));

      const output = await registry.executeTool('list_published_projects', { limit: 2 });
      const parsed = JSON.parse(output.resultPayload);
      assert.equal(parsed.count, 2);
      assert.equal(output.evidence.length, 2);
    });
  });
});
