export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, any>;
      required?: string[];
    };
  };
}

export interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments: Record<string, any> | string;
  };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content?: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export type EvidenceRecordType =
  | 'PROJECT'
  | 'SKILL'
  | 'EXPERIENCE'
  | 'EDUCATION'
  | 'PROFILE'
  | 'KNOWLEDGE';

export interface EvidenceRecord {
  recordType: EvidenceRecordType;
  id: string;
  title: string;
  sourceCategory: string;
  content: any;
  matchEvidence?: {
    field: string;
    value: string;
  };
}

export interface AgentExecutionState {
  messages: ChatMessage[];
  evidenceLedger: EvidenceRecord[];
  iteration: number;
  maxIterations: number;
  finalAnswer?: string;
  isCompleted: boolean;
  error?: string;
}

