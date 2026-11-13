export interface NormalizedTech {
  canonicalName: string;
  aliases: string[];
}

export const KNOWN_TECH_MAP: Record<string, NormalizedTech> = {
  'c#': {
    canonicalName: 'C#',
    aliases: ['c#', 'csharp', 'c sharp'],
  },
  'csharp': {
    canonicalName: 'C#',
    aliases: ['c#', 'csharp', 'c sharp'],
  },
  'c sharp': {
    canonicalName: 'C#',
    aliases: ['c#', 'csharp', 'c sharp'],
  },
  'c++': {
    canonicalName: 'C++',
    aliases: ['c++', 'cpp'],
  },
  'cpp': {
    canonicalName: 'C++',
    aliases: ['c++', 'cpp'],
  },
  'c': {
    canonicalName: 'C',
    aliases: ['c'],
  },
  'java': {
    canonicalName: 'Java',
    aliases: ['java'],
  },
  'javascript': {
    canonicalName: 'JavaScript',
    aliases: ['javascript', 'js'],
  },
  'js': {
    canonicalName: 'JavaScript',
    aliases: ['javascript', 'js'],
  },
  'typescript': {
    canonicalName: 'TypeScript',
    aliases: ['typescript', 'ts'],
  },
  'ts': {
    canonicalName: 'TypeScript',
    aliases: ['typescript', 'ts'],
  },
  'python': {
    canonicalName: 'Python',
    aliases: ['python', 'py'],
  },
  'py': {
    canonicalName: 'Python',
    aliases: ['python', 'py'],
  },
  'spring boot': {
    canonicalName: 'Spring Boot',
    aliases: ['spring boot', 'springboot'],
  },
  'springboot': {
    canonicalName: 'Spring Boot',
    aliases: ['spring boot', 'springboot'],
  },
  'react': {
    canonicalName: 'React',
    aliases: ['react', 'react.js', 'reactjs'],
  },
  'react native': {
    canonicalName: 'React Native',
    aliases: ['react native'],
  },
  'angular': {
    canonicalName: 'Angular',
    aliases: ['angular'],
  },
  'node': {
    canonicalName: 'Node.js',
    aliases: ['node', 'nodejs', 'node.js'],
  },
  'nodejs': {
    canonicalName: 'Node.js',
    aliases: ['node', 'nodejs', 'node.js'],
  },
  'node.js': {
    canonicalName: 'Node.js',
    aliases: ['node', 'nodejs', 'node.js'],
  },
  'php': {
    canonicalName: 'PHP',
    aliases: ['php'],
  },
  'n8n': {
    canonicalName: 'n8n',
    aliases: ['n8n'],
  },
  'docker': {
    canonicalName: 'Docker',
    aliases: ['docker'],
  },
  'postgresql': {
    canonicalName: 'PostgreSQL',
    aliases: ['postgresql', 'postgres'],
  },
  'mongodb': {
    canonicalName: 'MongoDB',
    aliases: ['mongodb', 'mongo'],
  },
  'prisma': {
    canonicalName: 'Prisma',
    aliases: ['prisma', 'prisma orm'],
  },
  '.net': {
    canonicalName: '.NET',
    aliases: ['.net', 'dotnet'],
  },
  'asp.net': {
    canonicalName: 'ASP.NET',
    aliases: ['asp.net', 'aspnet'],
  },
};

export class StrictTechnologyMatcher {
  /**
   * Normalizes a technology input string into its canonical representation and search aliases.
   */
  static normalize(raw: string): NormalizedTech {
    const clean = raw.trim().toLowerCase();
    if (KNOWN_TECH_MAP[clean]) {
      return KNOWN_TECH_MAP[clean];
    }
    // Default fallback: single canonical form
    return {
      canonicalName: raw.trim(),
      aliases: [clean],
    };
  }

  /**
   * Strictly verifies whether a project provides documented evidence for the requested technology.
   */
  static verifyEvidence(
    project: {
      technologies?: Array<{ technology?: { name?: string }; name?: string } | string>;
      shortDescription?: string;
      description?: string;
    },
    normalized: NormalizedTech,
  ): { matched: boolean; matchedValue?: string; field?: string } {
    const aliases = normalized.aliases.map((a) => a.toLowerCase());

    // 1. Structured Project Technology Metadata (Primary Source of Truth)
    if (Array.isArray(project.technologies)) {
      for (const item of project.technologies) {
        let techName = '';
        if (typeof item === 'string') {
          techName = item;
        } else if (item && typeof item === 'object') {
          techName = (item as any).technology?.name || (item as any).name || '';
        }

        const lowerName = techName.toLowerCase().trim();
        for (const alias of aliases) {
          if (this.isExactTechMatch(lowerName, alias)) {
            return {
              matched: true,
              matchedValue: techName,
              field: 'technologies',
            };
          }
        }
      }
    }

    // 2. Explicit Project Documentation (Secondary check - strictly whole word boundary)
    const descText = `${project.shortDescription || ''} ${project.description || ''}`;
    for (const alias of aliases) {
      if (this.matchesWordBoundary(descText, alias)) {
        return {
          matched: true,
          matchedValue: normalized.canonicalName,
          field: 'description',
        };
      }
    }

    return { matched: false };
  }

  private static isExactTechMatch(target: string, alias: string): boolean {
    if (target === alias) return true;
    if (alias === 'c#' && (target === 'c#' || target === 'csharp' || target === 'c sharp')) return true;
    if (alias === 'c++' && (target === 'c++' || target === 'cpp')) return true;
    if (alias === 'c' && target === 'c') return true;
    if (alias === 'java' && target === 'java') return true; // Never match javascript
    return false;
  }

  private static matchesWordBoundary(text: string, alias: string): boolean {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9#+])${escaped}([^a-zA-Z0-9#+]|$)`, 'i');
    return regex.test(text);
  }
}

