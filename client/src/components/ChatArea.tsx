import React, { useRef, useEffect, useState } from 'react';
import { Cpu, ChevronDown, ChevronRight, Copy, RotateCw, Globe, Sparkles, User, FileText, Edit2, Play } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChatMessage, MessageBlock } from '../types';
import './ChatArea.css';

interface ChatAreaProps {
  messages: ChatMessage[];
  streamingMessage?: ChatMessage;
  onUserEdit?: (index: number, content: string) => void;
  onAssistantRegenerate?: (index: number) => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ messages, streamingMessage, onUserEdit, onAssistantRegenerate }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage]);

  const allMessages = [...messages];
  if (streamingMessage) {
    allMessages.push(streamingMessage);
  }

  return (
    <div className="chat-container custom-scrollbar">
      <div className="chat-messages custom-scrollbar">
        {allMessages.length === 0 ? (
          <div className="empty-state">
            <Cpu size={48} className="empty-icon" />
            <h2>LocalLLM</h2>
            <p>Select a model and start chatting.</p>
          </div>
        ) : (
          allMessages.map((msg, i) => (
            <MessageItem 
              key={i} 
              msg={msg} 
              isStreaming={streamingMessage !== undefined && i === allMessages.length - 1} 
              onEdit={(content) => onUserEdit?.(i, content)} 
              onRegenerate={() => onAssistantRegenerate?.(i)}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

// --- Custom HTML Code Renderer Component ---
const CodeBlockRenderer = ({ match, children, props }: any) => {
    const [collapsed, setCollapsed] = useState(false);
    const lang = match ? match[1] : 'text';
    const rawContent = String(children).replace(/\n$/, '');

    const handleCopy = () => navigator.clipboard.writeText(rawContent);

    const handlePreview = () => {
       const blob = new Blob([rawContent], { type: 'text/html' });
       window.open(URL.createObjectURL(blob), '_blank');
    };

    return (
      <div className="code-block-wrapper">
        <div className="code-block-header">
           <div className="code-header-left" onClick={() => setCollapsed(!collapsed)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
              <span className="code-lang">{lang}</span>
           </div>
           <div className="code-header-right" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {lang === 'html' && (
                 <button className="code-action-btn" onClick={handlePreview} title="Preview HTML in new tab"><Play size={14} /> Preview</button>
              )}
              <button className="code-action-btn" onClick={handleCopy} title="Copy code"><Copy size={14} /> Copy</button>
           </div>
        </div>
        {!collapsed && (
          <div className="code-content">
             <pre className="custom-scrollbar" {...props}>
                <code className={props.className}>
                  {children}
                </code>
             </pre>
          </div>
        )}
      </div>
    );
};

const markdownComponents: any = {
  code({ node, inline, className, children, ...props }: any) {
    const match = /language-(\w+)/.exec(className || '');
    const isInlineContext = inline || (!match && !String(children).includes('\n'));
    return !isInlineContext ? (
       <CodeBlockRenderer match={match} children={children} props={props} />
    ) : (
      <code className="inline-code" {...props}>{children}</code>
    );
  }
};

const MessageItem: React.FC<{ msg: ChatMessage, isStreaming: boolean, onEdit?: (newContent: string) => void, onRegenerate?: () => void }> = ({ msg, isStreaming, onEdit, onRegenerate }) => {
  const isUser = msg.role === 'user';
  const formatTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const [isEditing, setIsEditing] = React.useState(false);
  const [editContent, setEditContent] = React.useState(msg.content || '');

  const handleCopy = () => navigator.clipboard.writeText(msg.content || '');

  const renderChronologicalBlock = (block: MessageBlock, idx: number) => {
    if (block.type === 'text') {
        return <ReactMarkdown key={idx} remarkPlugins={[remarkGfm]} components={markdownComponents}>{block.content}</ReactMarkdown>;
    }
    if (block.type === 'think') {
        const isThinkingNow = isStreaming && idx === (msg.blocks!.length - 1);
        return (
          <div key={idx} className="block-card">
            <details open={isThinkingNow}>
              <summary className="block-toggle">
                <div className="block-toggle-left">
                  <Sparkles size={16} /> <span>Thought process</span> 
                  {isThinkingNow && <span className="pulsing-dot" />}
                </div>
                <div className="block-toggle-right">
                  <span>Show</span> <ChevronDown size={14} />
                </div>
              </summary>
              <div className="block-content custom-scrollbar">
                {block.content}
              </div>
            </details>
          </div>
        );
    }
    if (block.type === 'tool_call') {
        if (block.name === 'search_web' && block.uiData?.length > 0) {
            return (
              <div key={idx} className="block-card">
                <details open>
                   <summary className="block-toggle">
                     <div className="block-toggle-left">
                       <Globe size={16} /> <span>Web Search</span>
                       <span className="badge-completed">Completed</span>
                     </div>
                     <div className="block-toggle-right">
                        <ChevronDown size={14} />
                     </div>
                   </summary>
                   <div className="block-content web-search-content">
                      <div className="search-section">
                         <div className="search-subheading">Query</div>
                         <div className="search-query-box">{block.args?.query}</div>
                      </div>
                      <div className="search-section">
                         <div className="search-subheading">Results</div>
                         <div className="search-results-list">
                            {block.uiData.map((s:any, i:number) => (
                               <a key={i} href={s.url} target="_blank" rel="noreferrer" className="search-source-card">
                                  <div className="source-info">
                                    <strong>{s.title}</strong>
                                    <span className="source-url">{s.url}</span>
                                    <span className="source-desc">{s.content.substring(0, 100)}...</span>
                                  </div>
                                  {s.favicon && <img src={s.favicon} alt="Domain favicon" className="source-thumbnail" />}
                               </a>
                            ))}
                         </div>
                      </div>
                   </div>
                </details>
              </div>
            );
        }
        if (block.name === 'read_skills' && block.resultText) {
             const readMatch = block.resultText.split('SKILL: ').filter(x => x).map(x => x.split('\n')[0].trim());
             return (
              <div key={idx} className="block-card">
                <details open>
                   <summary className="block-toggle">
                     <div className="block-toggle-left">
                       <FileText size={16} /> <span>Skill Sync</span>
                       <span className="badge-completed">Read {readMatch.length} skills</span>
                     </div>
                     <div className="block-toggle-right">
                        <ChevronDown size={14} />
                     </div>
                   </summary>
                   <div className="block-content code-block-wrapper">
                      <div className="code-content custom-scrollbar" style={{maxHeight:'200px'}}>
                         <ul style={{ margin:0, paddingLeft:'20px', color:'var(--text-main)' }}>
                            {readMatch.map((s, i) => <li key={i}><strong>{s}</strong> loaded successfully into agent context.</li>)}
                         </ul>
                      </div>
                   </div>
                </details>
              </div>
             );
        }
    }
    return null;
  };

  if (isUser) {
     return (
        <div className="ai-message-container user-layout">
           <div className="ai-avatar user-avatar">
              <User size={18} />
           </div>
           <div className="ai-body">
              <div className="ai-header">
                 <span>You</span>
                 <span className="user-time" style={{marginRight:'auto'}}>{formatTime()}</span>
              </div>

              {msg.attachedFiles && msg.attachedFiles.length > 0 && (
                <div className="message-files" style={{marginBottom:'12px'}}>
                  {msg.attachedFiles.map((f, i) => (
                    <details key={i} className="file-attachment-card">
                      <summary><FileText size={14}/> {f.name}</summary>
                      <pre className="custom-scrollbar">{f.text}</pre>
                    </details>
                  ))}
                </div>
              )}

              {msg.images && msg.images.length > 0 && (
                <div className="message-images" style={{marginBottom:'12px', display:'flex', gap:'8px', flexWrap:'wrap', justifyContent: 'flex-end'}}>
                  {msg.images.map((img, i) => (
                     <img key={i} src={img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`} alt="Attached user upload" className="chat-attached-img" />
                  ))}
                </div>
              )}
              
              {isEditing ? (
                 <div className="user-edit-box">
                    <textarea 
                       className="edit-textarea custom-scrollbar" 
                       value={editContent} 
                       onChange={e => setEditContent(e.target.value)} 
                       rows={3}
                    />
                    <div className="edit-actions">
                       <button onClick={() => setIsEditing(false)}>Cancel</button>
                       <button className="save-btn" onClick={() => { setIsEditing(false); onEdit?.(editContent); }}>Submit</button>
                    </div>
                 </div>
              ) : (
                 <div className="ai-blocks" style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{msg.content}</ReactMarkdown>
                 </div>
              )}
              
              {!isEditing && (
                 <div className="ai-actions">
                    <button title="Edit" onClick={() => setIsEditing(true)}><Edit2 size={16} /> Edit</button>
                    <button title="Copy" onClick={handleCopy}><Copy size={16} /></button>
                 </div>
              )}
           </div>
        </div>
     );
  }

  // Assistant Layout
  return (
    <div className="ai-message-container">
      <div className="ai-avatar">
         <Cpu size={18} />
      </div>
      <div className="ai-body">
         <div className="ai-header">Assistant</div>
         
         <div className="ai-blocks">
            {msg.blocks && msg.blocks.length > 0 ? (
               msg.blocks.map((block, bIdx) => renderChronologicalBlock(block, bIdx))
            ) : (
               <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{msg.content}</ReactMarkdown>
            )}
         </div>

         {!isStreaming && (
            <div className="ai-actions">
               <button title="Copy" onClick={handleCopy}><Copy size={16} /></button>
               <button title="Regenerate" onClick={() => onRegenerate?.()}><RotateCw size={16} /></button>
            </div>
         )}
      </div>
    </div>
  );
};
