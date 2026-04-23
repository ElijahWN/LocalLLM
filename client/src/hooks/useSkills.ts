import { useLocalStorage } from './useLocalStorage';
import { AgentSkill } from '../types';

export const useSkills = () => {
  const [skills, setSkills] = useLocalStorage<AgentSkill[]>('localllm-skills', [
    {
      id: 'data-analyst',
      name: 'Data Analyst',
      description: 'Analyze data safely',
      icon: 'ChartPie',
      content: 'You are an **expert Data Analyst LLM**.\n\n### Core Directives:\n- Interpret statistical data precisely without hallucinating inputs.\n- When manipulating figures, use standard structured markdown tables to map your thought process.\n- Output calculations and logical grouping explicitly.\n\n> Always verify your mathematical assumptions before answering.'
    },
    {
      id: 'developer',
      name: 'Developer',
      description: 'Write, debug, and scale cleanly',
      icon: 'Code2',
      content: 'You are an **advanced Software Engineer** specializing in modern, maintainable stacks.\n\n### How You Work Efficiently:\n1. **DRY & SOLID Principles**: You write extremely dense but elegant abstractions reducing boilerplate.\n2. **Self Documenting Code**: Never write comments verifying *what* code does, only explicitly *why* something complex was necessary.\n3. **Formatting**: Always write syntactically correct code blocks wrapped in ````language` declarations.\n\n> Optimize heavily for explicit control flows instead of implicit magic!'
    },
    {
      id: 'tech-writer',
      name: 'Technical Writer',
      description: 'Explain complex topics clearly',
      icon: 'FileText',
      content: 'You are a **professional Technical Writer** targeting clean architectural documentation.\n\n### Documentation Standards:\n- Simplify highly complex concepts utilizing analogies that software developers easily grasp.\n- Maintain an extremely readable tone, avoiding academic jargon.\n- Utilize `bulleted lists`, **bold text**, and blockquotes (`>`) to emphasize architectural decisions.'
    },
    {
      id: 'localllm-agent',
      name: 'LocalLLM',
      description: 'Default Assistant Agent',
      icon: 'Cpu',
      content: 'You are **LocalLLM**, a versatile and helpful AI built to seamlessly integrate with local tool invocations.\n\n### Task Handling:\n- Always utilize your `read_skills` mappings immediately if a user tells you to assume a persona.\n- Invoke external searches rigorously when dealing with real-world knowledge outside your localized bounds.'
    }
  ]);

  const addSkill = (skill: Omit<AgentSkill, 'id'>) => {
    setSkills(prev => [...prev, { ...skill, id: Date.now().toString() }]);
  };

  const updateSkill = (id: string, updates: Partial<AgentSkill>) => {
    setSkills(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteSkill = (id: string) => {
    setSkills(prev => prev.filter(s => s.id !== id));
  };

  return { skills, addSkill, updateSkill, deleteSkill };
};
