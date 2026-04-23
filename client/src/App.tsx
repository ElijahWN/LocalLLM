import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { InputBox } from './components/InputBox';
import { useSessions } from './hooks/useSessions';
import { useOllamaAgent } from './hooks/useOllamaAgent';
import { useSkills } from './hooks/useSkills';
import { useTheme } from './hooks/useTheme';
import { ViewState, OllamaModelProps } from './types';
import { ManageSkillsView } from './components/ManageSkillsView';
import { EditSkillView } from './components/EditSkillView';
import { ViewSkillView } from './components/ViewSkillView';
import { ChatLookupView } from './components/ChatLookupView';
import './App.css';
import { ChevronsLeft, ChevronsRight, FileText, User, Edit2, Code2, Check } from 'lucide-react';

const API_BASE = 'http://localhost:5105/api';

const App: React.FC = () => {
  useTheme(); // Initializes document data-theme
  const { sessions, currentSessionId, currentSession, setCurrentSessionId, startNewSession, deleteSession, updateSession } = useSessions();
  const [models, setModels] = useState<OllamaModelProps[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [editSessionContent, setEditSessionContent] = useState('');
  const [inputKey, setInputKey] = useState(0); 
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [enabledTools, setEnabledTools] = useState<string[]>(['search_web', 'read_skills', 'create_skill', 'update_skill']);
  
  const [activeView, setActiveView] = useState<ViewState>(() => {
     const path = window.location.pathname;
     if (path === '/chat/search') return { type: 'chat_lookup' };
     if (path === '/skills/manage') return { type: 'manage_skills' };
     if (path.startsWith('/skills/edit')) {
        const parts = path.split('/');
        return { type: 'edit_skill', skillId: parts[3] };
     }
     if (path.startsWith('/skills/view')) {
        const parts = path.split('/');
        return { type: 'view_skill', skillId: parts[3] };
     }
     return { type: 'chat' };
  });

  const navigate = (state: ViewState) => {
    let path = '/';
    if (state.type === 'chat') {
        path = `/chat/${currentSessionId || 'new'}`;
    } else if (state.type === 'chat_lookup') {
        path = '/chat/search';
    } else if (state.type === 'manage_skills') {
        path = '/skills/manage';
    } else if (state.type === 'edit_skill') {
        path = state.skillId ? `/skills/edit/${state.skillId}` : '/skills/edit';
    } else if (state.type === 'view_skill') {
        path = `/skills/view/${state.skillId}`;
    }
    window.history.pushState(state, '', path);
    setActiveView(state);
  };

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
       if (e.state) {
          setActiveView(e.state);
       } else {
          setActiveView({ type: 'chat' });
       }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const { addSkill, updateSkill } = useSkills();

  const { dispatchAgent, handleStop, isGenerating, streamingMsg, permissionReq } = useOllamaAgent(selectedModel, updateSession, enabledTools, addSkill, updateSkill);

  useEffect(() => {
    fetch(`${API_BASE}/ollama/tags`)
      .then(r => r.json())
      .then(data => {
        if (data.models) {
          setModels(data.models);
          if (data.models.length > 0) setSelectedModel(data.models[0].name);
        }
      })
      .catch(e => console.error("Could not fetch models:", e));
  }, []);

  const handleSend = (content: string, images: string[], files: { name: string; text: string }[]) => {
    if (!currentSessionId) {
      const newSessId = startNewSession();
      setCurrentSessionId(newSessId);
    }
    
    // Inject the message to the current timeline locally and call the agent
    let updatedHistory = currentSession?.messages || [];
    updatedHistory = [...updatedHistory, { role: 'user' as const, content, images, attachedFiles: files }];
    
    updateSession(s => ({
       ...s,
       messages: updatedHistory,
       updatedAt: Date.now()
    }));
    
    dispatchAgent(updatedHistory);

    if (updatedHistory.length === 1 || (updatedHistory.length === 2 && currentSession?.title === 'New Conversation')) {
       fetch(`${API_BASE}/ollama/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
             model: selectedModel,
             messages: [{ role: 'user', content: `Generate a short 3-5 word concise title for this prompt. Return ONLY the title text, no quotes, no prefix: "${content}"` }],
             stream: false
          })
       }).then(r => r.json()).then(data => {
          if (data.message?.content) {
             updateSession(s => ({ ...s, title: data.message.content.replace(/['"]+/g, '').trim() }));
          }
       }).catch(e => console.error("Could not generate title:", e));
    }
  };

  const handleUserEdit = (index: number, newContent: string) => {
    const truncated = currentSession?.messages.slice(0, index) || [];
    const newHistory = [...truncated, { role: 'user' as const, content: newContent }];
    
    updateSession(s => ({
       ...s,
       messages: newHistory
    }));
    
    setEditSessionContent(newContent);
    setInputKey(k => k + 1);
    dispatchAgent(newHistory);
  };

  const handleAssistantRegenerate = (index: number) => {
    const truncated = currentSession?.messages.slice(0, index) || [];
    updateSession(s => ({
       ...s,
       messages: truncated
    }));
    dispatchAgent(truncated);
  };

  const handleToggleTool = (tool: string) => {
    if (tool === 'read_skills') {
      setEnabledTools(prev => {
         const hasSkills = prev.includes('read_skills');
         if (hasSkills) {
             return prev.filter(t => t !== 'read_skills' && t !== 'create_skill' && t !== 'update_skill');
         } else {
             return [...prev, 'read_skills', 'create_skill', 'update_skill'];
         }
      });
    } else {
      setEnabledTools(prev => prev.includes(tool) ? prev.filter(x => x !== tool) : [...prev, tool]);
    }
  };

  return (
    <div className="app-container">
      <Sidebar 
        sessions={sessions} 
        currentId={currentSessionId} 
        onSelect={(id) => { 
           setCurrentSessionId(id); 
           navigate({ type: 'chat' }); 
           if (window.innerWidth <= 768) setIsSidebarOpen(false);
        }} 
        onNewChat={() => { 
           startNewSession(); 
           navigate({ type: 'chat' }); 
           if (window.innerWidth <= 768) setIsSidebarOpen(false);
        }}
        onDelete={deleteSession}
        isOpen={isSidebarOpen}
        onNavigate={navigate}
      />
      {isSidebarOpen && (
         <div className="mobile-sidebar-backdrop" onClick={() => setIsSidebarOpen(false)} />
      )}

      <div className="main-content">
        <div className="main-header">
           <button className="sidebar-toggle-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              {isSidebarOpen ? <ChevronsLeft size={16} /> : <ChevronsRight size={16} />}
           </button>
           
           <select 
              className="model-selector"
              value={selectedModel} 
              onChange={e => setSelectedModel(e.target.value)}
              disabled={isGenerating}
           >
             {models.map(m => (
               <option key={m.name} value={m.name}>{m.name}</option>
             ))}
             {models.length === 0 && <option>No connection...</option>}
           </select>
        </div>

        <div className="app-content">
          {activeView.type === 'chat' && (
            <>
              <ChatArea 
                messages={currentSession?.messages || []} 
                streamingMessage={streamingMsg} 
                onUserEdit={handleUserEdit}
                onAssistantRegenerate={handleAssistantRegenerate}
              />
              <InputBox 
                key={inputKey}
                initialContent={editSessionContent}
                onSend={handleSend} 
                enabledTools={enabledTools}
                onToggleTool={handleToggleTool}
                disabled={isGenerating || models.length === 0} 
                isGenerating={isGenerating}
                onStop={handleStop}
              />
            </>
          )}

          {!permissionReq && activeView.type === 'manage_skills' && <ManageSkillsView onNavigate={navigate} />}
          {!permissionReq && activeView.type === 'edit_skill' && <EditSkillView skillId={activeView.skillId} onNavigate={navigate} />}
          {!permissionReq && activeView.type === 'view_skill' && <ViewSkillView skillId={activeView.skillId} onNavigate={navigate} />}
          {!permissionReq && activeView.type === 'chat_lookup' && <ChatLookupView sessions={sessions} onSelect={(id) => { setCurrentSessionId(id); navigate({ type: 'chat' }); }} />}
          
          {permissionReq && (
             <div className="review-modal-overlay">
                <div className="review-modal-container">
                   <div className="review-modal-header">
                      <div className="review-header-icon"><FileText size={20} /></div>
                      <div className="review-header-text">
                         <h2>Review Skill</h2>
                         <p>Please review the skill details before saving.</p>
                      </div>
                      <button className="review-close-btn" onClick={() => permissionReq.resolve(false)}>&times;</button>
                   </div>
                   
                   <div className="review-modal-body custom-scrollbar">
                      <div className="review-section-card">
                         <div className="review-card-icon"><User size={18} /></div>
                         <div className="review-card-content">
                            <span className="review-label">Name</span>
                            <span className="review-value">{permissionReq.args.name || ''}</span>
                         </div>
                         <button className="review-edit-btn"><Edit2 size={12} /> Edit</button>
                      </div>

                      <div className="review-section-card">
                         <div className="review-card-icon"><FileText size={18} /></div>
                         <div className="review-card-content">
                            <span className="review-label">Description</span>
                            <span className="review-value desc">{permissionReq.args.description || ''}</span>
                         </div>
                         <button className="review-edit-btn"><Edit2 size={12} /> Edit</button>
                      </div>

                      <div className="review-section-card">
                         <div className="review-card-icon"><Code2 size={18} /></div>
                         <div className="review-card-content" style={{flex: 1, minWidth: 0}}>
                            <span className="review-label">Content</span>
                            <div className="review-code-block custom-scrollbar">
                               <pre><code>{permissionReq.args.content || ''}</code></pre>
                            </div>
                         </div>
                         <button className="review-edit-btn"><Edit2 size={12} /> Edit</button>
                      </div>
                   </div>

                   <div className="review-modal-footer">
                      <button className="review-btn-cancel" onClick={() => permissionReq.resolve(false)}>Cancel</button>
                      <button className="review-btn-save" onClick={() => permissionReq.resolve(true)}><Check size={16} /> Save Skill</button>
                   </div>
                </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
