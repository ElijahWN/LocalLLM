export interface ToolCall {
  function: {
    name: string;
    arguments: Record<string, any>;
  };
}

export interface SearchSource {
  title: string;
  url: string;
  content: string;
}

export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  content: string;
  icon?: string;
}

export type MessageBlock = 
  | { type: 'text'; content: string }
  | { type: 'think'; content: string; timeMs?: number }
  | { type: 'tool_call'; name: string; args: any; resultText?: string; uiData?: any };

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  images?: string[];
  attachedFiles?: { name: string; text: string }[];
  blocks?: MessageBlock[];
  tool_calls?: ToolCall[];
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface OllamaModelProps {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details: {
    format: string;
    family: string;
    families: string[] | null;
    parameter_size: string;
    quantization_level: string;
  };
}

export type ViewState = 
  | { type: 'chat' }
  | { type: 'manage_skills' }
  | { type: 'edit_skill'; skillId?: string }
  | { type: 'view_skill'; skillId: string }
  | { type: 'chat_lookup' };

export interface ToolPermissionRequest {
  type: 'create_skill' | 'update_skill';
  args: any;
  resolve: (approved: boolean) => void;
}
