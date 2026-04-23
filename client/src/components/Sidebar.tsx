import React from 'react';
import { Plus, Settings, Moon, Sun, PenTool, Code2, ChartPie, FileText, Cpu, Trash2 } from 'lucide-react';
import { ChatSession } from '../types';
import { useSkills } from '../hooks/useSkills';
import { useTheme } from '../hooks/useTheme';
import './Sidebar.css';

import { ViewState } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onNavigate: (state: ViewState) => void;
}

const getIcon = (iconName?: string) => {
  switch (iconName) {
    case 'ChartPie': return <ChartPie size={16} />;
    case 'Code2': return <Code2 size={16} />;
    case 'FileText': return <FileText size={16} />;
    case 'PenTool': return <PenTool size={16} />;
    default: return <Cpu size={16} />;
  }
};

export const Sidebar: React.FC<SidebarProps> = ({ sessions, currentId, onSelect, onNewChat, onDelete, isOpen, onNavigate }) => {
  const { skills, deleteSkill } = useSkills();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
       <div className="sidebar-header">
         <h2>LocalLLM</h2>
         <button className="new-chat-btn" onClick={onNewChat}>
           <Plus size={16} /> New Chat
         </button>
       </div>

       <div className="sidebar-scrollable custom-scrollbar">
         {sessions.length > 0 && (
           <div className="session-list">
             {sessions.slice(0, 8).map(s => (
               <div 
                 key={s.id} 
                 className={`session-item ${currentId === s.id ? 'active' : ''}`}
                 onClick={() => onSelect(s.id)}
               >
                 <div className="session-info">
                   <div className="session-title">{s.title}</div>
                   <div className="session-time">Today</div>
                 </div>
                 <button className="delete-btn" onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}>
                    <Trash2 size={14} />
                 </button>
               </div>
             ))}
             {sessions.length > 8 && (
                <button className="show-more-btn" onClick={() => onNavigate({ type: 'chat_lookup' })}>Show more</button>
             )}
           </div>
         )}

         <div className="skills-section">
           <div className="skills-header">
              <span>SKILLS</span>
              <button className="add-skill-btn" onClick={() => onNavigate({ type: 'edit_skill' })}><Plus size={14} /></button>
           </div>
           
           <div className="skills-list">
             {skills.slice(0, 5).map(skill => (
               <div key={skill.id} className="skill-card" onClick={() => onNavigate({ type: 'view_skill', skillId: skill.id })}>
                 <div className="skill-icon">{getIcon(skill.icon)}</div>
                 <div className="skill-details">
                    <div className="skill-name">{skill.name}</div>
                    <div className="skill-desc">{skill.description}</div>
                 </div>
                 <button className="delete-btn skill-delete" onClick={(e) => { e.stopPropagation(); deleteSkill(skill.id); }}>
                    <Trash2 size={14} />
                 </button>
               </div>
             ))}
             {skills.length > 5 && (
                <button className="show-more-btn" onClick={() => onNavigate({ type: 'manage_skills' })}>Show more</button>
             )}
           </div>
         </div>
       </div>

       <div className="sidebar-footer">
         <button className="footer-btn" onClick={() => onNavigate({ type: 'manage_skills' })}>
           <Settings size={16} /> Manage skills
         </button>
         <button className="theme-toggle-btn" onClick={toggleTheme}>
           {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />} 
           {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
         </button>
       </div>
    </div>
  );
};
