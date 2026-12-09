import { FileText, Plus, Shield, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import axiosInstance from "../api/axiosInstance";
import Sidebar from "../components/Sidebar";
import UploadModal from "../components/UploadModal";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGE = {
  READY: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  PROCESSING: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  FAILED: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const DocumentVault = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [error, setError] = useState("");

  const canManage = user?.role === "ORG_ADMIN" || user?.role === "MANAGER";

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.get("/api/documents");
      setDocuments(res.data.documents || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleDelete = async (docId) => {
    try {
      await axiosInstance.delete(`/api/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete document.");
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-800/80 px-8 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              Document Vault
            </h2>
            <p className="text-xs text-slate-400">
              Showing documents accessible to{" "}
              <span className="font-semibold text-cyan-300">{user?.role}</span>
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              <span>Upload PDF</span>
            </button>
          )}
        </header>

        <main className="flex-1 overflow-y-auto p-8">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
              <span>Loading vault...</span>
            </div>
          ) : documents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-16 text-center">
              <FileText className="mb-3 h-10 w-10 text-slate-600" />
              <p className="text-sm font-medium text-slate-300">
                No accessible documents yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {canManage
                  ? "Upload a PDF to start indexing knowledge for your team."
                  : "Ask an ORG_ADMIN or MANAGER to upload documents for your role."}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Document</th>
                    <th className="px-5 py-3.5">Size</th>
                    <th className="px-5 py-3.5">Pages / Chunks</th>
                    <th className="px-5 py-3.5">Allowed Roles</th>
                    <th className="px-5 py-3.5">Status</th>
                    {canManage && <th className="px-5 py-3.5 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {documents.map((doc) => (
                    <tr
                      key={doc._id}
                      className="transition hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-cyan-400" />
                          <span className="font-medium text-slate-100">
                            {doc.fileName}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        {formatBytes(doc.fileSize)}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        {doc.totalPages} pages / {doc.totalChunks} chunks
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {doc.allowedRoles?.map((role) => (
                            <span
                              key={role}
                              className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300"
                            >
                              <Shield className="h-2.5 w-2.5 text-cyan-400" />
                              {role}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE[doc.status] || STATUS_BADGE.PROCESSING
                          }`}
                        >
                          {doc.status}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(doc._id)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                            title="Delete document"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={fetchDocuments}
      />
    </div>
  );
};

export default DocumentVault;
