import { Bot, MessageSquare, Send, Shield } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import axiosInstance from "../api/axiosInstance";
import { CitationDrawer, CitationPill } from "../components/CitationCard";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";

const ROLE_HEADER_STYLES = {
  ORG_ADMIN: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  MANAGER: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  MEMBER: "border-slate-700 bg-slate-800/80 text-slate-300",
};

const ChatWorkspace = () => {
  const { user } = useAuth();

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [selectedCitation, setSelectedCitation] = useState(null);

  const bottomRef = useRef(null);

  const loadChats = useCallback(async () => {
    try {
      const res = await axiosInstance.get("/api/chat");
      setChats(res.data.chats || []);
    } catch {
      // handled by interceptor
    }
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleSelectChat = async (chatId) => {
    setError("");
    try {
      const res = await axiosInstance.get(`/api/chat/${chatId}`);
      setActiveChatId(chatId);
      setMessages(res.data.chat?.messages || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load chat.");
    }
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setMessages([]);
    setError("");
  };

  const handleDeleteChat = async (chatId) => {
    try {
      await axiosInstance.delete(`/api/chat/${chatId}`);
      setChats((prev) => prev.filter((c) => c._id !== chatId));
      if (activeChatId === chatId) {
        handleNewChat();
      }
    } catch {
      setError("Failed to delete chat.");
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || sending) return;

    setError("");
    setQuestion("");
    setMessages((prev) => [
      ...prev,
      { role: "user", content: trimmed, citations: [] },
    ]);
    setSending(true);

    try {
      const res = await axiosInstance.post("/api/chat/ask", {
        question: trimmed,
        ...(activeChatId ? { chatId: activeChatId } : {}),
      });

      const { chatId, answer, citations = [] } = res.data;
      setActiveChatId(chatId);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: answer, citations },
      ]);
      loadChats();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to get answer from AI service."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-6 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Permission-Aware RAG Assistant
            </h2>
            <p className="text-xs text-slate-400">
              Answers are strictly filtered to your workspace &amp; role
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              ROLE_HEADER_STYLES[user?.role] || ROLE_HEADER_STYLES.MEMBER
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Role: {user?.role}</span>
          </span>
        </header>

        {/* Messages Area */}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
              <div className="mb-4 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-cyan-400">
                <MessageSquare className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">
                Ask anything about your allowed documents
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                DocuMind searches only the PDFs your role (
                <span className="font-semibold text-cyan-300">{user?.role}</span>
                ) has permission to access, with exact page citations.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={idx}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {isUser ? (
                      <div className="max-w-[80%] rounded-2xl rounded-br-xs bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 px-4 py-3 text-sm text-slate-100">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="max-w-[88%] space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-500/40 bg-indigo-500/15 text-indigo-300">
                            <Bot className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1 rounded-2xl rounded-tl-xs border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm leading-relaxed text-slate-200">
                            <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-strong:text-cyan-300">
                              <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                          </div>
                        </div>

                        {msg.citations?.length > 0 && (
                          <div className="ml-10 flex flex-wrap gap-2">
                            {msg.citations.map((cit, cIdx) => (
                              <CitationPill
                                key={`${cit.fileName}-${cit.pageNumber}-${cIdx}`}
                                citation={cit}
                                onClick={setSelectedCitation}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-500/40 bg-indigo-500/15 text-indigo-300">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                      Searching authorized chunks &amp; generating cited answer...
                    </span>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {/* Bottom Prompt Bar */}
        <footer className="border-t border-slate-800/80 bg-slate-950 px-6 py-4">
          <div className="mx-auto max-w-3xl">
            {error && (
              <div className="mb-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}
            <form
              onSubmit={handleSend}
              className="flex items-end gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-2 focus-within:border-cyan-500/50"
            >
              <textarea
                rows={1}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask a question about your organization's documents..."
                className="max-h-36 flex-1 resize-none bg-transparent px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-hidden"
              />
              <button
                type="submit"
                disabled={sending || !question.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </footer>
      </div>

      <CitationDrawer
        citation={selectedCitation}
        onClose={() => setSelectedCitation(null)}
      />
    </div>
  );
};

export default ChatWorkspace;
