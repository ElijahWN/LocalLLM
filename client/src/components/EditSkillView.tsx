import React, { useState } from 'react';
import { ViewState } from '../types';
import { useSkills } from '../hooks/useSkills';
import { ArrowLeft, Save } from 'lucide-react';
import './SystemViews.css';

interface Props {
  skillId?: string;
  onNavigate: (view: ViewState) => void;
}

export const EditSkillView: React.FC<Props> = ({ skillId, onNavigate }) => {
  const { skills, addSkill, updateSkill } = useSkills();
  const existing = skillId ? skills.find(s => s.id === skillId) : null;

  const [name, setName] = useState(existing?.name || '');
  const [desc, setDesc] = useState(existing?.description || '');
  const [content, setContent] = useState(existing?.content || '');

  const handleSave = () => {
    if (!name.trim() || !content.trim()) return;
    
    if (existing) {
       updateSkill(existing.id, { name, description: desc, content });
    } else {
       addSkill({ name, description: desc, content, icon: 'Cpu' });
    }
    
    onNavigate({ type: 'manage_skills' });
  };

  return (
    <div className="system-view">
      <div className="view-header">
         <div className="view-header-left">
            <button className="back-btn" onClick={() => onNavigate({ type: 'manage_skills' })}><ArrowLeft size={18} /></button>
            <h2>{existing ? 'Edit Skill' : 'Create Skill'}</h2>
         </div>
         <button className="primary-btn" onClick={handleSave} disabled={!name.trim() || !content.trim()}>
            <Save size={16} /> Save
         </button>
      </div>

      <div className="view-body form-body custom-scrollbar">
         <div className="form-group">
            <label>Provider Name</label>
            <input type="text" placeholder="e.g. Data Analyst" value={name} onChange={e => setName(e.target.value)} />
         </div>
         <div className="form-group">
            <label>Short Description</label>
            <input type="text" placeholder="Brief tagline..." value={desc} onChange={e => setDesc(e.target.value)} />
         </div>
         <div className="form-group flex-fill">
            <label>System Prompt Context</label>
            <textarea 
               className="custom-scrollbar"
               placeholder="You are a helpful assistant..." 
               value={content} 
               onChange={e => setContent(e.target.value)}
            />
         </div>
      </div>
    </div>
  );
};
