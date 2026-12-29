"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUp,
  Check,
  Copy,
  Eraser,
  MessageSquare,
  PanelLeft,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  createNewConversation,
  deriveConversationTitle,
  generateId,
  loadConversations,
  saveConversations,
  type ChatMessage,
  type Conversation,
} from "@/lib/ai/conversations";
import { SUGGESTED_PROMPTS } from "@/lib/ai/prompts";
import { MarkdownMessage } from "./MarkdownMessage";
import { Badge } from "@/components/ui/Badge";

interface FileSureAiWorkspaceProps {
  companyId: string;
  companyName: string;
  shortName: string;
}

export function FileSureAiWorkspace({
  companyId,
  companyName,
  shortName,
}: FileSureAiWorkspaceProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attachContext, setAttachContext] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Hydrate conversations from localStorage on mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const loaded = loadConversations();
      if (loaded.length > 0) {
        setConversations(loaded);
        setActiveId(loaded[0].id);
      } else {
        const initial = createNewConversation(companyId);
        setConversations([initial]);
        setActiveId(initial.id);
        saveConversations([initial]);
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  useEffect(() => {
    if (!hydrated) return;
    saveConversations(conversations);
  }, [conversations, hydrated]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0] ?? null,
    [conversations, activeId]
  );

  // Auto-scroll on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, isStreaming]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    const created = createNewConversation(companyId);
    setConversations((prev) => [created, ...prev]);
    setActiveId(created.id);
    setErrorMsg(null);
    setHistoryOpen(false);
    textareaRef.current?.focus();
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = createNewConversation(companyId);
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleClearConversation = () => {
    if (!activeConversation || isStreaming) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              title: "New Chat",
              messages: [],
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );
    setErrorMsg(null);
  };

  const startRename = (c: Conversation) => {
    setEditingId(c.id);
    setEditingTitle(c.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: trimmed } : c))
      );
    }
    setEditingId(null);
  };

  const streamAssistantResponse = async (
    targetConversationId: string,
    historyForApi: ChatMessage[]
  ) => {
    setErrorMsg(null);
    setIsStreaming(true);

    const assistantMsgId = generateId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetConversationId
          ? {
              ...c,
              messages: [...historyForApi, assistantPlaceholder],
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          companyId,
          attachCompanyContext: attachContext,
        }),
      });

      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) message = errJson.error;
        } catch {
          // ignore JSON parse error
        }
        throw new Error(message);
      }

      if (!response.body) {
        throw new Error("Empty response stream from server.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const currentText = accumulated;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConversationId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: currentText } : m
                  ),
                }
              : c
          )
        );
      }

      if (!accumulated.trim()) {
        throw new Error("Gemini returned an empty response. Please try again.");
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reach FileSure AI. Please try again.";
      setErrorMsg(message);
      // Remove empty placeholder if nothing was streamed
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConversationId
            ? {
                ...c,
                messages: c.messages.filter(
                  (m) => !(m.id === assistantMsgId && m.content.trim() === "")
                ),
              }
            : c
        )
      );
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isStreaming || !activeConversation) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...activeConversation.messages, userMsg];
    const nextTitle =
      activeConversation.messages.length === 0
        ? deriveConversationTitle(text)
        : activeConversation.title;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              title: nextTitle,
              messages: nextMessages,
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );

    if (!overrideText) setInput("");
    await streamAssistantResponse(activeConversation.id, nextMessages);
  };

  const handleRegenerate = async () => {
    if (!activeConversation || isStreaming) return;
    const msgs = [...activeConversation.messages];
    if (msgs.length === 0) return;

    // Drop trailing assistant message if present
    const last = msgs[msgs.length - 1];
    const trimmedHistory = last.role === "assistant" ? msgs.slice(0, -1) : msgs;
    if (trimmedHistory.length === 0) return;

    await streamAssistantResponse(activeConversation.id, trimmedHistory);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const HistorySidebar = (
    <div className="flex h-full flex-col bg-[#FAFAFA] border-r border-zinc-200">
      <div className="flex items-center justify-between border-b border-zinc-200 p-3">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-sm bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New Chat
        </button>
        <button
          type="button"
          onClick={() => setHistoryOpen(false)}
          className="ml-2 md:hidden rounded-sm p-1 text-zinc-500 hover:bg-zinc-200/60"
          aria-label="Close chat history"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Conversations ({conversations.length})
        </div>
        {conversations.map((c) => {
          const isActive = c.id === activeConversation?.id;
          const isEditing = editingId === c.id;
          return (
            <div
              key={c.id}
              className={`group flex items-center justify-between rounded-sm px-2 py-1.5 text-xs transition-colors ${
                isActive
                  ? "bg-zinc-200/80 font-medium text-zinc-950"
                  : "text-zinc-600 hover:bg-zinc-200/40 hover:text-zinc-900"
              }`}
            >
              {isEditing ? (
                <input
                  type="text"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onBlur={() => commitRename(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename(c.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  autoFocus
                  aria-label="Rename conversation"
                  className="w-full rounded-xs border border-zinc-400 bg-white px-1.5 py-0.5 text-xs text-zinc-950 focus:outline-none"
                />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      setHistoryOpen(false);
                      setErrorMsg(null);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span className="truncate">{c.title}</span>
                  </button>
                  <div className="ml-1 hidden shrink-0 items-center gap-0.5 group-hover:flex">
                    <button
                      type="button"
                      onClick={() => startRename(c)}
                      aria-label={`Rename ${c.title}`}
                      className="rounded-xs p-1 text-zinc-400 hover:bg-zinc-300/60 hover:text-zinc-800"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteConversation(c.id)}
                      aria-label={`Delete ${c.title}`}
                      className="rounded-xs p-1 text-zinc-400 hover:bg-rose-100 hover:text-rose-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const messages = activeConversation?.messages ?? [];

  return (
    <div className="relative flex h-[calc(100vh-11rem)] min-h-[540px] w-full overflow-hidden border border-zinc-200 bg-white">
      {/* Desktop Conversation Sidebar */}
      <aside className="hidden md:block md:w-64 md:shrink-0">
        {HistorySidebar}
      </aside>

      {/* Mobile Conversation Drawer */}
      {historyOpen && (
        <div
          className="absolute inset-0 z-20 flex md:hidden bg-zinc-950/25"
          onClick={() => setHistoryOpen(false)}
        >
          <aside
            className="h-full w-64 bg-[#FAFAFA]"
            onClick={(e) => e.stopPropagation()}
          >
            {HistorySidebar}
          </aside>
        </div>
      )}

      {/* Main Chat Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Chat Sub-Header */}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="md:hidden rounded-sm border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-50"
              aria-label="Open conversations"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <Sparkles className="h-4 w-4 shrink-0 text-zinc-900" />
            <span className="truncate text-xs font-semibold text-zinc-950">
              {activeConversation?.title || "FileSure AI"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAttachContext((v) => !v)}
              aria-pressed={attachContext}
              className={`rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors ${
                attachContext
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                  : "border-zinc-200 bg-zinc-50 text-zinc-500"
              }`}
              title={`Toggle ${companyName} filing context`}
            >
              {attachContext
                ? `Context: ${shortName}`
                : "Context: General BI"}
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearConversation}
                disabled={isStreaming}
                className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 disabled:opacity-40"
              >
                <Eraser className="h-3 w-3" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Messages / Welcome Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-6 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-zinc-950 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950">
                Hello! I&apos;m FileSure AI.
              </h2>
              <p className="mt-2 max-w-lg text-xs leading-relaxed text-zinc-600">
                Your intelligent business research assistant. Ask me anything
                about companies, markets, competitors, financial performance,
                business strategies, or corporate intelligence.
              </p>

              <div className="mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-2 text-left">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSend(prompt)}
                    className="rounded-sm border border-zinc-200 bg-zinc-50/50 px-3 py-2.5 text-xs text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-white hover:text-zinc-950"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isLastAssistant =
                  !isUser && idx === messages.length - 1;
                const isCurrentlyStreamingThis =
                  isLastAssistant && isStreaming && msg.content === "";

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-sm bg-zinc-950 px-3.5 py-2.5 text-[13px] leading-relaxed text-white whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-zinc-200 bg-zinc-50 text-[10px] font-semibold text-zinc-900">
                      FS
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      {isCurrentlyStreamingThis ? (
                        <div className="flex items-center gap-2 py-1 text-xs text-zinc-500">
                          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-zinc-900" />
                          Analyzing and preparing response…
                        </div>
                      ) : (
                        <MarkdownMessage content={msg.content} />
                      )}

                      {!isStreaming && msg.content && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 px-2 py-0.5 text-[11px] text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>

                          {isLastAssistant && (
                            <button
                              type="button"
                              onClick={() => void handleRegenerate()}
                              className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 px-2 py-0.5 text-[11px] text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Regenerate
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {errorMsg && (
                <div className="flex items-start justify-between gap-3 border-l-2 border-rose-500 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-800">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                    <span>{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRegenerate()}
                    className="shrink-0 font-medium underline underline-offset-2 hover:text-rose-950"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Centered Bottom Composer */}
        <div className="border-t border-zinc-200 bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-end gap-2 rounded-sm border border-zinc-300 bg-white p-2 focus-within:border-zinc-950">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Ask FileSure AI about ${shortName}, competitors, ratios, or business strategy…`}
                aria-label="Message FileSure AI"
                className="max-h-44 flex-1 resize-none bg-transparent px-1 py-1 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none sm:text-[13px]"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Stop generating"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-zinc-900 text-white hover:bg-zinc-800"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={input.trim().length === 0}
                  aria-label="Send message"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-zinc-950 text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-400">
              <span>
                Enter to send · Shift + Enter for new line · Powered by Google
                Gemini
              </span>
              <Badge tone="neutral" className="text-[10px]">
                No real-time web browsing
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
