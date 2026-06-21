import React, { useState, useEffect, useRef, useCallback } from 'react';
import { streamChat, getProvider } from '../utils/openai';
import { CodeBlockDisplay } from './CodeBlockDisplay';
import { DiffViewer } from './DiffViewer';
import { CodeWindow } from './CodeWindow';
import { TerminalPanel } from './TerminalPanel';
import { extractCodeBlocks, extractDiffData } from '../utils/codeParser';
import type { ChatMessage, Template, CodeBlock } from '../types';

const isElectron = typeof window !== 'undefined' && window.reinai !== undefined;

interface ChatViewProps {
  chat: { id: string; title: string };
  apiKeySet: boolean;
  templates: Template[];
}

export function ChatView({ chat, apiKeySet, templates }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [showTerminal, setShowTerminal] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [codeWindowData, setCodeWindowData] = useState<CodeBlock | null>(null);
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const [model, setModel] = useState('gemini-2.0-flash');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isElectron) return;
    const loadMessages = async () => {
      const msgs = await window.reinai.getMessages(chat.id);
      setMessages(msgs as ChatMessage[]);
    };
    loadMessages();
    setStreamingContent('');
    setIsStreaming(false);
  }, [chat.id]);

  useEffect(() => {
    if (!isElectron) return;
    const loadModel = async () => {
      const provider = getProvider();
      const modelKey = provider === 'gemini' ? 'gemini_model' : 'openai_model';
      const savedModel = await window.reinai.getSetting(modelKey);
      if (savedModel) setModel(savedModel);
    };
    loadModel();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  useEffect(() => {
    const handler = (e: Event) => {
      const template = (e as CustomEvent<Template>).detail;
      setInput(template.content);
      textareaRef.current?.focus();
    };
    window.addEventListener('template-selected', handler);
    return () => window.removeEventListener('template-selected', handler);
  }, []);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isStreaming || !apiKeySet || !isElectron) return;

    const userMsg = await window.reinai.addMessage(chat.id, 'user', input.trim());
    setMessages(prev => [...prev, userMsg as ChatMessage]);
    const userInput = input.trim();
    setInput('');
    setIsStreaming(true);
    setStreamingContent('');

    const history = messages.map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));
    history.push({ role: 'user', content: userInput });

    let fullResponse = '';

    const callbacks = {
      onToken: (token: string) => {
        fullResponse += token;
        setStreamingContent(fullResponse);
      },
      onComplete: async (text: string) => {
        const assistantMsg = await window.reinai.addMessage(chat.id, 'assistant', text);
        setMessages(prev => [...prev, assistantMsg as ChatMessage]);
        setStreamingContent('');
        setIsStreaming(false);
      },
      onError: (error: Error) => {
        console.error('AI error:', error);
        setStreamingContent(`Error: ${error.message}`);
        setIsStreaming(false);
      },
    };

    await streamChat(history, callbacks, model);
  }, [input, isStreaming, apiKeySet, chat.id, messages, model]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  const handleEditMessage = async (id: string) => {
    if (!isElectron) return;
    await window.reinai.updateMessage(id, editContent);
    setMessages(prev => prev.map(m => m.id === id ? { ...m, content: editContent } : m));
    setEditingMessageId(null);
    setEditContent('');
  };

  const handleDeleteMessage = async (id: string) => {
    if (!isElectron) return;
    await window.reinai.deleteMessage(id);
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const handleFileAttach = async () => {
    if (!isElectron) return;
    const files = await window.reinai.openFileDialog();
    if (files.length > 0) {
      const fileContents = files.map(f => {
        if (f.type === 'archive' && f.children) {
          const childContents = f.children.map(c =>
            `--- ${c.name} ---\n${c.content}`
          ).join('\n\n');
          return `File: ${f.name} (Archive)\n${f.content}\n\nContents:\n${childContents}`;
        }
        return `File: ${f.name} (${f.extension})\n\`\`\`${f.extension.slice(1) || 'text'}\n${f.content}\n\`\`\``;
      }).join('\n\n');
      setInput(prev => prev + (prev ? '\n\n' : '') + fileContents);
    }
  };

  const handleExecuteCommand = async (command: string) => {
    if (!isElectron) return;
    const result = await window.reinai.executeCommand(command);
    return result;
  };

  const renderMessageContent = (content: string, isAssistant: boolean) => {
    if (!isAssistant) {
      return <div className="message-text"><p>{content}</p></div>;
    }

    const { text, codeBlocks } = extractCodeBlocks(content);
    const parts = text.split(/__CODE_BLOCK_(\d+)__/);

    return (
      <div className="message-text">
        {parts.map((part, i) => {
          if (i % 2 === 1) {
            const blockIndex = parseInt(part, 10);
            const block = codeBlocks[blockIndex];
            if (!block) return null;

            const diffData = extractDiffData(block);
            if (diffData) {
              return <DiffViewer key={i} data={diffData} />;
            }

            return (
              <CodeBlockDisplay
                key={i}
                block={block}
                onOpenWindow={() => setCodeWindowData(block)}
              />
            );
          }

          if (!part.trim()) return null;
          return (
            <div key={i}>
              {part.split('\n').map((line, j) => {
                if (!line.trim()) return <br key={j} />;
                const formatted = formatInlineMarkdown(line);
                return <p key={j} dangerouslySetInnerHTML={{ __html: formatted }} />;
              })}
            </div>
          );
        })}
      </div>
    );
  };

  const formatInlineMarkdown = (text: string): string => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  };

  const autoResize = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  };

  return (
    <div className="chat-container">
      {/* Chat header */}
      <div className="main-tabs">
        <button className="main-tab active">
          {'\u{1F4AC}'} {chat.title}
        </button>
        <button
          className={`main-tab ${showTerminal ? 'active' : ''}`}
          onClick={() => setShowTerminal(!showTerminal)}
        >
          {'>_'} ターミナル
        </button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.map(msg => (
          <div key={msg.id} className={`message ${msg.role}`}>
            <div className="message-header">
              <span className="message-role">{msg.role === 'user' ? 'あなた' : 'ReinAI'}</span>
              <div className="message-actions">
                <button
                  className="message-action-btn"
                  onClick={() => handleCopyMessage(msg.content)}
                  title="コピー"
                >
                  {'\u{1F4CB}'}
                </button>
                <button
                  className="message-action-btn"
                  onClick={() => { setEditingMessageId(msg.id); setEditContent(msg.content); }}
                  title="編集"
                >
                  {'\u270F'}
                </button>
                <button
                  className="message-action-btn"
                  onClick={() => handleDeleteMessage(msg.id)}
                  title="削除"
                >
                  {'\u{1F5D1}'}
                </button>
              </div>
            </div>

            {editingMessageId === msg.id ? (
              <div>
                <textarea
                  className="edit-textarea"
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  autoFocus
                />
                <div className="edit-actions">
                  <button className="modal-btn secondary" onClick={() => setEditingMessageId(null)}>キャンセル</button>
                  <button className="modal-btn primary" onClick={() => handleEditMessage(msg.id)}>保存</button>
                </div>
              </div>
            ) : (
              <div className="message-bubble">
                {renderMessageContent(msg.content, msg.role === 'assistant')}
              </div>
            )}
          </div>
        ))}

        {/* Streaming message */}
        {isStreaming && streamingContent && (
          <div className="message assistant">
            <div className="message-header">
              <span className="message-role">ReinAI</span>
            </div>
            <div className="message-bubble">
              {renderMessageContent(streamingContent, true)}
              <span className="streaming-cursor" />
            </div>
          </div>
        )}

        {isStreaming && !streamingContent && (
          <div className="message assistant">
            <div className="message-header">
              <span className="message-role">ReinAI</span>
            </div>
            <div className="message-bubble">
              <div className="loading-spinner" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Terminal panel */}
      {showTerminal && (
        <TerminalPanel onExecute={handleExecuteCommand} />
      )}

      {/* Input area */}
      <div className="chat-input-area">
        {!apiKeySet && (
          <div style={{ marginBottom: 8, padding: '8px 12px', background: 'rgba(255, 167, 38, 0.1)', border: '1px solid rgba(255, 167, 38, 0.3)', borderRadius: 'var(--radius)', color: 'var(--warning)', fontSize: 13 }}>
            APIキーが設定されていません。設定からAPIキーを設定してください。
          </div>
        )}
        <div className="chat-input-wrapper">
          <div className="chat-input-toolbar">
            <button className="chat-toolbar-btn" onClick={handleFileAttach} title="ファイル添付">
              {'\u{1F4CE}'}
            </button>
            <div style={{ position: 'relative' }}>
              <button
                className="chat-toolbar-btn"
                onClick={() => setShowTemplateDropdown(!showTemplateDropdown)}
                title="テンプレート"
              >
                {'\u{1F4DD}'}
              </button>
              {showTemplateDropdown && templates.length > 0 && (
                <div style={{
                  position: 'absolute', bottom: '100%', left: 0,
                  background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)', padding: 4, minWidth: 200,
                  boxShadow: 'var(--shadow)', zIndex: 100, marginBottom: 4,
                }}>
                  {templates.map(t => (
                    <button
                      key={t.id}
                      className="sidebar-item"
                      style={{ fontSize: 12 }}
                      onClick={() => {
                        setInput(t.content);
                        setShowTemplateDropdown(false);
                      }}
                    >
                      <span className="sidebar-item-text">{t.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <textarea
            ref={textareaRef}
            className="chat-input"
            placeholder={apiKeySet ? "ReinAIにメッセージを送信..." : "先に設定からAPIキーを設定してください..."}
            value={input}
            onChange={e => { setInput(e.target.value); autoResize(e.target); }}
            onKeyDown={handleKeyDown}
            disabled={!apiKeySet || isStreaming}
            rows={1}
          />
          <button
            className="send-btn"
            onClick={handleSend}
            disabled={!input.trim() || isStreaming || !apiKeySet}
          >
            {'\u25B6'}
          </button>
        </div>
      </div>

      {/* Code window overlay */}
      {codeWindowData && (
        <CodeWindow
          block={codeWindowData}
          onClose={() => setCodeWindowData(null)}
        />
      )}
    </div>
  );
}
