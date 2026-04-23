import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Globe, LayoutList } from 'lucide-react';
import './InputBox.css';

interface InputBoxProps {
  initialContent?: string;
  onSend: (content: string, images: string[], files: { name: string; text: string }[]) => void;
  enabledTools: string[];
  onToggleTool: (tool: string) => void;
  disabled: boolean;
  isGenerating?: boolean;
  onStop?: () => void;
}

export const InputBox: React.FC<InputBoxProps> = ({ initialContent = '', onSend, enabledTools, onToggleTool, disabled, isGenerating, onStop }) => {
  const [content, setContent] = useState(initialContent);
  const [images, setImages] = useState<{ name: string; b64: string }[]>([]);
  const [files, setFiles] = useState<{ name: string; text: string }[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setContent(initialContent);
  }, [initialContent]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [content]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    
    // ... logic for processing images and text files
    const newFiles = Array.from(e.target.files);
    for (const file of newFiles) {
      if (file.type.startsWith('image/')) {
        const b64 = await toBase64(file);
        setImages(prev => [...prev, { name: file.name, b64: b64 as string }]);
      } else {
        const text = await file.text();
        setFiles(prev => [...prev, { name: file.name, text }]);
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toBase64 = (file: File) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });

  const handleSubmit = () => {
    if ((content.trim() || files.length > 0 || images.length > 0) && !disabled) {
      onSend(content.trim(), images.map(i => i.b64), files);
      setContent('');
      setImages([]);
      setFiles([]);
    }
  };

  const hasSkills = enabledTools.includes('read_skills');
  const hasSearch = enabledTools.includes('search_web');

  return (
    <div className="input-box-wrapper">
      <div className="input-box">
        
        {(images.length > 0 || files.length > 0) && (
          <div className="attachment-preview-area custom-scrollbar">
             {images.map((img, i) => (
                <div key={i} className="attachment-image-preview">
                   <img src={`data:image/jpeg;base64,${img.b64}`} alt={img.name} />
                   <button className="remove-preview-btn" onClick={() => setImages(p => p.filter((_, idx) => idx !== i))}>&times;</button>
                </div>
             ))}
             {files.map((file, i) => (
                <div key={i} className="attachment-chip">
                   <span className="file-name">{file.name}</span>
                   <button onClick={() => setFiles(p => p.filter((_, idx) => idx !== i))}>&times;</button>
                </div>
             ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          className="chat-textarea custom-scrollbar"
          placeholder="Ask anything..."
          value={content}
          onChange={e => setContent(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          disabled={disabled && !isGenerating}
          rows={1}
        />
        
        <div className="input-actions-bar">
          <div className="input-tools-left">
            <button 
               className={`pill-btn ${hasSkills ? 'active' : ''}`}
               onClick={() => onToggleTool('read_skills')}
            >
               <LayoutList size={14} /> Skills
            </button>
            <button 
               className={`pill-btn ${hasSearch ? 'active' : ''}`}
               onClick={() => onToggleTool('search_web')}
            >
               <Globe size={14} /> Web Search
            </button>
            <button 
               className="pill-btn attach-btn"
               onClick={() => fileInputRef.current?.click()}
            >
               <Paperclip size={14} /> Add File
            </button>
            
            <input 
              type="file" 
              multiple 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              style={{ display: 'none' }} 
              accept=".c,.cpp,.rs,.cs,.js,.ts,.json,.yaml,.yml,.jsonc,.txt,image/*"
            />
          </div>

          <div className="input-tools-right">
            {isGenerating ? (
              <button className="send-btn stop-btn" onClick={onStop}>
                <div className="stop-square" />
              </button>
            ) : (
              <button 
                className="send-btn" 
                onClick={handleSubmit}
                disabled={disabled || (!content.trim() && files.length === 0 && images.length === 0)}
              >
                <Send size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="input-hint">
        You can add files (txt, images) and use tools to get better answers.
      </div>
    </div>
  );
};
