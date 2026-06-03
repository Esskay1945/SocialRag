// ChatPanel.jsx — RAG Insights AI Chat with clean markdown rendering.
// Renders **bold**, numbered lists, bullet lists, and proper line breaks.

import React, { useState, useRef, useEffect } from 'react';
import { streamChatMessage } from './api';

function getCurrentTimestamp() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
}

function SendArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="chat-send-icon">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

/**
 * Maps heading titles to contextual emojis for premium look.
 */
function getHeadingEmoji(title) {
  const t = title.toLowerCase();
  if (t.includes('hook')) return '🪝';
  if (t.includes('engagement') || t.includes('rate') || t.includes('metric')) return '📊';
  if (t.includes('creator') || t.includes('follower') || t.includes('sub')) return '👥';
  if (t.includes('improvement') || t.includes('suggest') || t.includes('tip') || t.includes('recommend')) return '💡';
  if (t.includes('compare') || t.includes('comparison') || t.includes('vs')) return '⚖️';
  if (t.includes('video a')) return '🅰️';
  if (t.includes('video b')) return '🅱️';
  return '📌';
}

/**
 * Simple markdown-to-JSX renderer.
 * Handles: headings (substituted with emojis), **bold**, numbered lists, bullet lists, spacing.
 */
function renderMarkdown(text) {
  if (!text) return null;

  // Split by double newlines → blocks
  const blocks = text.split(/\n{2,}/);

  return blocks.map((block, bIdx) => {
    const trimmedBlock = block.trim();
    if (!trimmedBlock) return null;

    // 1. Check if the block itself is a heading (starts with #, ##, ###, etc.)
    const headingMatch = trimmedBlock.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2];
      const emoji = getHeadingEmoji(title);
      return (
        <div key={bIdx} className={`chat-md-h chat-md-h${level}`}>
          <span className="chat-heading-emoji" style={{ marginRight: '6px' }}>{emoji}</span>
          <span className="chat-heading-text">{renderInline(title)}</span>
        </div>
      );
    }

    const lines = block.split('\n');

    // 2. Check if this block is a numbered list
    const isNumberedList = lines.every(l => /^\d+[\.\)]\s/.test(l.trim()) || l.trim() === '');
    if (isNumberedList && lines.some(l => /^\d+[\.\)]\s/.test(l.trim()))) {
      return (
        <ol key={bIdx} className="chat-md-ol">
          {lines.filter(l => l.trim()).map((line, lIdx) => (
            <li key={lIdx} className="chat-md-li">
              {renderInline(line.replace(/^\d+[\.\)]\s*/, ''))}
            </li>
          ))}
        </ol>
      );
    }

    // 3. Check if bullet list
    const isBulletList = lines.every(l => /^[-*•]\s/.test(l.trim()) || l.trim() === '');
    if (isBulletList && lines.some(l => /^[-*•]\s/.test(l.trim()))) {
      return (
        <ul key={bIdx} className="chat-md-ul">
          {lines.filter(l => l.trim()).map((line, lIdx) => (
            <li key={lIdx} className="chat-md-li">
              {renderInline(line.replace(/^[-*•]\s*/, ''))}
            </li>
          ))}
        </ul>
      );
    }

    // 4. Otherwise, render line-by-line inside a paragraph block
    return (
      <div key={bIdx} className="chat-md-p-block">
        {lines.filter(l => l.trim()).map((line, lIdx) => {
          const lineHeadingMatch = line.trim().match(/^(#{1,6})\s+(.*)$/);
          if (lineHeadingMatch) {
            const level = lineHeadingMatch[1].length;
            const title = lineHeadingMatch[2];
            const emoji = getHeadingEmoji(title);
            return (
              <div key={lIdx} className={`chat-md-h chat-md-h${level} inside-p`}>
                <span className="chat-heading-emoji" style={{ marginRight: '6px' }}>{emoji}</span>
                <span className="chat-heading-text">{renderInline(title)}</span>
              </div>
            );
          }
          return (
            <p key={lIdx} className="chat-md-p">
              {renderInline(line)}
            </p>
          );
        })}
      </div>
    );
  });
}

/**
 * Inline markdown: **bold** and [Source — Chunk N] citation highlights.
 */
function renderInline(text) {
  if (!text) return null;

  // Split by **bold** markers
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    // Highlight inline citations like [Video A — Chunk 1]
    const citationParts = part.split(/(\[Video [AB] — Chunk \d+\])/g);
    if (citationParts.length > 1) {
      return citationParts.map((cp, ci) => {
        if (/^\[Video [AB] — Chunk \d+\]$/.test(cp)) {
          return <span key={`${i}-${ci}`} className="chat-inline-citation">{cp}</span>;
        }
        return cp;
      });
    }
    return part;
  });
}

function ChatMessage({ messageData, isStreaming }) {
  return (
    <div className={`chat-bubble-row ${messageData.role === 'user' ? 'user' : 'ai'}`}>
      <div className="chat-bubble">
        {messageData.role === 'ai' ? (
          <div className="chat-md-content">
            {renderMarkdown(messageData.text)}
          </div>
        ) : (
          messageData.text
        )}
        {isStreaming && <span className="streaming-cursor">|</span>}
      </div>
      {messageData.sources && messageData.sources.length > 0 && (
        <div className="source-citations">
          <span className="source-citations-label">Sources:</span>
          {messageData.sources.map((c, idx) => (
            <span key={idx} className="source-chip">{c.source}</span>
          ))}
        </div>
      )}
      <span className="chat-timestamp">{messageData.timestamp}</span>
    </div>
  );
}

export default function ChatPanel({ sessionId, isIngested }) {
  const [chatMessages, setChatMessages] = useState([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isStreamActive, setIsStreamActive] = useState(false);
  const messagesEndRef = useRef(null);

  const suggestionQuestions = [
    "What's the engagement rate of each?",
    "Why did Video A get more engagement?",
    "Compare the hooks (first 5 seconds).",
    "Who's the creator of Video B & follower count?",
    "Suggest improvements for Video B.",
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  async function handleSendMessage(customText = null) {
    const text = customText || currentInput.trim();
    if (!text || isStreamActive) return;

    const userMsg = { role: 'user', text, timestamp: getCurrentTimestamp() };
    const aiPlaceholder = { role: 'ai', text: '', timestamp: getCurrentTimestamp(), sources: null };

    setChatMessages(prev => [...prev, userMsg, aiPlaceholder]);
    setCurrentInput('');
    setIsStreamActive(true);

    // MOCK when not ingested
    if (!isIngested) {
      const reply = "You're in **Preview Mode**. Paste two video URLs and click **Analyze** to start comparing with RAG-powered insights!";
      const tokens = reply.split(/(\s+)/);
      let idx = 0, acc = '';
      const iv = setInterval(() => {
        if (idx < tokens.length) {
          acc += tokens[idx];
          setChatMessages(prev => {
            const next = [...prev];
            next[next.length - 1] = { ...next[next.length - 1], text: acc };
            return next;
          });
          idx++;
        } else {
          clearInterval(iv);
          setIsStreamActive(false);
        }
      }, 25);
      return;
    }

    // REAL RAG streaming
    let accumulated = '';
    try {
      await streamChatMessage(text, sessionId, {
        onToken(token) {
          accumulated += token;
          setChatMessages(prev => {
            const u = [...prev];
            u[u.length - 1] = { ...u[u.length - 1], text: accumulated };
            return u;
          });
        },
        onSources(sources) {
          setChatMessages(prev => {
            const u = [...prev];
            u[u.length - 1] = { ...u[u.length - 1], sources };
            return u;
          });
        },
        onDone() { setIsStreamActive(false); },
        onError(err) {
          setChatMessages(prev => {
            const u = [...prev];
            u[u.length - 1] = { ...u[u.length - 1], text: accumulated || `Error: ${err}` };
            return u;
          });
          setIsStreamActive(false);
        },
      });
    } catch { setIsStreamActive(false); }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }

  return (
    <div className="chat-sidebar">
      {/* Header */}
      <div className="chat-header">
        <span className="chat-header-title">💬 RAG Insights Chat</span>
      </div>

      {/* Messages */}
      <div className="chat-messages-scroll">
        {!isIngested ? (
          <div className="chat-bubble-row ai" style={{ maxWidth: '100%' }}>
            <div className="chat-bubble" style={{ backgroundColor: '#f1f5f9', border: '1px dashed #cbd5e1', textAlign: 'center', padding: '20px', color: '#64748b' }}>
              <span style={{ fontSize: '28px', display: 'block', marginBottom: '10px' }}>🤖</span>
              <strong>Ready to Chat</strong>
              <p style={{ marginTop: '6px', fontSize: '12px', lineHeight: '1.5' }}>
                Analyze two videos to unlock AI-powered insights about their performance, hooks, engagement, and more.
              </p>
            </div>
          </div>
        ) : (
          <>
            {chatMessages.length === 0 && (
              <div className="chat-bubble-row ai">
                <div className="chat-bubble">
                  <div className="chat-md-content">
                    <p className="chat-md-p">Hi! I'm your <strong>SocialRAG assistant</strong>. Ask me anything about the videos you analyzed — engagement rates, hook comparisons, improvement suggestions, and more.</p>
                  </div>
                </div>
                <span className="chat-timestamp">{getCurrentTimestamp()}</span>
              </div>
            )}
            {chatMessages.map((msg, idx) => (
              <ChatMessage key={idx} messageData={msg} isStreaming={isStreamActive && idx === chatMessages.length - 1 && msg.role === 'ai'} />
            ))}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      {isIngested && (
        <div className="chat-suggestions-container">
          {suggestionQuestions.map((q, idx) => (
            <button key={idx} className="suggestion-chip" onClick={() => handleSendMessage(q)} disabled={isStreamActive}>
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="chat-input-container">
        <div className="chat-input-row">
          <input
            type="text"
            className="chat-input-field"
            placeholder={isIngested ? "Ask about your video comparison..." : "Analyze videos first"}
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isIngested || isStreamActive}
            id="chat-message-input"
          />
          <button className="chat-send-btn" onClick={() => handleSendMessage()} disabled={!isIngested || isStreamActive || !currentInput.trim()} id="chat-send-button">
            <SendArrowIcon />
          </button>
        </div>
      </div>
    </div>
  );
}
