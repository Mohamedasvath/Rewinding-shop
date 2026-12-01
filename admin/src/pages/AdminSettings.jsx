import { useState, useEffect, useCallback, useMemo } from "react";
import api from "../api/axios";
import {
  Users, Layers, ShieldCheck, Plus, Trash2,
  Settings as SettingsIcon, UserPlus, Zap, Pencil,
  Activity, CheckCircle2, Copy, Hash, X,
  Search, RefreshCw, Server, Lock, Eye, EyeOff, KeyRound,
  ChevronRight,
} from "lucide-react";
import { toast } from "react-toastify";

/* ─── Stat card ──────────────────────────────────────────── */
function StatCard({ icon, iconBg, label, value, sub }) {
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md transition-shadow p-4 flex items-center gap-4">
      <div className={`${iconBg} p-3 rounded-xl shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
        <p className="text-xl font-black text-slate-900 mt-0.5 leading-tight">{value}</p>
        {sub && <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );
}

/* ─── Technician roster card ─────────────────────────────── */
function TechnicianSection({ technicians, onAdd, onDelete }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) return toast.warn("Enter a name");
    setBusy(true);
    await onAdd(name.trim());
    setName("");
    setBusy(false);
  };

  const avatarColors = [
    "bg-blue-100 text-blue-700", "bg-indigo-100 text-indigo-700",
    "bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700",
    "bg-cyan-100 text-cyan-700", "bg-emerald-100 text-emerald-700",
  ];

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-slate-50/80 border-b border-slate-200/80 px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl shadow-sm shadow-blue-200">
            <UserPlus size={16} className="text-white" />
          </div>
          <div>
            <h2 className="font-black text-slate-900 text-sm uppercase tracking-wider">Technician Roster</h2>
            <p className="text-[11px] text-slate-500 font-medium">Manage active workshop technicians</p>
          </div>
        </div>
        <span className="text-[11px] font-black text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
          {technicians.length}
        </span>
      </div>

      <div className="p-5 space-y-4 flex-1 flex flex-col">
        {/* Add input */}
        <div className="flex gap-2">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()}
            placeholder="Enter technician name..."
            className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
          />
          <button
            onClick={handleAdd}
            disabled={busy || !name.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-4 rounded-xl transition-all shadow-sm flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
          >
            {busy ? <RefreshCw size={14} className="animate-spin" /> : <><Plus size={15} /> Add</>}
          </button>
        </div>

        {/* List */}
        {technicians.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-slate-400">
            <Users size={26} className="opacity-30 mb-2" />
            <p className="text-xs font-medium">No technicians added yet.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {technicians.map((t, i) => (
              <div
                key={t._id}
                className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/70 border border-slate-200/70 rounded-xl hover:bg-white hover:border-blue-200 transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${avatarColors[i % avatarColors.length]}`}>
                    {t.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-semibold text-slate-800 text-sm truncate">{t.name}</span>
                </div>
                <button
                  onClick={() => onDelete(t._id, "tech")}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-70 sm:opacity-0 sm:group-hover:opacity-100"
                  title="Remove technician"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Workflow stages card ───────────────────────────────── */
function WorkflowSection({ statuses, onAdd, onDelete }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) return toast.warn("Enter a stage name");
    setBusy(true);
    await onAdd(name.trim());
    setName("");
    setBusy(false);
  };

  const stageColors = [
    "bg-slate-200 text-slate-700", "bg-blue-100 text-blue-700",
    "bg-amber-100 text-amber-700", "bg-purple-100 text-purple-700",
    "bg-cyan-100 text-cyan-700", "bg-orange-100 text-orange-700",
    "bg-emerald-100 text-emerald-700", "bg-teal-100 text-teal-700",
  ];

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-slate-50/80 border-b border-slate-200/80 px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-xl shadow-sm shadow-emerald-200">
            <Layers size={16} className="text-white" />
          </div>
          <div>
            <h2 className="font-black text-slate-900 text-sm uppercase tracking-wider">Workflow Stages</h2>
            <p className="text-[11px] text-slate-500 font-medium">Configure motor repair stages</p>
          </div>
        </div>
        <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
          {statuses.length}
        </span>
      </div>

      <div className="p-5 space-y-4 flex-1 flex flex-col">
        {/* Add input */}
        <div className="flex gap-2">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()}
            placeholder="New stage name..."
            className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-slate-400"
          />
          <button
            onClick={handleAdd}
            disabled={busy || !name.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-4 rounded-xl transition-all shadow-sm flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
          >
            {busy ? <RefreshCw size={14} className="animate-spin" /> : <><Plus size={15} /> Add</>}
          </button>
        </div>

        {/* Flow list */}
        {statuses.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-slate-400">
            <Layers size={26} className="opacity-30 mb-2" />
            <p className="text-xs font-medium">No stages defined yet.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {statuses.map((s, i) => (
              <div
                key={s._id}
                className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/70 border border-slate-200/70 rounded-xl hover:bg-white hover:border-emerald-200 transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${stageColors[i % stageColors.length]}`}>
                    {i + 1}
                  </span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-slate-800 text-sm truncate">{s.name}</span>
                    {s.name === "Completed" && (
                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                        Final
                      </span>
                    )}
                  </div>
                </div>
                {s.name !== "Completed" && (
                  <button
                    onClick={() => onDelete(s._id, "status")}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-70 sm:opacity-0 sm:group-hover:opacity-100"
                    title="Remove stage"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Tracking Codes section ─────────────────────────────── */
function TrackingSection({ services, onEditTracking, onDeleteTracking }) {
  const [search, setSearch]       = useState("");
  const [copiedId, setCopiedId]   = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");

  const filtered = useMemo(() => {
    const t = search.trim().toLowerCase();
    if (!t) return services;
    return services.filter(s =>
      (s.customerName || "").toLowerCase().includes(t) ||
      (s.srfNumber    || "").toLowerCase().includes(t) ||
      (s.trackingCode || "").toLowerCase().includes(t)
    );
  }, [services, search]);

  const handleCopy = (id, code) => {
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopiedId(id);
      toast.success("Tracking code copied ✓");
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => toast.error("Copy failed"));
  };

  const handleStartEdit = (svc) => {
    setEditingId(svc._id);
    setEditValue(svc.trackingCode || "");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleSaveEdit = async (id) => {
    const trimmed = editValue.trim().toUpperCase();
    if (!trimmed) {
      toast.warn("Tracking code cannot be empty. Use Delete to remove it.");
      return;
    }
    await onEditTracking(id, trimmed);
    setEditingId(null);
    setEditValue("");
  };

  const handleDelete = (svc) => {
    if (!svc.trackingCode) return;
    const msg = `Are you sure you want to delete the tracking code "${svc.trackingCode}" for customer "${svc.customerName || "Unknown"}" (SRF: ${svc.srfNumber})?\n\nThis will remove the tracking code from this service record. The service record itself will NOT be deleted.`;
    if (!window.confirm(msg)) return;
    onDeleteTracking(svc._id, svc.trackingCode);
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl">
            <Hash size={16} className="text-white" />
          </div>
          <div>
            <h2 className="font-black text-white text-sm uppercase tracking-wider">Tracking Codes</h2>
            <p className="text-[11px] text-slate-400 font-medium">
              Showing {filtered.length} of {services.length} service records
            </p>
          </div>
        </div>
        <div className="relative sm:w-64 w-full">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search customer, SRF, code..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full font-medium transition-all"
          />
        </div>
      </div>

      {/* Column headers */}
      <div className="hidden sm:grid grid-cols-12 items-center px-5 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="col-span-1 text-[10px] font-black uppercase tracking-widest text-slate-400">#</div>
        <div className="col-span-3 text-[10px] font-black uppercase tracking-widest text-slate-500">Customer</div>
        <div className="col-span-2 text-[10px] font-black uppercase tracking-widest text-slate-500">SRF No.</div>
        <div className="col-span-3 text-[10px] font-black uppercase tracking-widest text-slate-500">Tracking Code</div>
        <div className="col-span-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Actions</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Hash size={28} className="text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No records found</p>
          </div>
        ) : (
          filtered.map((svc, idx) => {
            const isCopied  = copiedId  === svc._id;
            const isEditing = editingId === svc._id;
            return (
              <div
                key={svc._id}
                className="sm:grid sm:grid-cols-12 flex flex-col gap-2 sm:gap-0 items-start sm:items-center px-5 py-3 hover:bg-slate-50/90 transition-colors"
              >
                {/* # */}
                <div className="hidden sm:block col-span-1">
                  <span className="text-xs font-bold text-slate-400">{idx + 1}</span>
                </div>

                {/* Customer */}
                <div className="sm:col-span-3 min-w-0 pr-2 w-full">
                  <div className="flex items-center gap-2">
                    <span className="sm:hidden text-[10px] font-black text-slate-400 shrink-0">{idx + 1}.</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-sm truncate">{svc.customerName || "—"}</p>
                      {svc.phone && <p className="text-[11px] text-slate-400 truncate">{svc.phone}</p>}
                    </div>
                  </div>
                </div>

                {/* SRF */}
                <div className="sm:col-span-2 pr-2">
                  <span className="font-mono font-bold text-xs text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg inline-block max-w-full truncate">
                    {svc.srfNumber || "—"}
                  </span>
                </div>

                {/* Tracking Code */}
                <div className="sm:col-span-3 pr-2 w-full">
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") handleSaveEdit(svc._id);
                          if (e.key === "Escape") handleCancelEdit();
                        }}
                        autoFocus
                        className="flex-1 font-mono font-bold text-xs px-2.5 py-1.5 rounded-lg border border-blue-400 bg-blue-50 text-blue-900 outline-none focus:ring-2 focus:ring-blue-200 uppercase min-w-0"
                        placeholder="Enter code..."
                      />
                      <button
                        onClick={() => handleSaveEdit(svc._id)}
                        className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-all shrink-0"
                        title="Save"
                      >
                        <CheckCircle2 size={13} />
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="p-1.5 bg-slate-200 hover:bg-slate-300 text-slate-600 rounded-lg transition-all shrink-0"
                        title="Cancel"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <span className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg inline-block max-w-full truncate ${
                      svc.trackingCode
                        ? "text-blue-700 bg-blue-50 border border-blue-200"
                        : "text-slate-400 bg-slate-50 border border-slate-200"
                    }`}>
                      {svc.trackingCode || "—"}
                    </span>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="sm:col-span-3 flex items-center justify-end gap-1.5 w-full sm:w-auto">
                  {!isEditing && (
                    <>
                      <button
                        onClick={() => handleStartEdit(svc)}
                        disabled={!svc.trackingCode}
                        title="Edit tracking code"
                        className="p-1.5 rounded-lg transition-all disabled:opacity-25 disabled:cursor-not-allowed text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-200"
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        onClick={() => handleDelete(svc)}
                        disabled={!svc.trackingCode}
                        title="Delete tracking code"
                        className="p-1.5 rounded-lg transition-all disabled:opacity-25 disabled:cursor-not-allowed text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200"
                      >
                        <Trash2 size={14} />
                      </button>

                      <button
                        onClick={() => handleCopy(svc._id, svc.trackingCode)}
                        disabled={!svc.trackingCode}
                        title="Copy tracking code"
                        className={
                          "p-1.5 rounded-lg transition-all disabled:opacity-25 disabled:cursor-not-allowed border " +
                          (isCopied
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                            : "text-slate-500 border-transparent hover:text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200")
                        }
                      >
                        {isCopied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between">
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
          Customer service tracking identifiers
        </p>
        <p className="text-[10px] text-slate-400 font-medium hidden sm:block">
          Click pencil to edit or copy to share
        </p>
      </div>
    </section>
  );
}

/* ─── Section Password Management Card ───────────────────── */
function SectionPasswordCard({ sectionKey, title, description, accent, status, onSave, onRemove }) {
  const [newPass,     setNewPass]     = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass,    setShowPass]    = useState(false);
  const [busy,        setBusy]        = useState(false);
  const [confirmRem,  setConfirmRem]  = useState(false);

  const isConfigured = !!status?.configured;
  const isOpen       = !!status?.allowOpenWithoutPassword;

  const badgeCls = isConfigured
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : isOpen
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-slate-100 text-slate-600 border-slate-200";

  const badgeLabel = isConfigured
    ? "Password Active"
    : isOpen
      ? "Open (No Password)"
      : "Not Configured";

  const iconBg = accent === "indigo"
    ? "bg-indigo-600 shadow-indigo-200"
    : "bg-blue-600 shadow-blue-200";

  const mismatch = confirmPass.length > 0 && newPass.trim() !== confirmPass.trim();

  const handleSave = async (e) => {
    e.preventDefault();
    if (newPass.trim().length < 4) {
      return toast.warn("Password must be at least 4 characters");
    }
    if (newPass.trim() !== confirmPass.trim()) {
      return toast.error("Passwords do not match");
    }
    setBusy(true);
    const ok = await onSave(sectionKey, newPass.trim());
    if (ok) {
      setNewPass("");
      setConfirmPass("");
    }
    setBusy(false);
  };

  const handleRemove = async (allowOpen) => {
    setBusy(true);
    await onRemove(sectionKey, allowOpen);
    setConfirmRem(false);
    setBusy(false);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-slate-50/90 border-b border-slate-200/80 px-5 py-4 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <div className={`${iconBg} p-2 rounded-xl shadow-sm`}>
            <KeyRound size={16} className="text-white" />
          </div>
          <div>
            <h3 className="font-black text-slate-900 text-sm tracking-tight">{title}</h3>
            <p className="text-[11px] text-slate-500 font-medium">{description}</p>
          </div>
        </div>
        <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${badgeCls}`}>
          {badgeLabel}
        </span>
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3.5">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              {isConfigured ? "New Password" : "Set Password"}
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPass ? "text" : "password"}
                value={newPass}
                onChange={e => setNewPass(e.target.value)}
                placeholder="Minimum 4 characters..."
                className="w-full px-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                title={showPass ? "Hide" : "Show"}
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Confirm Password
            </label>
            <input
              type={showPass ? "text" : "password"}
              value={confirmPass}
              onChange={e => setConfirmPass(e.target.value)}
              placeholder="Re-enter password..."
              className={`mt-1.5 w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-slate-800 outline-none focus:bg-white focus:ring-2 transition-all placeholder:text-slate-400 ${
                mismatch
                  ? "border-red-300 focus:ring-red-500/20 focus:border-red-400"
                  : "border-slate-200 focus:ring-blue-500/20 focus:border-blue-500"
              }`}
            />
            {mismatch && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">Passwords do not match</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 flex-wrap">
          <button
            type="submit"
            disabled={busy || !newPass.trim() || !confirmPass.trim() || mismatch}
            className="flex-1 bg-slate-900 hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 text-white py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-1.5"
          >
            <Lock size={13} />
            {busy ? "Saving..." : isConfigured ? "Change Password" : "Add Password"}
          </button>

          {isConfigured && (
            <button
              type="button"
              onClick={() => setConfirmRem(true)}
              disabled={busy}
              className="px-3.5 py-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
            >
              Remove Password
            </button>
          )}
        </div>
      </form>

      {/* Explicit confirmation before removing password */}
      {confirmRem && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 border border-slate-200">
            <h3 className="font-black text-slate-900 uppercase text-sm tracking-wide">
              Remove {title}?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Choose how access should behave after removing the current password:
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRemove(false)}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all"
              >
                <p className="text-xs font-black text-slate-900 uppercase">
                  Remove &amp; Keep Page Locked (Recommended)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Clears the old password while keeping the page protected until you set a new password.
                </p>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRemove(true)}
                className="w-full text-left p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 hover:bg-amber-50 transition-all"
              >
                <p className="text-xs font-black text-amber-800 uppercase">
                  Remove &amp; Allow Open Admin Access
                </p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  Allows authenticated Admins to open this page directly without a passcode prompt.
                </p>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setConfirmRem(false)}
              className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════════ */
export default function AdminSettings() {
  const [technicians, setTechnicians] = useState([]);
  const [statuses,    setStatuses]    = useState([]);
  const [services,    setServices]    = useState([]);
  const [pwStatus,    setPwStatus]    = useState({
    customerDirectory: { configured: false, allowOpenWithoutPassword: false },
    qualityRecordView: { configured: false, allowOpenWithoutPassword: false },
  });
  const [showPwModal, setShowPwModal] = useState(false);
  const [loading,     setLoading]     = useState(true);

  const fetchPasswordStatuses = useCallback(async () => {
    try {
      const [cdRes, qrRes] = await Promise.all([
        api.get("/settings/passwords/customerDirectory"),
        api.get("/settings/passwords/qualityRecordView"),
      ]);
      setPwStatus({
        customerDirectory: cdRes.data || { configured: false, allowOpenWithoutPassword: false },
        qualityRecordView: qrRes.data || { configured: false, allowOpenWithoutPassword: false },
      });
    } catch {
      /* Keep current status silently on initial load */
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [t, s, svc] = await Promise.all([
        api.get("/technicians"),
        api.get("/status"),
        api.get("/service"),
      ]);
      setTechnicians(t.data || []);
      setStatuses(s.data || []);
      setServices(svc.data || []);
      await fetchPasswordStatuses();
    } catch {
      toast.error("Failed to sync settings");
    } finally {
      setLoading(false);
    }
  }, [fetchPasswordStatuses]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* ── Add handlers ── */
  const handleAdd = async (type, name) => {
    const endpoint = type === "tech" ? "/technicians" : "/status";
    try {
      await api.post(endpoint, { name });
      await fetchAll();
      toast.success(`"${name}" added`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Operation failed");
    }
  };

  /* ── Delete handlers ── */
  const handleDelete = async (id, type) => {
    if (!window.confirm(`Remove this ${type === "tech" ? "technician" : "stage"}?`)) return;
    const endpoint = type === "tech" ? "/technicians" : "/status";
    try {
      await api.delete(`${endpoint}/${id}`);
      await fetchAll();
      toast.success("Removed");
    } catch {
      toast.error("Delete failed");
    }
  };

  /* ── Edit Tracking Code ── */
  const handleEditTracking = async (serviceId, newTrackingCode) => {
    try {
      await api.put(`/service/${serviceId}`, { trackingCode: newTrackingCode });
      await fetchAll();
      toast.success(`Tracking code updated to "${newTrackingCode}"`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update tracking code");
    }
  };

  /* ── Delete Tracking Code (clears it, does NOT delete the service record) ── */
  const handleDeleteTracking = async (serviceId, oldCode) => {
    try {
      await api.put(`/service/${serviceId}`, { trackingCode: "" });
      await fetchAll();
      toast.success(`Tracking code "${oldCode}" removed`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete tracking code");
    }
  };

  /* ── Save / Change Section Password ── */
  const handleSaveSectionPassword = async (section, password) => {
    try {
      const { data } = await api.post(`/settings/passwords/${section}`, { password });
      setPwStatus(prev => ({ ...prev, [section]: data.status }));
      toast.success("Password saved securely ✓");
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save password");
      return false;
    }
  };

  /* ── Remove Section Password ── */
  const handleRemoveSectionPassword = async (section, allowOpen) => {
    try {
      const { data } = await api.delete(`/settings/passwords/${section}`, {
        data: { allowOpen },
      });
      setPwStatus(prev => ({ ...prev, [section]: data.status }));
      toast.success(data.message || "Password removed");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to remove password");
    }
  };

  /* ── Open Password Management Modal ── */
  const openPasswordModal = async () => {
    setShowPwModal(true);
    await fetchPasswordStatuses();
  };

  const activeLocksCount =
    (pwStatus.customerDirectory?.configured ? 1 : 0) +
    (pwStatus.qualityRecordView?.configured ? 1 : 0);

  /* ── Loading ── */
  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-600" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Loading Settings...</p>
      </div>
    </div>
  );

  /* ════════════════ RENDER ══════════════════════════════════ */
  return (
    <div className="min-h-screen bg-slate-50 pb-12">

      {/* ── Top Bar ── */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 py-3.5 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 p-2.5 rounded-xl shadow-sm">
              <SettingsIcon size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-base md:text-lg font-black text-slate-900 tracking-tight uppercase">
                System Settings
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                Manage workforce, workflow stages, tracking &amp; access security
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openPasswordModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm"
            >
              <KeyRound size={14} />
              <span>Password Management</span>
              <span className="bg-white/15 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                {activeLocksCount}/2
              </span>
            </button>
            <button
              onClick={fetchAll}
              className="p-2.5 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-600 rounded-xl transition-all shadow-sm"
              title="Refresh Settings"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 md:px-6 pt-6 space-y-6">

        {/* ── Stats Overview ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={<Users size={20} className="text-blue-600" />}
            iconBg="bg-blue-50"
            label="Technicians"
            value={technicians.length}
            sub="Active roster members"
          />
          <StatCard
            icon={<Activity size={20} className="text-emerald-600" />}
            iconBg="bg-emerald-50"
            label="Workflow Stages"
            value={statuses.length}
            sub="Service pipeline steps"
          />
          <StatCard
            icon={<ShieldCheck size={20} className="text-amber-600" />}
            iconBg="bg-amber-50"
            label="Access Security"
            value={<span className="text-sm font-black">{activeLocksCount} of 2 Protected</span>}
            sub="Customer Dir & Q-Record View"
          />
        </div>

        {/* ── Security Banner Card (clean trigger without inline fields) ── */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="bg-slate-900 p-2.5 rounded-xl shrink-0">
              <Lock size={18} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Section Passcode Controls
              </h2>
              <div className="flex items-center gap-2 flex-wrap mt-1">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  pwStatus.customerDirectory?.configured
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : pwStatus.customerDirectory?.allowOpenWithoutPassword
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                }`}>
                  Customer Directory: {pwStatus.customerDirectory?.configured ? "Protected" : pwStatus.customerDirectory?.allowOpenWithoutPassword ? "Open" : "Not Set"}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  pwStatus.qualityRecordView?.configured
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : pwStatus.qualityRecordView?.allowOpenWithoutPassword
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                }`}>
                  Q-Record View: {pwStatus.qualityRecordView?.configured ? "Protected" : pwStatus.qualityRecordView?.allowOpenWithoutPassword ? "Open" : "Not Set"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openPasswordModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-blue-600 text-slate-800 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shrink-0"
          >
            <KeyRound size={14} />
            Manage Passwords
            <ChevronRight size={14} />
          </button>
        </div>

        {/* ── Technicians + Workflow side by side ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <TechnicianSection
            technicians={technicians}
            onAdd={(name) => handleAdd("tech", name)}
            onDelete={handleDelete}
          />
          <WorkflowSection
            statuses={statuses}
            onAdd={(name) => handleAdd("status", name)}
            onDelete={handleDelete}
          />
        </div>

        {/* ── Tracking codes (full width) ── */}
        <TrackingSection
          services={services}
          onEditTracking={handleEditTracking}
          onDeleteTracking={handleDeleteTracking}
        />

        {/* ── Password Management Modal ── */}
        {showPwModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-50 rounded-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-slate-900 p-2.5 rounded-xl">
                    <KeyRound size={18} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-sm md:text-base font-black text-slate-900 uppercase tracking-wider">
                      Password Management
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Configure independent hashed passwords for Customer Directory &amp; Quality Record View
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPwModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                  aria-label="Close Password Management"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
                <SectionPasswordCard
                  sectionKey="customerDirectory"
                  title="Customer Directory Password"
                  description="Controls access to Admin → Customer Directory"
                  accent="blue"
                  status={pwStatus.customerDirectory}
                  onSave={handleSaveSectionPassword}
                  onRemove={handleRemoveSectionPassword}
                />
                <SectionPasswordCard
                  sectionKey="qualityRecordView"
                  title="Quality Record View Password"
                  description="Controls access to Admin → Q-Record View"
                  accent="indigo"
                  status={pwStatus.qualityRecordView}
                  onSave={handleSaveSectionPassword}
                  onRemove={handleRemoveSectionPassword}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── System info footer ── */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-2xl shadow-lg overflow-hidden">
          <div className="px-6 py-3 border-b border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">System Status</span>
            </div>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Senthil Rewinding Works · Admin Console</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-700/50">
            <div className="flex items-center gap-4 px-6 py-4">
              <div className="bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl shrink-0">
                <Server size={18} className="text-blue-400" />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Version</p>
                <p className="text-base font-black text-white">v2.4.0</p>
                <p className="text-[9px] text-slate-500 font-semibold mt-0.5">Workshop Management Suite</p>
              </div>
            </div>

            <div className="flex items-center gap-4 px-6 py-4">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl shrink-0">
                <Zap size={18} className="text-emerald-400 fill-emerald-400" />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">System Status</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                  <p className="text-base font-black text-emerald-400">Live &amp; Active</p>
                </div>
                <p className="text-[9px] text-slate-500 font-semibold mt-0.5">All services operational</p>
              </div>
            </div>

            <div className="flex items-center gap-4 px-6 py-4">
              <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl shrink-0">
                <Lock size={18} className="text-amber-400" />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Security</p>
                <p className="text-base font-black text-white">JWT + Bcrypt</p>
                <p className="text-[9px] text-slate-500 font-semibold mt-0.5">Hashed access &amp; token auth</p>
              </div>
            </div>
          </div>

          <div className="px-6 py-2.5 bg-slate-950/40 border-t border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-1">
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
              © {new Date().getFullYear()} Senthil Rewinding Works — All Rights Reserved
            </p>
            <p className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">
              Authorized Admin Access Only
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
