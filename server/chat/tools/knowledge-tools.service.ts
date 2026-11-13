import { Injectable, Logger } from '@nestjs/common';
import { RAYEN_PROFILE, KNOWLEDGE_ITEMS, KnowledgeItem } from '../../../src/data/portfolioKnowledge';
import { EvidenceRecord } from '../agent/agent.types';

export interface KnowledgeToolResult {
  data: any;
  evidence: EvidenceRecord[];
}

@Injectable()
export class KnowledgeToolsService {
  private readonly logger = new Logger(KnowledgeToolsService.name);

  /**
   * Tool 0: get_background_summary
   * Consolidated summary of profile, education, skills, and experience in a single call.
   */
  async getBackgroundSummary(): Promise<KnowledgeToolResult> {
    const eduItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'education-isims');
    const skillsItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'tech-stack-skills');
    const certsItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'certifications');
    const alternanceItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'alternance-availability');
    const volunteeringItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'languages-volunteering');

    const evidence: EvidenceRecord[] = [
      {
        recordType: 'PROFILE',
        id: 'rayen-profile',
        title: 'Rayen Chaaben Profile',
        sourceCategory: 'Profile',
        content: {
          name: RAYEN_PROFILE.name,
          title: RAYEN_PROFILE.title,
          targetRole: RAYEN_PROFILE.targetRole,
          location: RAYEN_PROFILE.location,
          summary: RAYEN_PROFILE.summary,
        },
      },
    ];

    if (eduItem) {
      evidence.push({
        recordType: 'EDUCATION',
        id: eduItem.id,
        title: eduItem.title,
        sourceCategory: 'Education',
        content: eduItem.content,
      });
    }

    if (skillsItem) {
      evidence.push({
        recordType: 'SKILL',
        id: skillsItem.id,
        title: skillsItem.title,
        sourceCategory: 'Skills',
        content: skillsItem.content,
      });
    }

    if (alternanceItem) {
      evidence.push({
        recordType: 'EXPERIENCE',
        id: alternanceItem.id,
        title: alternanceItem.title,
        sourceCategory: 'Experience',
        content: alternanceItem.content,
      });
    }

    return {
      data: {
        profile: {
          name: RAYEN_PROFILE.name,
          title: RAYEN_PROFILE.title,
          targetRole: RAYEN_PROFILE.targetRole,
          location: RAYEN_PROFILE.location,
          email: RAYEN_PROFILE.email,
          linkedin: RAYEN_PROFILE.linkedin,
          github: RAYEN_PROFILE.github,
          portfolio: RAYEN_PROFILE.portfolio,
          summary: RAYEN_PROFILE.summary,
        },
        education: eduItem ? eduItem.content : 'Bachelor & Engineering in Computer Science at ISIMS Sfax.',
        technicalSkills: skillsItem ? skillsItem.content : 'Next.js, React, Node.js, Spring Boot, Python, AI/ML',
        certifications: certsItem ? certsItem.content : 'DeepLearning.AI, IBM, freeCodeCamp',
        alternanceAvailability: alternanceItem ? alternanceItem.content : 'Available for Alternance in Full-Stack & AI',
        languagesAndVolunteering: volunteeringItem ? volunteeringItem.content : undefined,
      },
      evidence,
    };
  }

  /**
   * Tool 4: search_skills
   */
  async searchSkills(args?: { query?: string; category?: string }): Promise<KnowledgeToolResult> {
    const query = String(args?.query || '').toLowerCase().trim();
    const skillsItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'tech-stack-skills');
    const certsItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'certifications');

    const evidence: EvidenceRecord[] = [];
    const matchedItems: any[] = [];

    if (skillsItem) {
      matchedItems.push({
        title: skillsItem.title,
        content: skillsItem.content,
      });
      evidence.push({
        recordType: 'SKILL',
        id: skillsItem.id,
        title: skillsItem.title,
        sourceCategory: 'Skills',
        content: skillsItem.content,
      });
    }

    if (certsItem && (!query || query.includes('certif') || query.includes('agentic') || query.includes('ai'))) {
      matchedItems.push({
        title: certsItem.title,
        content: certsItem.content,
      });
      evidence.push({
        recordType: 'SKILL',
        id: certsItem.id,
        title: certsItem.title,
        sourceCategory: 'Certifications',
        content: certsItem.content,
      });
    }

    return {
      data: {
        skillsOverview: matchedItems,
      },
      evidence,
    };
  }

  /**
   * Tool 5: search_experience
   */
  async searchExperience(args?: { query?: string }): Promise<KnowledgeToolResult> {
    const alternanceItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'alternance-availability');
    const volunteeringItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'languages-volunteering');

    const evidence: EvidenceRecord[] = [];
    const items: any[] = [];

    if (alternanceItem) {
      items.push({ title: alternanceItem.title, content: alternanceItem.content });
      evidence.push({
        recordType: 'EXPERIENCE',
        id: alternanceItem.id,
        title: alternanceItem.title,
        sourceCategory: 'Experience',
        content: alternanceItem.content,
      });
    }

    if (volunteeringItem) {
      items.push({ title: volunteeringItem.title, content: volunteeringItem.content });
      evidence.push({
        recordType: 'EXPERIENCE',
        id: volunteeringItem.id,
        title: volunteeringItem.title,
        sourceCategory: 'Volunteering',
        content: volunteeringItem.content,
      });
    }

    return {
      data: { experience: items },
      evidence,
    };
  }

  /**
   * Tool 6: get_education
   */
  async getEducation(args?: { query?: string }): Promise<KnowledgeToolResult> {
    const eduItem = KNOWLEDGE_ITEMS.find((k) => k.id === 'education-isims');
    const evidence: EvidenceRecord[] = [];

    if (eduItem) {
      evidence.push({
        recordType: 'EDUCATION',
        id: eduItem.id,
        title: eduItem.title,
        sourceCategory: 'Education',
        content: eduItem.content,
      });
    }

    return {
      data: {
        education: eduItem ? eduItem.content : 'Engineering Degree in Computer Science at ISIMS Sfax.',
      },
      evidence,
    };
  }

  /**
   * Tool 7: get_public_profile
   */
  async getPublicProfile(): Promise<KnowledgeToolResult> {
    const profile = {
      name: RAYEN_PROFILE.name,
      title: RAYEN_PROFILE.title,
      targetRole: RAYEN_PROFILE.targetRole,
      location: RAYEN_PROFILE.location,
      phone: RAYEN_PROFILE.phone,
      email: RAYEN_PROFILE.email,
      linkedin: RAYEN_PROFILE.linkedin,
      github: RAYEN_PROFILE.github,
      portfolio: RAYEN_PROFILE.portfolio,
      summary: RAYEN_PROFILE.summary,
    };

    const evidence: EvidenceRecord[] = [
      {
        recordType: 'PROFILE',
        id: 'rayen-profile',
        title: 'Rayen Chaaben Profile',
        sourceCategory: 'Profile',
        content: profile,
      },
    ];

    return {
      data: { profile },
      evidence,
    };
  }

  /**
   * Tool 8: search_portfolio_knowledge
   */
  async searchPortfolioKnowledge(args: {
    query: string;
    category?: string;
    limit?: number;
  }): Promise<KnowledgeToolResult> {
    const query = String(args?.query || '').toLowerCase().trim();
    const limit = Math.min(Math.max(Number(args?.limit || 3), 1), 5);

    if (!query) {
      return {
        data: { results: [], message: 'Query is required' },
        evidence: [],
      };
    }

    const filtered = KNOWLEDGE_ITEMS.filter((item) => {
      if (args?.category && item.category !== args.category) {
        return false;
      }
      const text = `${item.title} ${item.keywords.join(' ')} ${item.content}`.toLowerCase();
      return text.includes(query) || item.keywords.some((kw) => query.includes(kw));
    }).slice(0, limit);

    const evidence: EvidenceRecord[] = filtered.map((item) => ({
      recordType: 'KNOWLEDGE',
      id: item.id,
      title: item.title,
      sourceCategory: 'Knowledge',
      content: item.content,
    }));

    return {
      data: {
        count: filtered.length,
        results: filtered.map((f) => ({ title: f.title, content: f.content })),
      },
      evidence,
    };
  }
}

