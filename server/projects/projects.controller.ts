import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProjectStatus } from '@prisma/client';
import { ProjectsService } from './projects.service';
import { AdminAuthGuard } from '../auth/guards/admin-auth.guard';
import {
  CreateProjectDto,
  UpdateProjectDto,
  UpdateStatusDto,
  ReorderProjectsDto,
} from './dto/project.dto';

// --- 1. PUBLIC PROJECTS CONTROLLER ---
@ApiTags('Projects')
@Controller('api')
export class ProjectsController {
  constructor(
    @Inject(ProjectsService) private readonly projectsService: ProjectsService,
  ) {}

  @Get('projects')
  @ApiOperation({ summary: 'Get all published projects (Public)' })
  getPublishedProjects() {
    return this.projectsService.findPublishedProjects();
  }

  @Get('projects/:slug')
  @ApiOperation({ summary: 'Get published project by slug (Public)' })
  getPublishedBySlug(@Param('slug') slug: string) {
    return this.projectsService.findPublishedBySlug(slug);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all categories (Public)' })
  getCategories() {
    return this.projectsService.getCategories();
  }

  @Get('technologies')
  @ApiOperation({ summary: 'Get all technologies (Public)' })
  getTechnologies() {
    return this.projectsService.getTechnologies();
  }
}

// --- 2. ADMIN PROJECTS CONTROLLER ---
@ApiTags('Admin Projects')
@Controller('api/admin')
@UseGuards(AdminAuthGuard)
export class AdminProjectsController {
  constructor(
    @Inject(ProjectsService) private readonly projectsService: ProjectsService,
  ) {}

  @Get('dashboard/stats')
  @ApiOperation({ summary: 'Get dashboard statistics and metrics' })
  getStats() {
    return this.projectsService.getDashboardStats();
  }

  @Get('projects')
  @ApiOperation({ summary: 'Get all projects (Draft, Published, Archived)' })
  getAllProjects(
    @Query('status') status?: ProjectStatus,
    @Query('search') search?: string,
  ) {
    return this.projectsService.findAllForAdmin(status, search);
  }

  @Post('projects')
  @ApiOperation({ summary: 'Create a new project' })
  createProject(@Body() dto: CreateProjectDto) {
    return this.projectsService.create(dto);
  }

  @Patch('projects/reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder project display orders' })
  reorderProjects(@Body() dto: ReorderProjectsDto) {
    return this.projectsService.reorder(dto);
  }

  @Patch('projects/:id/status')
  @ApiOperation({ summary: 'Update project status (DRAFT, PUBLISHED, ARCHIVED)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.projectsService.updateStatus(id, dto.status);
  }

  @Patch('projects/:id')
  @ApiOperation({ summary: 'Update project content and metadata' })
  updateProject(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(id, dto);
  }

  @Delete('projects/:id')
  @ApiOperation({ summary: 'Delete a project' })
  deleteProject(@Param('id') id: string) {
    return this.projectsService.delete(id);
  }
}
