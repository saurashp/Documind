import { Lock, Mail, Ticket, User } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const TABS = [
  { id: "login", label: "Login" },
  { id: "register", label: "Create Workspace" },
  { id: "join", label: "Join Workspace" },
];

const AuthPage = () => {
  const { user, login, registerOrg, joinOrg } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    orgName: "",
    inviteCode: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    return <Navigate to="/" replace />;
  }

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (activeTab === "login") {
        await login({ email: form.email, password: form.password });
      } else if (activeTab === "register") {
        await registerOrg({
          name: form.name,
          email: form.email,
          password: form.password,
          orgName: form.orgName,
        });
      } else {
        await joinOrg({
          name: form.name,
          email: form.email,
          password: form.password,
          inviteCode: form.inviteCode,
        });
      }
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "Authentication failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-900/90 p-7 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-lg font-bold text-slate-950">
            D
          </div>
          <h1 className="text-xl font-bold text-slate-100">DocuMind</h1>
          <p className="mt-1 text-xs text-slate-400">
            Permission-Aware Enterprise RAG Workspace
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setError("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-slate-800 text-cyan-300 shadow-xs"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab !== "login" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          {activeTab === "register" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Workspace / Company Name
              </label>
              <input
                type="text"
                required
                value={form.orgName}
                onChange={(e) => updateField("orgName", e.target.value)}
                placeholder="Acme Corp"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
              />
            </div>
          )}

          {activeTab === "join" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Invite Code
              </label>
              <div className="relative">
                <Ticket className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  required
                  value={form.inviteCode}
                  onChange={(e) =>
                    updateField("inviteCode", e.target.value.toUpperCase())
                  }
                  placeholder="A1B2C3D4"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-2.5 pl-10 pr-3 font-mono text-sm uppercase text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/15 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
            ) : (
              <span>
                {activeTab === "login"
                  ? "Sign In"
                  : activeTab === "register"
                  ? "Create Workspace"
                  : "Join Workspace"}
              </span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthPage;
