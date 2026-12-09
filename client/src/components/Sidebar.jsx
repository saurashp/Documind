import {
  Building2,
  FolderOpen,
  LogOut,
  MessageSquare,
  Plus,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_BADGE_STYLES = {
  ORG_ADMIN: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  MANAGER: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  MEMBER: "border-slate-600/60 bg-slate-800/80 text-slate-300",
};

const Sidebar = ({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-slate-800/90 text-cyan-300 border border-slate-700/80"
        : "text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent"
    }`;

  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950">
      {/* Brand + Org Badge */}
      <div className="border-b border-slate-800/80 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-bold">
            D
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-100">
              DocuMind
            </h1>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <Building2 className="h-3 w-3 text-cyan-400" />
              <span className="max-w-[160px] truncate">
                {user?.orgId?.name || "Workspace"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="space-y-1 p-3">
        <NavLink to="/" end className={navLinkClass}>
          <MessageSquare className="h-4 w-4" />
          <span>Chat Workspace</span>
        </NavLink>
        <NavLink to="/documents" className={navLinkClass}>
          <FolderOpen className="h-4 w-4" />
          <span>Document Vault</span>
        </NavLink>
        <NavLink to="/team" className={navLinkClass}>
          <Users className="h-4 w-4" />
          <span>Team Settings</span>
        </NavLink>
      </nav>

      {/* Chat History (shown when chat handlers are passed) */}
      {Array.isArray(chats) ? (
        <div className="flex min-h-0 flex-1 flex-col border-t border-slate-800/80 p-3">
          <button
            type="button"
            onClick={onNewChat}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>New Chat</span>
          </button>

          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recent Chats
          </p>

          <div className="flex-1 space-y-1 overflow-y-auto pr-1">
            {chats.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-500">
                No conversations yet.
              </p>
            ) : (
              chats.map((chat) => {
                const isActive = chat._id === activeChatId;
                return (
                  <div
                    key={chat._id}
                    className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition ${
                      isActive
                        ? "bg-slate-800/90 text-slate-100"
                        : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectChat(chat._id)}
                      className="flex-1 truncate text-left"
                      title={chat.title}
                    >
                      {chat.title || "Untitled Chat"}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat._id);
                      }}
                      className="ml-2 rounded p-1 text-slate-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                      title="Delete chat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* User Footer */}
      <div className="border-t border-slate-800/80 p-3">
        <div className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-slate-900/70 p-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-100">
              {user?.name}
            </p>
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                ROLE_BADGE_STYLES[user?.role] || ROLE_BADGE_STYLES.MEMBER
              }`}
            >
              <Shield className="h-2.5 w-2.5" />
              {user?.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
