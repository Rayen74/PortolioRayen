import { Injectable, Logger, Inject } from '@nestjs/common';
import { ToolDefinition, EvidenceRecord } from '../agent/agent.types';
import { ProjectToolsService } from './project-tools.service';
import { KnowledgeToolsService } from './knowledge-tools.service';

export interface ToolExecutionOutput {
  toolName: string;
  resultPayload: string; // JSON string for Ollama role: 'tool'
  evidence: EvidenceRecord[];
}

export const REGISTERED_TOOLS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'get_background_summary',
      description:
        "Retrieve Rayen Chaaben's consolidated background in a single call: public profile, education at ISIMS, technical skills overview, certifications, and alternance availability. Recommended for general background, biography, CV overview, or alternance inquiries.",
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_published_projects',
      description:
        'List all published portfolio projects with their titles, descriptions, technologies, categories, and links. Use this for general project questions such as "Tell me about Rayen\'s projects" or "What has Rayen built?".',
      parameters: {
        type: 'object',
        properties: {
          limit: {
            type: 'number',
            description: 'Maximum number of projects to return (default: 10, max: 20)',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'find_projects_by_technology',
      description:
        "Find published portfolio projects that explicitly document a requested technology (e.g. 'C#', 'Spring Boot', 'React', 'Python', 'Angular'). Applies strict matching. Returns empty if no project uses it.",
      parameters: {
        type: 'object',
        properties: {
          technology: {
            type: 'string',
            description: 'Name of the technology or framework to search for (e.g. C#, Spring Boot, Java, Angular)',
          },
          limit: {
            type: 'number',
            description: 'Maximum number of projects to return (default: 5)',
          },
        },
        required: ['technology'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_projects',
      description:
        'Search published projects by title, general topic, feature, or description keyword (e.g. "management", "solar", "harvest", "automation").',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Keyword, topic, or feature to search for',
          },
          limit: {
            type: 'number',
            description: 'Maximum number of results to return (default: 5)',
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_project_details',
      description: 'Retrieve full technical details of a specific published project by its ID, slug, or title.',
      parameters: {
        type: 'object',
        properties: {
          projectIdentifier: {
            type: 'string',
            description: 'Project ID, slug (e.g. yajoura), or project title',
          },
        },
        required: ['projectIdentifier'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_skills',
      description: "Retrieve Rayen's documented technical skills, programming languages, frameworks, and certifications.",
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Optional skill or technology keyword',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_experience',
      description: "Retrieve Rayen's professional experience, past internships, civic leadership, and alternance availability.",
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Optional query filter (e.g. alternance, internship)',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_education',
      description: "Retrieve Rayen's academic background, university degrees, and engineering studies at ISIMS Sfax.",
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_public_profile',
      description: "Retrieve Rayen Chaaben's public contact information, title, location, and professional summary.",
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_portfolio_knowledge',
      description:
        'Search approved portfolio knowledge documents for specific questions not directly covered by structured records.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Topic or keyword to search for',
          },
        },
        required: ['query'],
      },
    },
  },
];

@Injectable()
export class ToolRegistryService {
  private readonly logger = new Logger(ToolRegistryService.name);

  constructor(
    @Inject(ProjectToolsService) private readonly projectTools: ProjectToolsService,
    @Inject(KnowledgeToolsService) private readonly knowledgeTools: KnowledgeToolsService,
  ) {}

  getToolDefinitions(): ToolDefinition[] {
    return REGISTERED_TOOLS;
  }

  async executeTool(name: string, rawArgs: any): Promise<ToolExecutionOutput> {
    const startTime = Date.now();
    let parsedArgs: any = rawArgs;

    if (typeof rawArgs === 'string') {
      try {
        parsedArgs = JSON.parse(rawArgs);
      } catch {
        parsedArgs = {};
      }
    }

    this.logger.log(`[Tool Call] Executing tool "${name}" with args: ${JSON.stringify(parsedArgs)}`);

    let output: { data: any; evidence: EvidenceRecord[] };

    switch (name) {
      case 'get_background_summary':
        output = await this.knowledgeTools.getBackgroundSummary();
        break;

      case 'list_published_projects':
        output = await this.projectTools.listPublishedProjects(parsedArgs);
        break;

      case 'find_projects_by_technology':
        output = await this.projectTools.findProjectsByTechnology(parsedArgs);
        break;

      case 'search_projects':
        output = await this.projectTools.searchProjects(parsedArgs);
        break;

      case 'get_project_details':
        output = await this.projectTools.getProjectDetails(parsedArgs);
        break;

      case 'search_skills':
        output = await this.knowledgeTools.searchSkills(parsedArgs);
        break;

      case 'search_experience':
        output = await this.knowledgeTools.searchExperience(parsedArgs);
        break;

      case 'get_education':
        output = await this.knowledgeTools.getEducation(parsedArgs);
        break;

      case 'get_public_profile':
        output = await this.knowledgeTools.getPublicProfile();
        break;

      case 'search_portfolio_knowledge':
        output = await this.knowledgeTools.searchPortfolioKnowledge(parsedArgs);
        break;

      default:
        this.logger.warn(`Unknown tool called: "${name}"`);
        return {
          toolName: name,
          resultPayload: JSON.stringify({ error: `Tool "${name}" is not registered.` }),
          evidence: [],
        };
    }

    const duration = Date.now() - startTime;
    this.logger.log(
      `[Tool Done] "${name}" completed in ${duration}ms, returned ${output.evidence.length} evidence items.`,
    );

    return {
      toolName: name,
      resultPayload: JSON.stringify(output.data),
      evidence: output.evidence,
    };
  }
}

