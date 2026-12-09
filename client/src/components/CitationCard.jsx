import { FileText, X } from "lucide-react";

export const CitationPill = ({ citation, onClick }) => {
  return (
    <button
      type="button"
      onClick={() => onClick(citation)}
      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300 transition hover:border-cyan-400/60 hover:bg-cyan-500/20"
    >
      <FileText className="h-3.5 w-3.5 text-cyan-400" />
      <span className="max-w-[180px] truncate">{citation.fileName}</span>
      <span className="text-cyan-400/70">|</span>
      <span>Page {citation.pageNumber}</span>
    </button>
  );
};

export const CitationDrawer = ({ citation, onClose }) => {
  if (!citation) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                {citation.fileName}
              </h3>
              <p className="text-xs text-cyan-400">Page {citation.pageNumber}</p>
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

        <div className="mt-5 flex-1 overflow-y-auto">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
            Source Snippet
          </p>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-sm leading-relaxed text-slate-200">
            {citation.snippet || "No preview snippet available."}
          </div>
        </div>
      </div>
    </div>
  );
};
