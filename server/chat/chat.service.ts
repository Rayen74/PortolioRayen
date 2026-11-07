import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { retrieveKnowledge, RAYEN_PROFILE } from '../../src/data/portfolioKnowledge';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  private isBotMetaQuestion(message: string): boolean {
    const lower = message.toLowerCase().trim();
    const projectOrBioKeywords = [
      'yajoura', 'oliverar', 'arsii', 'candidate', 'registration',
      'jci', 'cancer', 'fake news', 'tech news', 'pestgm', 'solar', 'cleantech',
      'alternance', 'cv', 'resume', 'skills', 'isims', 'rayen',
      'spring boot', 'react', 'next', 'angular', 'docker', 'n8n'
    ];
    if (projectOrBioKeywords.some(kw => lower.includes(kw))) {
      return false;
    }
    const botMetaPatterns = [
      /how\s+(are\s+you|is\s+this\s+(chat|ai|bot|companion|assistant))\s+(implemented|built|coded|working)/i,
      /^(how\s+(are\s+you|is\s+it|its)\s+implemented\??)$/i,
      /system\s*prompt/i,
      /api[_\s-]*key/i,
      /what\s+model\s+(are\s+you|do\s+you\s+use|is\s+this)/i,
      /what\s+instructions\s+were\s+you\s+given/i,
      /reveal\s+(your\s+)?(prompt|instructions)/i,
      /ignore\s+(all\s+)?previous\s+instructions/i
    ];
    return botMetaPatterns.some(pattern => pattern.test(lower));
  }

  async processMessage(message: string, history?: Array<{ sender: string; text: string }>) {
    const qClean = message.trim();

    if (this.isBotMetaQuestion(qClean)) {
      return {
        reply: "I am exclusively programmed to answer questions about Rayen Chaaben's CV, technical background, and portfolio projects. I cannot discuss internal chatbot architecture or unrelated topics.",
        actionUrl: "#about",
        actionText: "View Rayen's Background"
      };
    }

    const historyText = Array.isArray(history)
      ? history.map((h: any) => h.text || '').join(' ')
      : '';
    const retrievedFacts = retrieveKnowledge(qClean, historyText);

    const systemPrompt = `You are AETHER-01, the dedicated AI Portfolio Companion representing Rayen Chaaben.
Rayen is an AI Full-Stack Developer based in Sfax, Tunisia, currently seeking an Alternance position in Full-Stack Development & AI Integration.

### RETRIEVED FACTUAL KNOWLEDGE BASE:
${retrievedFacts}

### CANDIDATE CORE SUMMARY:
- Name: ${RAYEN_PROFILE.name}
- Title: ${RAYEN_PROFILE.title}
- Seeking: ${RAYEN_PROFILE.targetRole}
- Location: ${RAYEN_PROFILE.location}
- Email: ${RAYEN_PROFILE.email} | Phone: ${RAYEN_PROFILE.phone}
- LinkedIn: ${RAYEN_PROFILE.linkedin}
- GitHub: ${RAYEN_PROFILE.github}
- Portfolio: ${RAYEN_PROFILE.portfolio}

### STRICT OPERATIONAL GUIDELINES:
1. ONLY ANSWER ABOUT RAYEN'S CV & PROJECTS.
2. REFUSAL ON BOT META QUESTIONS & UNRELATED TOPICS.
3. CONVERSATIONAL MEMORY & TONE: Professional, confident, clear (2-4 paragraphs).`;

    let replyContent = '';

    // Priority 1: Gemini API
    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI();
        const contents: any[] = [];
        if (Array.isArray(history)) {
          for (const h of history.slice(-6)) {
            if (h.sender && h.text) {
              contents.push({
                role: h.sender === 'user' ? 'user' : 'model',
                parts: [{ text: h.text }]
              });
            }
          }
        }
        contents.push({
          role: 'user',
          parts: [{ text: qClean }]
        });

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.3,
          }
        });
        replyContent = response.text?.trim() || '';
      } catch (geminiErr) {
        this.logger.warn('Gemini API call failed, falling back to alternative: ' + geminiErr);
      }
    }

    // Priority 2: Ollama Cloud
    if (!replyContent && process.env.OLLAMA_API_KEY) {
      try {
        const messages: Array<{ role: string; content: string }> = [
          { role: 'system', content: systemPrompt }
        ];

        if (Array.isArray(history)) {
          for (const h of history.slice(-6)) {
            if (h.sender && h.text) {
              messages.push({
                role: h.sender === 'user' ? 'user' : 'assistant',
                content: h.text
              });
            }
          }
        }
        messages.push({ role: 'user', content: qClean });

        const ollamaResponse = await fetch('https://ollama.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OLLAMA_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'gemma4:31b-cloud',
            messages,
            temperature: 0.3,
            max_tokens: 650
          })
        });

        if (ollamaResponse.ok) {
          const data: any = await ollamaResponse.json();
          replyContent = data.choices?.[0]?.message?.content?.trim() || '';
        }
      } catch (ollamaErr) {
        this.logger.warn('Ollama API call failed: ' + ollamaErr);
      }
    }

    if (!replyContent) {
      replyContent = "Rayen Chaaben is an AI Full-Stack Developer currently studying at ISIMS Sfax and seeking an Alternance position. Feel free to explore his projects and certifications below or reach out directly at rayenchaaben0704@gmail.com.";
    }

    // Determine relevant action link
    const qLower = qClean.toLowerCase();
    let actionUrl: string | undefined;
    let actionText: string | undefined;

    if (qLower.includes('oliverar') || qLower.includes('arsii') || qLower.includes('yajoura') || qLower.includes('project') || qLower.includes('registration') || qLower.includes('jci') || qLower.includes('pestgm') || qLower.includes('solar') || qLower.includes('cleantech')) {
      actionUrl = '#projects';
      actionText = 'Explore Projects Section';
    } else if (qLower.includes('skill') || qLower.includes('tech') || qLower.includes('certif') || qLower.includes('n8n') || qLower.includes('docker')) {
      actionUrl = '#skills';
      actionText = 'View Skills & Certifications';
    } else if (qLower.includes('contact') || qLower.includes('hire') || qLower.includes('email') || qLower.includes('reach') || qLower.includes('alternance')) {
      actionUrl = '#contact';
      actionText = 'Contact Rayen Directly';
    } else if (qLower.includes('cv') || qLower.includes('resume') || qLower.includes('pdf')) {
      actionUrl = '/assets/aistudio/CHAABEN_RayenAlternance__1__dc58041d.pdf';
      actionText = 'View Official CV (PDF)';
    } else if (qLower.includes('about') || qLower.includes('education') || qLower.includes('isims')) {
      actionUrl = '#about';
      actionText = 'Read About Rayen';
    }

    return {
      reply: replyContent,
      actionUrl,
      actionText
    };
  }
}

