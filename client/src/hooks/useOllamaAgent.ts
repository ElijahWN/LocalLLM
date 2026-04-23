import { useState, useRef } from 'react';
import { ChatMessage, ChatSession, MessageBlock, ToolPermissionRequest, AgentSkill } from '../types';

const API_BASE = 'http://localhost:5105/api';

const OLLAMA_TOOLS = [
  {
    type: "function",
    function: {
      name: "search_web",
      description: "Search the web using SearXNG for real-time information",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"]
      }
    }
  },
  {
    type: "function",
    function: {
        name: "read_skills",
        description: "Read all available local agent skills from the .agents directory.",
        parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function",
    function: {
        name: "create_skill",
        description: "Create a new agent skill. Requires user permission.",
        parameters: {
          type: "object",
          properties: {
             name: { type: "string" },
             description: { type: "string" },
             content: { type: "string" }
          },
          required: ["name", "description", "content"]
        }
    }
  },
  {
    type: "function",
    function: {
        name: "update_skill",
        description: "Update an existing agent skill by ID. Requires user permission.",
        parameters: {
          type: "object",
          properties: {
             id: { type: "string" },
             name: { type: "string" },
             description: { type: "string" },
             content: { type: "string" }
          },
          required: ["id", "content"]
        }
    }
  }
];

export const useOllamaAgent = (
  selectedModel: string,
  updateSession: (updater: (s: ChatSession) => ChatSession) => void,
  enabledTools: string[],
  addSkill?: (s: Omit<AgentSkill, 'id'>) => void,
  updateSkill?: (id: string, updates: Partial<AgentSkill>) => void
) => {
  const [streamingMsg, setStreamingMsg] = useState<ChatMessage | undefined>();
  const [isGenerating, setIsGenerating] = useState(false);
  const [permissionReq, setPermissionReq] = useState<ToolPermissionRequest | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
  };

  const executeTools = async (toolCalls: any[], currentStreamMsg: ChatMessage) => {
    const results: ChatMessage[] = [];
    const localBlocks: MessageBlock[] = currentStreamMsg.blocks ? [...currentStreamMsg.blocks] : [];

    for (const call of toolCalls) {
      const name = call.function.name;
      const args = typeof call.function.arguments === 'string' 
          ? JSON.parse(call.function.arguments) 
          : call.function.arguments;

      let toolResText = "";
      let uiData: any = null;

      if (name === 'search_web') {
        try {
           const r = await fetch(`${API_BASE}/tools/search?q=${encodeURIComponent(args.query)}`);
           const data = await r.json();
           
           if (data.results && data.results.length > 0) {
              const str = data.results.slice(0, 5).map((x:any) => `[Title: ${x.title}] (URL: ${x.url})\nContent: ${x.content}`).join('\n\n');
              toolResText = `Search results for "${args.query}":\n` + str;
              uiData = data.results.slice(0,5).map((x:any) => {
                 let domain = '';
                 try { domain = new URL(x.url).hostname; } catch(e){}
                 return { 
                    title: x.title, 
                    url: x.url, 
                    content: x.content,
                    favicon: domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : ''
                 };
              });
           } else {
              toolResText = `No web results found for "${args.query}"`;
           }
        } catch (e) {
           toolResText = "Search failed.";
        }
      } 
      else if (name === 'read_skills') {
         const localRaw = localStorage.getItem('localllm-skills');
         if (localRaw) {
            try {
               const parsed = JSON.parse(localRaw);
               if (parsed.length > 0) {
                  toolResText = parsed.map((s:any) => `SKILL: ${s.name}\n${s.description}\n\n${s.content}`).join('\n\n---\n\n');
               } else {
                  toolResText = "No local skills found.";
               }
            } catch(e) {
               toolResText = "Error parsing local skills.";
            }
         } else {
            toolResText = "No local skills found.";
         }
      }
      else if (name === 'create_skill' || name === 'update_skill') {
         const approved = await new Promise<boolean>((resolve) => {
             setPermissionReq({ type: name as any, args, resolve });
         });
         setPermissionReq(null);

         if (approved) {
             if (name === 'create_skill') {
                 addSkill?.({ name: args.name, description: args.description, content: args.content, icon: 'Cpu' });
                 toolResText = "Successfully created skill.";
             } else {
                 updateSkill?.(args.id, { name: args.name, description: args.description, content: args.content });
                 toolResText = "Successfully updated skill.";
             }
         } else {
             toolResText = "User denied permission to modify skills.";
         }
      }

      results.push({
        role: 'tool',
        content: toolResText
      });

      localBlocks.push({
         type: 'tool_call',
         name: name,
         args: args,
         resultText: toolResText,
         uiData
      });
      
      // Update UI progressively
      setStreamingMsg({ ...currentStreamMsg, blocks: localBlocks, tool_calls: undefined });
    }

    return { results, localBlocks };
  };

  const recursiveAgentStream = async (contextMessages: ChatMessage[], currentStreamMsg: ChatMessage): Promise<void> => {
    try {
      const activeTools = OLLAMA_TOOLS.filter(t => enabledTools.includes(t.function.name));
      
      const response = await fetch(`${API_BASE}/ollama/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortControllerRef.current?.signal,
        body: JSON.stringify({
          model: selectedModel,
          messages: contextMessages,
          tools: activeTools.length > 0 ? activeTools : undefined
        })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      
      let finalContent = currentStreamMsg.content || '';
      let interceptedTools: any[] = [];
      let streamingBlocks = currentStreamMsg.blocks ? [...currentStreamMsg.blocks] : [];
      let currentThinkStart = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(line => line.trim());

        for (const line of lines) {
          try {
            const parsed = JSON.parse(line);
            
            if (parsed.message?.tool_calls) {
                interceptedTools.push(...parsed.message.tool_calls);
            }

            let hasUpdate = false;
            
            const thinkPart = parsed.message?.thinking ?? parsed.thinking;
            if (thinkPart !== undefined) {
               if (currentThinkStart === 0) currentThinkStart = Date.now();
               
               let lastBlock = streamingBlocks[streamingBlocks.length - 1];
               if (lastBlock?.type === 'think') {
                   lastBlock.content += thinkPart;
                   lastBlock.timeMs = Date.now() - currentThinkStart;
               } else {
                   streamingBlocks.push({ type: 'think', content: thinkPart, timeMs: 0 });
               }
               hasUpdate = true;
            }

            const contentPart = parsed.message?.content ?? parsed.response;
            if (contentPart !== undefined && contentPart !== "") {
               finalContent += contentPart;
               let lastBlock = streamingBlocks[streamingBlocks.length - 1];
               if (lastBlock?.type === 'text') {
                   lastBlock.content += contentPart;
               } else {
                   streamingBlocks.push({ type: 'text', content: contentPart });
               }
               hasUpdate = true;
            }
            
            if (hasUpdate) {
              setStreamingMsg({ 
                ...currentStreamMsg,
                role: 'assistant', 
                content: finalContent,
                blocks: streamingBlocks
              });
            }
          } catch (e) {
            console.error("JSON parse stream error", e);
          }
        }
      }

      // Check if model invoked any tools
      if (interceptedTools.length > 0) {
         currentStreamMsg.content = finalContent;
         currentStreamMsg.blocks = streamingBlocks;

         // Execute local tools
         const obj = await executeTools(interceptedTools, currentStreamMsg);
         
         // Inject tool payload response back to context
         const newContext = [
             ...contextMessages, 
             { role: 'assistant', content: finalContent, tool_calls: interceptedTools } as ChatMessage,
             ...obj.results
         ];

         // Recursively yield generation back to Ollama
         const subMsg = { role: 'assistant', content: finalContent, blocks: obj.localBlocks } as ChatMessage;
         return await recursiveAgentStream(newContext, subMsg);
      }

      // Final commit if no tools
      updateSession(s => ({
        ...s,
        messages: [...s.messages, { 
          role: 'assistant', 
          content: finalContent.trim(), 
          blocks: streamingBlocks
        }],
        updatedAt: Date.now()
      }));

    } catch (e: any) {
      if (e.name === 'AbortError') {
         setStreamingMsg(prev => {
           if (prev) {
              updateSession(s => ({
                ...s,
                messages: [...s.messages, {
                  role: 'assistant',
                  content: (prev.content || '').trim(),
                  blocks: prev.blocks
                }]
              }));
           }
           return prev;
         });
      } else {
        console.error(e);
        updateSession(s => ({
          ...s,
          messages: [...s.messages, { role: 'assistant', content: '🚨 Error connecting to local Ollama API via ASP.NET WebAPI proxy.' }]
        }));
      }
    } finally {
      setStreamingMsg(undefined);
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const dispatchAgent = async (baseMessages: ChatMessage[]) => {
    setIsGenerating(true);
    setStreamingMsg({ role: 'assistant', content: '', blocks: [] });
    abortControllerRef.current = new AbortController();

    const mappedMessages = baseMessages.map(m => {
        let backendContent = m.content;
        if (m.attachedFiles && m.attachedFiles.length > 0) {
            const fileCtx = m.attachedFiles.map(f => `--- File: ${f.name} ---\n${f.text}`).join('\n\n');
            backendContent = `CONTEXT:\n${fileCtx}\n\nUSER PROMPT:\n${m.content}`;
        }
        return {
            role: m.role,
            content: backendContent,
            images: m.images,
            tool_calls: m.tool_calls
        };
    });

    await recursiveAgentStream(mappedMessages, { role: 'assistant', content: '' });
  };

  return { dispatchAgent, handleStop, isGenerating, streamingMsg, permissionReq };
};
