"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import styles from "./Chat.module.scss";

/**
 * Chat Page (App Router)
 * - SSE streaming from GET /api/chat?q=...&sessionId=...
 * - POST fallback to /api/chat (body: { query, sessionId })
 * - History fetch GET /api/history/:sessionId
 * - Reset via DELETE /api/history/:sessionId
 *
 * Make sure NEXT_PUBLIC_API_ORIGIN is set to your backend base URL (e.g. http://localhost:3000)
 */

const API = process.env.NEXT_PUBLIC_API_ORIGIN || "";

export default function ChatPage() {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]); // { role: 'user'|'assistant', text: string }
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const esRef = useRef(null);
  const bottomRef = useRef(null);

  // Create or restore session
  useEffect(() => {
    const stored = localStorage.getItem("rag_session_id");
    if (stored) {
      setSessionId(stored);
      fetchHistory(stored);
    } else {
      createSession();
    }
    return () => {
      if (esRef.current) {
        try { esRef.current.close(); } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // autoscroll on messages change
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping]);

  async function createSession() {
    try {
      const res = await axios.post(`${API}/api/session`);
      const id = res?.data?.sessionId || crypto.randomUUID();
      localStorage.setItem("rag_session_id", id);
      setSessionId(id);
    } catch (err) {
      const id = crypto.randomUUID();
      localStorage.setItem("rag_session_id", id);
      setSessionId(id);
    }
  }

  async function fetchHistory(id) {
    try {
      // primary history endpoint
      const res = await axios.get(`${API}/api/history/${id}`);
      if (Array.isArray(res.data)) {
        setMessages(res.data);
        return;
      }
    } catch { /* try fallback */ }

    try {
      const res2 = await axios.get(`${API}/api/session/${id}/history`);
      const history = res2?.data?.history || [];
      setMessages(history);
    } catch {
      // nothing
    }
  }

  async function resetSession() {
    if (!sessionId) return;
    try {
      await axios.delete(`${API}/api/history/${sessionId}`);
    } catch {
      try {
        await axios.post(`${API}/api/session/${sessionId}/reset`);
      } catch {}
    }
    setMessages([]);
  }

  // Append message helper (keeps immutability)
  function appendMessage(msg) {
    setMessages((prev) => [...prev, msg]);
  }

  // Replace last assistant (used to update streaming partial)
  function replaceLastAssistant(text) {
    setMessages((prev) => {
      const copy = prev.slice();
      for (let i = copy.length - 1; i >= 0; i--) {
        if (copy[i].role === "assistant") {
          copy[i] = { role: "assistant", text };
          return copy;
        }
      }
      // if not found, just push
      copy.push({ role: "assistant", text });
      return copy;
    });
  }

  // SSE streaming handler
  function startSSE(query) {
    if (!sessionId) return fallbackFetch(query); // ensure session
    // close existing ES
    if (esRef.current) {
      try { esRef.current.close(); } catch {}
      esRef.current = null;
    }

    // open new EventSource
    const url = `${API}/api/chat?q=${encodeURIComponent(query)}&sessionId=${encodeURIComponent(sessionId)}`;
    const es = new EventSource(url, { withCredentials: false });
    esRef.current = es;
    let accumulated = "";

    es.onmessage = (e) => {
      // data chunks come as JSON string: { text: "..." }
      console.log("onmsg");
      
      try {
        const payload = JSON.parse(e.data);
        const chunk = payload?.text ?? "";
        accumulated += chunk;
        console.log("accumulated", accumulated);
        
        replaceLastAssistant(accumulated);
      } catch (err) {
        // if parse fails, try append raw
        accumulated += e.data;
        replaceLastAssistant(accumulated);
      }
    };

    es.addEventListener("end", () => {
      setIsTyping(false);
      try { es.close(); } catch {}
      esRef.current = null;
    });

    es.onerror = (err) => {
      // fallback to POST if SSE errors
      try { es.close(); } catch {}
      esRef.current = null;
      setIsTyping(false);
    //   fallbackFetch(query);
    };
  }

  // POST fallback (non-streaming)
  async function fallbackFetch(query) {
    if (!sessionId) {
      // create a session first
      await createSession();
    }
    setIsTyping(true);
    try {
      const res = await axios.post(`${API}/api/chat`, { query, sessionId });
      const answer = res?.data?.text ?? "No answer.";
      replaceLastAssistant(answer);
    } catch (err) {
      replaceLastAssistant("Error: failed to get a response.");
    } finally {
      setIsTyping(false);
    }
  }

  // Primary send function
  async function sendMessage() {
    const trimmed = input?.trim();
    if (!trimmed) return;
    // push user message
    appendMessage({ role: "user", text: trimmed });
    // push assistant placeholder (will be updated by SSE/fallback)
    appendMessage({ role: "assistant", text: "" });
    setInput("");
    setIsTyping(true);

    await fallbackFetch(trimmed);
    return;
    // Try SSE first if supported
    if (typeof window !== "undefined" && "EventSource" in window) {
      startSSE(trimmed);
      // Note: server will record history; we don't double-post a message here.
    } else {
      // fallback
      await fallbackFetch(trimmed);
    }
  }

  // simple helper to render markdown safely
  function renderMessage(m) {
    const text = m?.text ?? "";
    return <ReactMarkdown>{text}</ReactMarkdown>;
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>RAG Chat</h1>
        <div className={styles.headerRight}>
          <button className={styles.resetBtn} onClick={resetSession}>Reset</button>
          <div className={styles.sessionId} title={sessionId}>{sessionId ? `Session: ${sessionId.slice(0,8)}` : "No session"}</div>
        </div>
      </header>

      <main className={styles.container}>
        <div className={styles.chatBox}>
          {messages.length === 0 && !isTyping && (
            <div className={styles.emptyHint}>Ask about the news — try “Tell me about the latest headlines”.</div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? styles.msgRowUser : styles.msgRowBot}>
              <div className={m.role === "user" ? styles.userBubble : styles.botBubble}>
                {/* render markdown for the message (bold, lists, links) */}
                <div className={styles.messageContent}>{renderMessage(m)}</div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className={styles.msgRowBot}>
              <div className={styles.botBubble}>
                <div className={styles.typingDots}>
                  <span className={styles.dot} />
                  <span className={styles.dot} />
                  <span className={styles.dot} />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <div className={styles.composer}>
          <input
            aria-label="Message"
            className={styles.input}
            placeholder="Ask about the news..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") sendMessage(); }}
          />
          <button className={styles.sendBtn} onClick={sendMessage}>Send</button>
        </div>
      </main>
    </div>
  );
}
