import { Injectable } from '@nestjs/common';
import { EvidenceRecord } from '../agent/agent.types';

export interface SourceAttributionResult {
  actionUrl?: string;
  actionText?: string;
  sources?: string[];
}

@Injectable()
export class SourceAttributionService {
  buildAttribution(
    evidenceLedger: EvidenceRecord[],
    userMessage: string,
    assistantReply: string,
  ): SourceAttributionResult {
    const sourcesSet = new Set<string>();
    const lowerMessage = userMessage.toLowerCase();
    const lowerReply = assistantReply.toLowerCase();

    let actionUrl: string | undefined;
    let actionText: string | undefined;

    // 1. Process Project Evidence
    const projectRecords = evidenceLedger.filter((e) => e.recordType === 'PROJECT');
    if (projectRecords.length > 0) {
      for (const pr of projectRecords) {
        sourcesSet.add(`Project: ${pr.title}`);
        if (pr.content?.githubUrl) {
          sourcesSet.add(`GitHub: ${pr.title}`);
        }
      }
      actionUrl = '#projects';
      actionText = 'Explore Projects Section';
    }

    // 2. Process Knowledge / Profile / Skill / Education Evidence
    const otherRecords = evidenceLedger.filter((e) => e.recordType !== 'PROJECT');
    for (const rec of otherRecords) {
      sourcesSet.add(rec.title);
    }

    // 3. Determine targeted action URL
    if (
      lowerMessage.includes('cv') ||
      lowerMessage.includes('resume') ||
      lowerMessage.includes('pdf') ||
      lowerMessage.includes('download')
    ) {
      actionUrl = '/assets/aistudio/CHAABEN_RayenAlternance__1__dc58041d.pdf';
      actionText = 'View Official CV (PDF)';
    } else if (
      lowerMessage.includes('contact') ||
      lowerMessage.includes('hire') ||
      lowerMessage.includes('email') ||
      lowerMessage.includes('reach') ||
      lowerMessage.includes('alternance')
    ) {
      actionUrl = '#contact';
      actionText = 'Contact Rayen Directly';
    } else if (
      lowerMessage.includes('skill') ||
      lowerMessage.includes('tech') ||
      lowerMessage.includes('certif') ||
      lowerMessage.includes('docker') ||
      lowerMessage.includes('n8n')
    ) {
      actionUrl = '#skills';
      actionText = 'View Skills & Certifications';
    } else if (
      lowerMessage.includes('about') ||
      lowerMessage.includes('education') ||
      lowerMessage.includes('isims') ||
      lowerMessage.includes('university')
    ) {
      actionUrl = '#about';
      actionText = 'Read About Rayen';
    }

    // If an actionUrl wasn't set yet and we have skills evidence
    if (!actionUrl && evidenceLedger.some((e) => e.recordType === 'SKILL')) {
      actionUrl = '#skills';
      actionText = 'View Skills & Certifications';
    }

    const sources = Array.from(sourcesSet);

    return {
      actionUrl,
      actionText,
      sources: sources.length > 0 ? sources : undefined,
    };
  }
}

