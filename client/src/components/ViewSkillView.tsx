import React from 'react';
import { ViewState } from '../types';
import { useSkills } from '../hooks/useSkills';
import { ArrowLeft, Edit2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import './SystemViews.css';

interface Props {
  skillId: string;
  onNavigate: (view: ViewState) => void;
}

export const ViewSkillView: React.FC<Props> = ({ skillId, onNavigate }) => {
  const { skills } = useSkills();
  const skill = skills.find(s => s.id === skillId);

  if (!skill) return null;

  return (
    <div className="system-view">
      <div className="view-header">
         <div className="view-header-left">
            <button className="back-btn" onClick={() => onNavigate({ type: 'chat' })}><ArrowLeft size={18} /></button>
            <h2>{skill.name}</h2>
         </div>
         <button className="primary-btn" onClick={() => onNavigate({ type: 'edit_skill', skillId })}>
            <Edit2 size={16} /> Edit
         </button>
      </div>

      <div className="view-body raw-content custom-scrollbar">
         <p className="skill-description-tag">{skill.description}</p>
         <hr className="divider" />
         <div className="markdown-container">
            <ReactMarkdown>{skill.content}</ReactMarkdown>
         </div>
      </div>
    </div>
  );
};
