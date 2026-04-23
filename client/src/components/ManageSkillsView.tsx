import React, { useState } from 'react';
import { ViewState } from '../types';
import { useSkills } from '../hooks/useSkills';
import { Search, Plus, ArrowLeft, Trash2, Edit2 } from 'lucide-react';
import './SystemViews.css';

interface Props {
  onNavigate: (view: ViewState) => void;
}

export const ManageSkillsView: React.FC<Props> = ({ onNavigate }) => {
  const { skills, deleteSkill } = useSkills();
  const [search, setSearch] = useState('');

  const filtered = skills.filter(s => 
     s.name.toLowerCase().includes(search.toLowerCase()) || 
     s.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="system-view">
      <div className="view-header">
         <div className="view-header-left">
            <button className="back-btn" onClick={() => onNavigate({ type: 'chat' })}><ArrowLeft size={18} /></button>
            <h2>Manage Skills</h2>
         </div>
         <button className="primary-btn" onClick={() => onNavigate({ type: 'edit_skill' })}>
            <Plus size={16} /> Create Skill
         </button>
      </div>

      <div className="view-body custom-scrollbar">
         <div className="search-bar-wrapper">
             <Search size={18} className="search-icon" />
             <input 
               type="text" 
               placeholder="Search skills..." 
               value={search}
               onChange={e => setSearch(e.target.value)}
             />
         </div>

         <div className="list-grid">
            {filtered.map(skill => (
               <div key={skill.id} className="list-card" onClick={() => onNavigate({ type: 'view_skill', skillId: skill.id })}>
                 <div className="card-info">
                   <h3>{skill.name}</h3>
                   <p>{skill.description}</p>
                 </div>
                 <div className="card-actions">
                    <button className="action-btn" onClick={(e) => { e.stopPropagation(); onNavigate({ type: 'edit_skill', skillId: skill.id }); }}>
                       <Edit2 size={16} />
                    </button>
                    <button className="action-btn delete" onClick={(e) => { e.stopPropagation(); deleteSkill(skill.id); }}>
                       <Trash2 size={16} />
                    </button>
                 </div>
               </div>
            ))}
            {filtered.length === 0 && <div className="empty-message">No skills found.</div>}
         </div>
      </div>
    </div>
  );
};
