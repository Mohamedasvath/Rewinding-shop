import { useState, useEffect } from "react";
import api from "../api/axios";
import { toast } from "react-toastify";
import {
  Plus, Edit3, Trash2, HardHat, ToggleLeft, ToggleRight,
  X, Loader2, KeyRound, Eye, EyeOff, Search
} from "lucide-react";

/* ══════════════════════════════════════════════
   WORKER MANAGEMENT  –  Admin Only
══════════════════════════════════════════════ */
export default function WorkerManagement() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  /* Modal state */
  const [modal, setModal] = useState(null); // null | "add" | "edit" | "delete" | "resetPin"
  const [selected, setSelected] = useState(null);

  /* Form */
  const [form, setForm] = useState({ name: "", phone: "", pin: "", isActive: true });
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /* ── Fetch workers ── */
  const fetchWorkers = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/admin/workers");
      setWorkers(data);
    } catch {
      toast.error("Failed to load workers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWorkers(); }, []);

  /* ── Open modal helpers ── */
  const openAdd = () => {
    setForm({ name: "", phone: "", pin: "", isActive: true });
    setShowPin(false);
    setModal("add");
  };

  const openEdit = (w) => {
    setSelected(w);
    setForm({ name: w.name, phone: w.phone, pin: "", isActive: w.isActive });
    setShowPin(false);
    setModal("edit");
  };

  const openDelete = (w) => { setSelected(w); setModal("delete"); };
  const closeModal = () => { setModal(null); setSelected(null); };

  /* ── Toggle active ── */
  const toggleActive = async (w) => {
    try {
      await api.put(`/admin/workers/${w._id}`, { isActive: !w.isActive });
      toast.success(`Worker ${!w.isActive ? "activated" : "deactivated"}.`);
      fetchWorkers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status.");
    }
  };

  /* ── Submit add / edit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim())
      return toast.error("Name and phone are required.");
    if (modal === "add" && !form.pin.trim())
      return toast.error("PIN is required for new workers.");

    try {
      setSubmitting(true);
      const payload = { name: form.name, phone: form.phone, isActive: form.isActive };
      if (form.pin.trim()) payload.pin = form.pin;

      if (modal === "add") {
        await api.post("/admin/workers", payload);
        toast.success("Worker created successfully.");
      } else {
        await api.put(`/admin/workers/${selected._id}`, payload);
        toast.success("Worker updated successfully.");
      }
      closeModal();
      fetchWorkers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Delete worker ── */
  const handleDelete = async () => {
    try {
      setSubmitting(true);
      await api.delete(`/admin/workers/${selected._id}`);
      toast.success("Worker deleted.");
      closeModal();
      fetchWorkers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Filtered list ── */
  const filtered = workers.filter(
    (w) =>
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.phone.includes(search)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <HardHat size={24} className="text-blue-600" /> Worker Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">Manage workshop workers and their access.</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-lg shadow-blue-200"
        >
          <Plus size={16} /> Add Worker
        </button>
      </div>

      {/* ── Search ── */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or phone..."
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 transition-colors"
        />
      </div>

      {/* ── Worker Table ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-blue-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <HardHat size={48} className="mx-auto mb-4 opacity-30" />
            <p className="font-semibold">No workers found.</p>
            <p className="text-sm mt-1">Add your first worker using the button above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left text-xs font-black text-slate-500 uppercase tracking-widest px-6 py-4">Name</th>
                  <th className="text-left text-xs font-black text-slate-500 uppercase tracking-widest px-6 py-4">Phone</th>
                  <th className="text-left text-xs font-black text-slate-500 uppercase tracking-widest px-6 py-4">Status</th>
                  <th className="text-left text-xs font-black text-slate-500 uppercase tracking-widest px-6 py-4">Joined</th>
                  <th className="text-right text-xs font-black text-slate-500 uppercase tracking-widest px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((w) => (
                  <tr key={w._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-900">{w.name}</td>
                    <td className="px-6 py-4 text-slate-500 font-mono">{w.phone}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleActive(w)}
                        className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all ${
                          w.isActive
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-red-50 text-red-600 hover:bg-red-100"
                        }`}
                      >
                        {w.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        {w.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(w.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(w)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Edit"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => openDelete(w)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ════════ ADD / EDIT MODAL ════════ */}
      {(modal === "add" || modal === "edit") && (
        <ModalOverlay onClose={closeModal}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                {modal === "add" ? "Add Worker" : "Edit Worker"}
              </h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Worker Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full name"
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 transition-colors"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Phone Number</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit phone"
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 transition-colors"
                />
              </div>

              {/* PIN */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">
                  {modal === "edit" ? "New PIN (leave blank to keep current)" : "Worker PIN"}
                </label>
                <div className="relative">
                  <input
                    type={showPin ? "text" : "password"}
                    value={form.pin}
                    onChange={(e) => setForm({ ...form, pin: e.target.value })}
                    placeholder={modal === "edit" ? "Leave blank to keep" : "Set a secure PIN"}
                    required={modal === "add"}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 transition-colors pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Active toggle */}
              <div className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3">
                <span className="text-sm font-semibold text-slate-700">Account Active</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isActive: !form.isActive })}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all ${
                    form.isActive
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {form.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                  {form.isActive ? "Active" : "Inactive"}
                </button>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-3 border border-slate-200 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                  {modal === "add" ? "Create Worker" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* ════════ DELETE CONFIRM MODAL ════════ */}
      {modal === "delete" && selected && (
        <ModalOverlay onClose={closeModal}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trash2 size={28} className="text-red-500" />
            </div>
            <h2 className="text-lg font-black text-slate-900 mb-2">Delete Worker?</h2>
            <p className="text-sm text-slate-500 mb-6">
              Are you sure you want to delete <span className="font-bold text-slate-800">{selected.name}</span>?
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={closeModal}
                className="flex-1 py-3 border border-slate-200 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={submitting}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}

/* ── Simple backdrop overlay ── */
function ModalOverlay({ children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {children}
    </div>
  );
}
