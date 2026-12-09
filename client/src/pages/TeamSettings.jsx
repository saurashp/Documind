import { Check, Copy, RefreshCw, Shield, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import axiosInstance from "../api/axiosInstance";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";

const ROLES = ["ORG_ADMIN", "MANAGER", "MEMBER"];

const TeamSettings = () => {
  const { user, refreshUser } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "ORG_ADMIN";
  const inviteCode = user?.orgId?.inviteCode || "";

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.get("/api/org/members");
      setMembers(res.data.members || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleCopy = async () => {
    if (!inviteCode) return;
    await navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError("");
    try {
      await axiosInstance.post("/api/org/invite-code/regenerate");
      await refreshUser();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to regenerate invite code."
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    setUpdatingId(memberId);
    setError("");
    try {
      const res = await axiosInstance.patch(
        `/api/org/members/${memberId}/role`,
        { role: newRole }
      );
      const updated = res.data.member;
      setMembers((prev) =>
        prev.map((m) => (m._id === memberId ? updated : m))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update role.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="border-b border-slate-800/80 px-8 py-5">
          <h2 className="text-lg font-semibold text-slate-100">
            Team &amp; Workspace Settings
          </h2>
          <p className="text-xs text-slate-400">
            Manage invite codes and role-based access for{" "}
            <span className="font-semibold text-cyan-300">
              {user?.orgId?.name}
            </span>
          </p>
        </header>

        <main className="flex-1 space-y-6 overflow-y-auto p-8">
          {/* Invite Code Card */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Workspace Invite Code
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Share this code so teammates can join via the &quot;Join
                  Workspace&quot; tab.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-cyan-500/30 bg-slate-950 px-4 py-2 font-mono text-sm font-bold tracking-widest text-cyan-300">
                  {inviteCode || "--------"}
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    disabled={regenerating}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/25 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        regenerating ? "animate-spin" : ""
                      }`}
                    />
                    <span>Regenerate Code</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Members Table */}
          <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
            <div className="flex items-center gap-2 border-b border-slate-800 px-6 py-4">
              <Users className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                Team Members ({members.length})
              </h3>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-slate-400">
                Loading members...
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-3.5">Name</th>
                    <th className="px-6 py-3.5">Email</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {members.map((member) => {
                    const isSelf = member._id === user?._id;
                    return (
                      <tr
                        key={member._id}
                        className="transition hover:bg-slate-800/30"
                      >
                        <td className="px-6 py-4 font-medium text-slate-100">
                          {member.name}
                          {isSelf && (
                            <span className="ml-2 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                              You
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-400">
                          {member.email}
                        </td>
                        <td className="px-6 py-4">
                          {isAdmin && !isSelf ? (
                            <select
                              value={member.role}
                              disabled={updatingId === member._id}
                              onChange={(e) =>
                                handleRoleChange(member._id, e.target.value)
                              }
                              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:outline-hidden disabled:opacity-50"
                            >
                              {ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                              <Shield className="h-3 w-3 text-cyan-400" />
                              {member.role}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-400">
                          {new Date(member.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};

export default TeamSettings;
