import { useState, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import api from "../api/axios";
import { toast } from "react-toastify";
import {
  Inbox, CheckCircle2, XCircle, Search,
  Phone, MapPin, RefreshCw, Loader2,
  Plus, Trash2, X,
} from "lucide-react";

/* ── Status badge config ── */
const STATUS_CFG = {
  pending: { label: "Pending Approval", cls: "bg-amber-100 text-amber-800 border-amber-300" },
  approved: { label: "Approved", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  rejected: { label: "Rejected", cls: "bg-red-100 text-red-800 border-red-300" },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.pending;
  return (
    <span className={`inline-flex items-center text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border whitespace-nowrap ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

const fmtTime = (d) => {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("en-IN", {
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
};

/* ── Shared bordered TD (matches AdminServices / AllCustomers) ── */
const Td = ({ children, className = "", center = false }) => (
  <td className={`border border-slate-200 px-3 py-2.5 text-xs align-top ${center ? "text-center" : ""} ${className}`}>
    {children}
  </td>
);

/* ══════════════════════════════════════════════════════
   CUSTOMER REQUESTS PAGE (SEPARATE FROM SERVICE REQUESTS)
   Data source: GET /api/motor-requests  (admin protected)
   Pending  = status "pending"   – awaiting admin review
   Approved = status "approved"  – stays in Customer Requests
   Rejected = status "rejected"  – history preserved
   Allow    = PUT /api/motor-requests/:id/approve
   Reject   = PUT /api/motor-requests/:id/reject
══════════════════════════════════════════════════════ */
export default function PendingRequests() {
  const location = useLocation();
  const highlightId = location.state?.highlightId || null;

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [rejectId,     setRejectId]     = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm,      setAddForm]      = useState({
    customerName: "", phone: "", address: "",
    make: "", hp: "", serialNumber: "", natureOfComplaint: "",
  });
  const [adding,       setAdding]       = useState(false);
  const [working,      setWorking]      = useState(null);

  /* ── Fetch all customer requests ── */
  const fetchRequests = useCallback(async (silent = false) => {
    try {
      const { data } = await api.get("/motor-requests");
      setRequests(Array.isArray(data) ? data : []);
    } catch {
      if (!silent) toast.error("Failed to load customer requests");
    } finally {
      setLoading(false);
    }
  }, []);

  /* Poll every 5s — new customer submissions appear without manual refresh */
  useEffect(() => {
    fetchRequests(false);
    const id = setInterval(() => fetchRequests(true), 5000);
    return () => clearInterval(id);
  }, [fetchRequests]);

  /* ── Mark read when clicked / inspected ── */
  const markAsRead = async (req) => {
    if (req.adminRead) return;
    setRequests(prev => prev.map(r => r._id === req._id ? { ...r, adminRead: true } : r));
    try {
      await api.put(`/motor-requests/${req._id}/read`);
    } catch { /* fail silently */ }
  };

  /* ── ALLOW (Approve inside Customer Requests only — does NOT insert into Service Requests) ── */
  const handleAllow = async (req) => {
    if (req.status === "approved" || working) return;
    setWorking(req._id);
    try {
      const { data } = await api.put(`/motor-requests/${req._id}/approve`);
      if (data.alreadyApproved) {
        toast.info("Request is already approved.");
      } else {
        toast.success(`Request from ${req.customerName} approved!`);
      }
      await fetchRequests(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Approval failed");
    } finally {
      setWorking(null);
    }
  };

  /* ── REJECT (Keeps history in Customer Requests) ── */
  const handleRejectSubmit = async () => {
    if (!rejectId || working) return;
    setWorking(rejectId);
    try {
      await api.put(`/motor-requests/${rejectId}/reject`, { reason: rejectReason.trim() });
      toast.success("Request rejected and preserved in database.");
      setRejectId(null);
      setRejectReason("");
      await fetchRequests(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Rejection failed");
    } finally {
      setWorking(null);
    }
  };

  /* ── Manual Add Customer Request ── */
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.customerName.trim())      return toast.error("Customer name is required");
    if (!addForm.phone.trim())             return toast.error("Phone number is required");
    if (!addForm.address.trim())           return toast.error("Address is required");
    if (!addForm.natureOfComplaint.trim()) return toast.error("Problem description is required");

    setAdding(true);
    try {
      const { data } = await api.post("/motor-requests/admin", {
        customerName: addForm.customerName.trim(),
        phone:        addForm.phone.trim(),
        address:      addForm.address.trim(),
        motorDetails: {
          make:         addForm.make.trim(),
          hp:           addForm.hp.trim(),
          serialNumber: addForm.serialNumber.trim(),
        },
        natureOfComplaint: addForm.natureOfComplaint.trim(),
      });
      setRequests(prev => [data, ...prev]);
      setAddForm({ customerName: "", phone: "", address: "", make: "", hp: "", serialNumber: "", natureOfComplaint: "" });
      setShowAddModal(false);
      toast.success("Customer request added.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add customer request");
    } finally {
      setAdding(false);
    }
  };

  /* ── Delete single Customer Request ── */
  const handleDeleteConfirm = async () => {
    if (!deleteTarget || working) return;
    const targetId = deleteTarget._id;
    setWorking(targetId);
    try {
      await api.delete(`/motor-requests/${targetId}`);
      setRequests(prev => prev.filter(r => r._id !== targetId));
      setDeleteTarget(null);
      toast.success("Customer request deleted.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    } finally {
      setWorking(null);
    }
  };

  /* ── Counts ── */
  const counts = useMemo(() => ({
    all: requests.length,
    pending: requests.filter(r => r.status === "pending").length,
    approved: requests.filter(r => r.status === "approved").length,
    rejected: requests.filter(r => r.status === "rejected").length,
    unread: requests.filter(r => r.status === "pending" && !r.adminRead).length,
  }), [requests]);

  /* ── Filtered & searched list ── */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter(r => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return [
        r.customerName,
        r.phone,
        r.address,
        r.natureOfComplaint,
        r.motorDetails?.make,
        r.motorDetails?.hp,
        r.motorDetails?.serialNumber,
        r.rejectionReason,
      ].some(v => String(v || "").toLowerCase().includes(q));
    });
  }, [requests, filter, search]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <div className="p-4 md:p-6">

        {/* ── Header ── */}
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2 uppercase">
              <Inbox className="text-blue-600" size={26} />
              Customer Requests
            </h1>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mt-0.5">
              Frontend Motor Service Submissions · Separate Approval Queue
            </p>
          </div>

          <div className="flex items-center gap-3">
            {counts.pending > 0 && (
              <span className="bg-amber-500 text-white text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl shadow-sm">
                {counts.pending} Pending Approval
              </span>
            )}
            <button
              onClick={() => fetchRequests(false)}
              className="bg-white border border-slate-200 px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-blue-600 shadow-sm flex items-center gap-2 text-xs font-bold transition-all"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl shadow-md shadow-blue-200 flex items-center gap-2 text-xs font-bold transition-all"
            >
              <Plus size={15} /> Add Request
            </button>
          </div>
        </div>

        {/* ── Search + Filter Tabs ── */}
        <div className="max-w-[1400px] mx-auto mb-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search by customer name, phone, motor make, serial no, complaint..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-400 outline-none text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            {[
              { key: "all", label: `All (${counts.all})` },
              { key: "pending", label: `Pending Approval (${counts.pending})` },
              { key: "approved", label: `Approved (${counts.approved})` },
              { key: "rejected", label: `Rejected (${counts.rejected})` },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`text-[11px] font-black uppercase tracking-wider px-3.5 py-2 rounded-xl border transition-all ${filter === tab.key
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Add Customer Request Modal ── */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
            <form
              onSubmit={handleAddSubmit}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-slate-900 uppercase text-sm tracking-wide">
                  Add Customer Request
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Customer Name *</label>
                  <input
                    type="text"
                    value={addForm.customerName}
                    onChange={e => setAddForm(p => ({ ...p, customerName: e.target.value }))}
                    placeholder="Customer / company name"
                    className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Phone Number *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={addForm.phone}
                    onChange={e => setAddForm(p => ({ ...p, phone: e.target.value.replace(/[^\d\s+\-()]/g, "") }))}
                    placeholder="e.g. 9876543210"
                    className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pick-up Address *</label>
                <textarea
                  rows={2}
                  value={addForm.address}
                  onChange={e => setAddForm(p => ({ ...p, address: e.target.value }))}
                  placeholder="Street, City, Area..."
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Make</label>
                  <input
                    type="text"
                    value={addForm.make}
                    onChange={e => setAddForm(p => ({ ...p, make: e.target.value }))}
                    placeholder="e.g. Siemens"
                    className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">HP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={addForm.hp}
                    onChange={e => setAddForm(p => ({ ...p, hp: e.target.value }))}
                    placeholder="e.g. 5"
                    className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Serial No.</label>
                  <input
                    type="text"
                    value={addForm.serialNumber}
                    onChange={e => setAddForm(p => ({ ...p, serialNumber: e.target.value }))}
                    placeholder="S/N"
                    className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Problem Description *</label>
                <textarea
                  rows={2}
                  value={addForm.natureOfComplaint}
                  onChange={e => setAddForm(p => ({ ...p, natureOfComplaint: e.target.value }))}
                  placeholder="Describe the issue..."
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={adding}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase py-2.5 rounded-lg transition-all disabled:opacity-60"
                >
                  {adding ? "Saving…" : "Save Customer Request"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 border border-slate-200 text-slate-600 text-xs font-black uppercase py-2.5 rounded-lg hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Delete Confirmation Modal ── */}
        {deleteTarget && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-4">
              <h3 className="font-black text-slate-900 uppercase text-sm tracking-wide">
                Delete Customer Request
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete the request from{" "}
                <span className="font-bold text-slate-900">{deleteTarget.customerName}</span>?
                <br />
                <span className="text-slate-400 mt-1 block">
                  Only this Customer Request will be deleted. Service Requests, Customer Directory, and Quality Records will not be affected.
                </span>
              </p>
              <div className="flex gap-3">
                <button
                  onClick={handleDeleteConfirm}
                  disabled={!!working}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase py-2.5 rounded-lg transition-all disabled:opacity-60"
                >
                  {working ? "Deleting…" : "Confirm Delete"}
                </button>
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 border border-slate-200 text-slate-600 text-xs font-black uppercase py-2.5 rounded-lg hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Reject Reason Modal ── */}
        {rejectId && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-4">
              <h3 className="font-black text-slate-900 uppercase text-sm tracking-wide">
                Reject Customer Request
              </h3>
              <p className="text-xs text-slate-500">
                The rejected request will remain saved in Customer Requests for history.
              </p>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Optional: reason for rejection..."
                rows={3}
                className="w-full border border-slate-200 rounded-lg p-3 text-sm resize-none outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400 transition-all"
              />
              <div className="flex gap-3">
                <button
                  onClick={handleRejectSubmit}
                  disabled={!!working}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase py-2.5 rounded-lg transition-all disabled:opacity-60"
                >
                  {working ? "Rejecting…" : "Confirm Reject"}
                </button>
                <button
                  onClick={() => { setRejectId(null); setRejectReason(""); }}
                  className="flex-1 border border-slate-200 text-slate-600 text-xs font-black uppercase py-2.5 rounded-lg hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══════ RESPONSIVE ADMIN TABLE ══════ */}
        <div className="max-w-[1400px] mx-auto bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-700 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-200">
              {filtered.length} request{filtered.length !== 1 ? "s" : ""}{search ? " found" : " total"} · Sorted newest first
            </span>
            <span className="text-[10px] text-slate-400">Customer Requests Register</span>
          </div>

          {/* Mobile swipe hint */}
          <div className="md:hidden flex items-center justify-center gap-2 py-2 bg-blue-50 border-b border-blue-100">
            <span className="text-blue-500 text-[11px] font-bold tracking-wide">
              ← Swipe left / right to view all columns →
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-xs">
              <colgroup>
                <col style={{ width: "60px" }} />
                <col style={{ width: "120px" }} />
                <col style={{ width: "220px" }} />
                <col style={{ width: "180px" }} />
                <col style={{ width: "220px" }} />
                <col style={{ width: "145px" }} />
                <col style={{ width: "175px" }} />
              </colgroup>
              <thead>
                <tr className="bg-slate-700 text-white">
                  {[
                    { label: "#", sub: "" },
                    { label: "Submitted", sub: "Date & time" },
                    { label: "Customer Details", sub: "Name · Phone · Area" },
                    { label: "Motor Details", sub: "Make · HP · Serial" },
                    { label: "Complaint", sub: "Problem description" },
                    { label: "Status", sub: "Approval status" },
                    { label: "Actions", sub: "Allow / Reject" },
                  ].map((h, i) => (
                    <th key={i} className="border border-slate-600 px-3 py-2.5 text-left font-black uppercase tracking-wider whitespace-nowrap">
                      <div className="text-[10px] text-white">{h.label}</div>
                      {h.sub && <div className="text-[8px] font-normal text-slate-400 mt-0.5 normal-case tracking-normal">{h.sub}</div>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-slate-400 border border-slate-200">
                      <Inbox size={32} className="mx-auto mb-2 opacity-30" />
                      No customer requests found
                    </td>
                  </tr>
                ) : (
                  filtered.map((req, idx) => {
                    const isNew = req.status === "pending" && !req.adminRead;
                    const isHighlighted = highlightId && String(req._id) === String(highlightId);
                    const md = req.motorDetails || {};

                    return (
                      <tr
                        key={req._id}
                        onClick={() => isNew && markAsRead(req)}
                        className={`transition-colors ${isHighlighted
                          ? "bg-blue-50 ring-2 ring-inset ring-blue-400"
                          : isNew
                            ? "bg-amber-50/70 hover:bg-amber-50 cursor-pointer"
                            : idx % 2 === 0
                              ? "bg-white hover:bg-slate-50"
                              : "bg-slate-50/60 hover:bg-slate-100/70"
                          }`}
                      >
                        {/* # + NEW indicator */}
                        <Td center>
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-slate-500 font-bold">{idx + 1}</span>
                            {isNew && (
                              <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse">
                                NEW
                              </span>
                            )}
                          </div>
                        </Td>

                        {/* Date & Time */}
                        <Td>
                          <div className="font-bold text-slate-800 whitespace-nowrap">{fmtDate(req.createdAt)}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">{fmtTime(req.createdAt)}</div>
                        </Td>

                        {/* Customer Details */}
                        <Td>
                          <div className="font-black text-slate-900 text-[13px] leading-snug">{req.customerName}</div>
                          <div className="flex items-center gap-1 text-slate-600 mt-1">
                            <Phone size={11} className="text-blue-500 shrink-0" />
                            <span className="font-medium">{req.phone}</span>
                          </div>
                          <div className="flex items-start gap-1 text-slate-500 mt-1">
                            <MapPin size={11} className="text-slate-400 shrink-0 mt-0.5" />
                            <span className="leading-snug">{req.address}</span>
                          </div>
                        </Td>

                        {/* Motor Details */}
                        <Td>
                          <div className="space-y-1">
                            <div>
                              <span className="text-[10px] text-slate-400 uppercase font-bold">Make: </span>
                              <span className="font-semibold text-slate-800">{md.make || "—"}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 uppercase font-bold">HP: </span>
                              <span className="font-semibold text-slate-800">{md.hp || "—"}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 uppercase font-bold">S/N: </span>
                              <span className="font-mono text-slate-700">{md.serialNumber || "—"}</span>
                            </div>
                          </div>
                        </Td>

                        {/* Complaint */}
                        <Td>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                            {req.natureOfComplaint}
                          </p>
                        </Td>

                        {/* Status */}
                        <Td center>
                          <div className="flex flex-col items-center gap-1.5">
                            <StatusBadge status={req.status} />
                            {req.status === "rejected" && req.rejectionReason && (
                              <span className="text-[10px] text-red-600 italic leading-tight max-w-[130px] break-words">
                                “{req.rejectionReason}”
                              </span>
                            )}
                          </div>
                        </Td>

                        {/* Actions */}
                        <Td center>
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            {req.status === "pending" ? (
                              <>
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleAllow(req); }}
                                  disabled={working === req._id}
                                  className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-60 shadow-sm"
                                >
                                  <CheckCircle2 size={12} />
                                  {working === req._id ? "..." : "ALLOW"}
                                </button>
                                <button
                                  onClick={(e) => { e.stopPropagation(); markAsRead(req); setRejectId(req._id); }}
                                  disabled={working === req._id}
                                  className="inline-flex items-center gap-1 bg-white hover:bg-red-50 text-red-600 border border-red-300 text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-60"
                                >
                                  <XCircle size={12} />
                                  REJECT
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                                {req.status === "approved" ? "Allowed ✓" : "Rejected ✕"}
                              </span>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); setDeleteTarget(req); }}
                              disabled={working === req._id}
                              title="Delete Customer Request"
                              className="inline-flex items-center gap-1 bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-300 text-[10px] font-bold px-2 py-1.5 rounded-lg transition-all disabled:opacity-60"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
