import { FileUp, ShieldCheck, Upload, X } from "lucide-react";
import { useState } from "react";
import axiosInstance from "../api/axiosInstance";

const ROLE_OPTIONS = [
  { id: "ORG_ADMIN", label: "ORG_ADMIN", locked: true },
  { id: "MANAGER", label: "MANAGER", locked: false },
  { id: "MEMBER", label: "MEMBER", locked: false },
];

const UploadModal = ({ isOpen, onClose, onUploaded }) => {
  const [file, setFile] = useState(null);
  const [allowedRoles, setAllowedRoles] = useState(["ORG_ADMIN", "MANAGER"]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const toggleRole = (roleId) => {
    if (roleId === "ORG_ADMIN") return;
    setAllowedRoles((prev) =>
      prev.includes(roleId)
        ? prev.filter((r) => r !== roleId)
        : [...prev, roleId]
    );
  };

  const handleFileSelect = (selected) => {
    setError("");
    if (!selected) return;
    if (selected.type !== "application/pdf") {
      setError("Only PDF files are supported.");
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError("File size must be under 10 MB.");
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a PDF file.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("allowedRoles", JSON.stringify(allowedRoles));

      await axiosInstance.post("/api/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setFile(null);
      onUploaded?.();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Upload failed. Check AI service status."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-500/15 p-2 text-indigo-400">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Upload Knowledge PDF
              </h2>
              <p className="text-xs text-slate-400">
                Chunks are tagged with tenant &amp; role metadata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFileSelect(e.dataTransfer.files?.[0]);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
              dragging
                ? "border-cyan-400 bg-cyan-500/10"
                : "border-slate-700 bg-slate-950/60 hover:border-slate-600"
            }`}
          >
            <FileUp className="mb-2 h-8 w-8 text-cyan-400" />
            {file ? (
              <div>
                <p className="text-sm font-medium text-slate-100">{file.name}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {(file.size / 1024).toFixed(1)} KB, ready to ingest
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-200">
                  Drag &amp; drop PDF here, or{" "}
                  <span className="text-cyan-400">browse</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Max size 10 MB (PDF only)
                </p>
              </div>
            )}
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0])}
            />
          </label>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
              <span>Allowed Roles (RBAC)</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {ROLE_OPTIONS.map((role) => {
                const checked = allowedRoles.includes(role.id);
                return (
                  <label
                    key={role.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      checked
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700"
                    } ${role.locked ? "opacity-80" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={role.locked}
                      onChange={() => toggleRole(role.id)}
                      className="accent-cyan-400"
                    />
                    <span>{role.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                  <span>Ingesting...</span>
                </>
              ) : (
                <span>Upload &amp; Embed</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadModal;
