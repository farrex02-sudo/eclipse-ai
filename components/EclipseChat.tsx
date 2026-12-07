'use client';

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp, Plus, MessageSquare, PanelLeftClose, PanelLeftOpen,
  Sparkles, Copy, Check, Trash2, Menu, X, Sun, Moon, PencilLine
} from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };
type Chat = { id: string; title: string; messages: Message[]; updatedAt: number };

const starterPrompts = [
  { icon: "✦", title: "Explain something", text: "Explain quantum computing in simple terms." },
  { icon: "⌘", title: "Write some code", text: "Help me build a clean, responsive personal portfolio website." },
  { icon: "◈", title: "Brainstorm ideas", text: "Give me 10 creative ideas for a new project." },
  { icon: "↗", title: "Learn something new", text: "Teach me a useful concept I can learn in 10 minutes." }
];

function newChat(): Chat {
  return { id: crypto.randomUUID(), title: "New conversation", messages: [], updatedAt: Date.now() };
}

export default function EclipseChat() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [dark, setDark] = useState(true);
  const [copied, setCopied] = useState(-1);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("eclipse-chats-v1");
      const parsed = saved ? JSON.parse(saved) as Chat[] : [];
      if (parsed.length) { setChats(parsed); setActiveId(parsed[0].id); }
      else { const first = newChat(); setChats([first]); setActiveId(first.id); }
      setDark(localStorage.getItem("eclipse-theme") !== "light");
    } catch {
      const first = newChat(); setChats([first]); setActiveId(first.id);
    }
  }, []);

  useEffect(() => {
    if (chats.length) localStorage.setItem("eclipse-chats-v1", JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    localStorage.setItem("eclipse-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chats, busy]);

  const active = useMemo(() => chats.find(c => c.id === activeId), [chats, activeId]);

  function createChat() {
    const chat = newChat();
    setChats(prev => [chat, ...prev]);
    setActiveId(chat.id);
    setInput("");
    setError("");
    setMobileSidebar(false);
  }

  function updateMessages(id: string, messages: Message[]) {
    setChats(prev => prev.map(c => c.id === id ? {
      ...c, messages, updatedAt: Date.now(),
      title: c.messages.length === 0 && messages[0]?.role === "user"
        ? messages[0].content.slice(0, 36) + (messages[0].content.length > 36 ? "…" : "")
        : c.title
    } : c));
  }

  async function send(text = input) {
    const content = text.trim();
    if (!content || busy || !active) return;
    setInput("");
    setError("");
    const id = active.id;
    const next = [...active.messages, { role: "user" as const, content }];
    updateMessages(id, [...next, { role: "assistant", content: "" }]);
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
        signal: controller.signal
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not get a response. Please try again.");
      }
      if (!response.body) throw new Error("Streaming is not supported by this response.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const chunk = JSON.parse(payload);
            answer += chunk.choices?.[0]?.delta?.content || "";
            updateMessages(id, [...next, { role: "assistant", content: answer }]);
          } catch { /* ignore incomplete provider chunks */ }
        }
      }
      if (!answer) throw new Error("The AI returned an empty response. Please try again.");
    } catch (e: any) {
      if (e.name !== "AbortError") {
        setError(e.message || "Something went wrong.");
        updateMessages(id, next);
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
      textareaRef.current?.focus();
    }
  }

  function stop() { abortRef.current?.abort(); setBusy(false); }
  function deleteChat(id: string) {
    const remaining = chats.filter(c => c.id !== id);
    if (!remaining.length) {
      const first = newChat(); setChats([first]); setActiveId(first.id);
    } else {
      setChats(remaining);
      if (activeId === id) setActiveId(remaining[0].id);
    }
  }
  async function copy(text: string, index: number) {
    await navigator.clipboard.writeText(text);
    setCopied(index); setTimeout(() => setCopied(-1), 1400);
  }

  return (
    <main className={dark ? "app dark" : "app light"}>
      <aside className={`sidebar ${sidebar ? "shown" : "hidden"} ${mobileSidebar ? "mobile-open" : ""}`}>
        <div className="side-top">
          <button className="brand" onClick={createChat} aria-label="Eclipse home">
            <span className="brand-mark"><span /></span><span>ECLIPSE</span>
          </button>
          <button className="icon-btn mobile-close" onClick={() => setMobileSidebar(false)} aria-label="Close menu"><X size={18}/></button>
        </div>
        <button className="new-chat" onClick={createChat}><Plus size={17}/> New chat <span>⌘ K</span></button>
        <div className="history-label">RECENT</div>
        <div className="history-list">
          {chats.map(chat => (
            <div className={`history-item ${chat.id === activeId ? "selected" : ""}`} key={chat.id}>
              <button onClick={() => { setActiveId(chat.id); setMobileSidebar(false); }}><MessageSquare size={15}/><span>{chat.title}</span></button>
              <button className="delete-chat" title="Delete conversation" onClick={() => deleteChat(chat.id)}><Trash2 size={14}/></button>
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="profile"><div className="avatar">E</div><div><strong>Eclipse AI</strong><small>Personal workspace</small></div><span className="status-dot"/></div>
          <div className="side-note">Your thoughts, amplified.</div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="top-left">
            <button className="icon-btn desktop-toggle" onClick={() => setSidebar(!sidebar)} aria-label="Toggle sidebar">{sidebar ? <PanelLeftClose size={19}/> : <PanelLeftOpen size={19}/>}</button>
            <button className="icon-btn mobile-menu" onClick={() => setMobileSidebar(true)} aria-label="Open menu"><Menu size={20}/></button>
            <div className="model-label"><span className="tiny-orb"/> ECLIPSE <span className="model-muted">/ Assistant</span></div>
          </div>
          <div className="top-actions">
            <span className="version-pill">PREVIEW</span>
            <button className="icon-btn" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
          </div>
        </header>

        <div className="conversation">
          {!active?.messages.length ? (
            <div className="welcome">
              <div className="welcome-orb"><div className="orb-core"/><div className="orb-ring"/></div>
              <div className="eyebrow"><Sparkles size={13}/> A NEW PERSPECTIVE</div>
              <h1>Ideas begin in the<br/><em>dark.</em></h1>
              <p className="welcome-sub">I'm Eclipse. Your space to think, create, explore,<br className="desktop-break"/> and turn curiosity into something extraordinary.</p>
              <div className="prompt-grid">
                {starterPrompts.map(p => <button className="prompt-card" key={p.title} onClick={() => send(p.text)}><span className="prompt-icon">{p.icon}</span><span><strong>{p.title}</strong><small>{p.text}</small></span><span className="card-arrow">↗</span></button>)}
              </div>
              <div className="welcome-foot">WHAT'S ON YOUR MIND?</div>
            </div>
          ) : (
            <div className="messages">
              {active.messages.map((m, i) => (
                <article className={`message ${m.role}`} key={i}>
                  {m.role === "assistant" ? <div className="message-avatar"><span className="mini-orb"/></div> : <div className="user-avatar">Y</div>}
                  <div className="message-body">
                    <div className="message-name">{m.role === "assistant" ? "ECLIPSE" : "YOU"}</div>
                    <div className="message-content">
                      {m.role === "assistant" && !m.content && busy ? <span className="thinking"><i/><i/><i/></span> :
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>}
                    </div>
                    {m.role === "assistant" && m.content && <button className="copy-btn" onClick={() => copy(m.content, i)}>{copied === i ? <Check size={14}/> : <Copy size={14}/>} {copied === i ? "Copied" : "Copy"}</button>}
                  </div>
                </article>
              ))}
              <div ref={endRef}/>
            </div>
          )}
        </div>

        <div className="composer-wrap">
          {error && <div className="error-banner">{error}</div>}
          <div className="composer">
            <textarea ref={textareaRef} value={input} onChange={e => setInput(e.target.value)} placeholder="Message Eclipse..." rows={1}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              onInput={e => { const t = e.currentTarget; t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 180) + "px"; }}/>
            <div className="composer-bottom">
              <div className="composer-hint"><span>↵</span> to send <span className="hint-sep">·</span> shift + ↵ for new line</div>
              <button className={`send-btn ${busy ? "stop" : ""}`} onClick={busy ? stop : () => send()} disabled={!busy && !input.trim()} aria-label={busy ? "Stop generating" : "Send message"}>
                {busy ? <span className="stop-square"/> : <ArrowUp size={18}/>}
              </button>
            </div>
          </div>
          <div className="disclaimer">Eclipse can make mistakes. Verify important information.</div>
        </div>
      </section>
      {mobileSidebar && <button className="mobile-backdrop" onClick={() => setMobileSidebar(false)} aria-label="Close menu"/>}
    </main>
  );
}