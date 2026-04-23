import React, { useState } from 'react';
import { ChatSession } from '../types';
import { ArrowLeft, Search } from 'lucide-react';
import './SystemViews.css';

interface Props {
  sessions: ChatSession[];
  onSelect: (id: string) => void;
}

export const ChatLookupView: React.FC<Props> = ({ sessions, onSelect }) => {
  const [search, setSearch] = useState('');

  const filtered = sessions.filter(s => 
     s.title.toLowerCase().includes(search.toLowerCase()) || 
     s.messages.some(m => m.content.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="system-view">
      <div className="view-header">
         <div className="view-header-left">
            <button className="back-btn" onClick={() => onSelect(sessions[0]?.id || '')}><ArrowLeft size={18} /></button>
            <h2>Chat Lookup</h2>
         </div>
      </div>

      <div className="view-body custom-scrollbar">
         <div className="search-bar-wrapper">
             <Search size={18} className="search-icon" />
             <input 
               type="text" 
               placeholder="Search previous chats..." 
               value={search}
               onChange={e => setSearch(e.target.value)}
             />
         </div>

         <div className="list-grid">
            {filtered.map(session => (
               <div key={session.id} className="list-card" onClick={() => onSelect(session.id)}>
                 <div className="card-info">
                   <h3>{session.title}</h3>
                   <p>{new Date(session.updatedAt).toLocaleDateString()} - {session.messages.length} messages</p>
                 </div>
               </div>
            ))}
            {filtered.length === 0 && <div className="empty-message">No chats found.</div>}
         </div>
      </div>
    </div>
  );
};
