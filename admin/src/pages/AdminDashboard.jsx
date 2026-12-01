import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Wrench,
  Clock,
  CheckCircle,
  Activity,
  AlertTriangle,
  Users,
  TrendingUp,
  BarChart3,
  Calendar,
  Inbox,
  FileCheck2,
  HardHat,
  Search,
  ArrowUpRight,
  Layers,
} from "lucide-react";
import api from "../api/axios";

const MotionDiv = motion.div;

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [services,        setServices]        = useState([]);
  const [customerReqs,    setCustomerReqs]    = useState([]);
  const [qualityRecords,  setQualityRecords]  = useState([]);
  const [technicians,     setTechnicians]     = useState([]);
  const [workers,         setWorkers]         = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState(null);

  /* Recent Operations filter & search */
  const [opFilter, setOpFilter] = useState("all"); // all | active | completed
  const [opSearch, setOpSearch] = useState("");

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [svcRes, reqRes, qrRes, techRes, wrkRes] = await Promise.allSettled([
        api.get("/service"),
        api.get("/motor-requests"),
        api.get("/quality-record"),
        api.get("/technicians"),
        api.get("/admin/workers"),
      ]);

      if (svcRes.status === "fulfilled") {
        setServices(Array.isArray(svcRes.value.data) ? svcRes.value.data : []);
        setError(null);
      } else {
        setError("Failed to sync with workshop database.");
      }

      setCustomerReqs(reqRes.status === "fulfilled" && Array.isArray(reqRes.value.data) ? reqRes.value.data : []);
      setQualityRecords(qrRes.status === "fulfilled" && Array.isArray(qrRes.value.data) ? qrRes.value.data : []);
      setTechnicians(techRes.status === "fulfilled" && Array.isArray(techRes.value.data) ? techRes.value.data : []);
      setWorkers(wrkRes.status === "fulfilled" && Array.isArray(wrkRes.value.data) ? wrkRes.value.data : []);
    } catch (err) {
      console.error("Dashboard Fetch Error:", err);
      setError("Failed to sync with workshop database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  /* ── Metrics & Stage Breakdown ── */
  const stats = useMemo(() => {
    const total     = services.length;
    const completed = services.filter(s => s.stage === "Completed" || s.stage === "Delivered").length;
    const pending   = total - completed;

    const todayStr = new Date().toDateString();
    const todayCount = services.filter(s =>
      s.createdAt && new Date(s.createdAt).toDateString() === todayStr
    ).length;

    const efficiency = total > 0 ? Math.round((completed / total) * 100) : 0;

    const pendingRequests = customerReqs.filter(r => r.status === "pending").length;
    const unreadRequests  = customerReqs.filter(r => r.status === "pending" && !r.adminRead).length;
    const activeWorkers   = workers.filter(w => w.isActive).length;

    /* Stage distribution */
    const stageCounts = {};
    services.forEach(s => {
      const st = s.stage || "Received";
      stageCounts[st] = (stageCounts[st] || 0) + 1;
    });
    const stageList = Object.entries(stageCounts).sort((a, b) => b[1] - a[1]);

    return {
      total,
      completed,
      pending,
      todayCount,
      efficiency,
      pendingRequests,
      unreadRequests,
      qualityTotal: qualityRecords.length,
      techTotal: technicians.length,
      activeWorkers,
      stageList,
    };
  }, [services, customerReqs, qualityRecords, technicians, workers]);

  /* ── Filtered Recent Operations ── */
  const recentOperations = useMemo(() => {
    const q = opSearch.trim().toLowerCase();
    return [...services]
      .filter(s => {
        const isDone = s.stage === "Completed" || s.stage === "Delivered";
        if (opFilter === "active" && isDone) return false;
        if (opFilter === "completed" && !isDone) return false;
        if (!q) return true;
        return [s.srfNumber, s.customerName, s.trackingCode, s.technician, s.stage, s.motorDetails?.make]
          .some(v => String(v || "").toLowerCase().includes(q));
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);
  }, [services, opFilter, opSearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4">
        <div className="relative">
          <Activity className="animate-spin text-blue-600" size={50} />
          <Wrench className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-200" size={20} />
        </div>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Loading ...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-8 lg:p-10 space-y-8 font-sans">

      {/* ══ HERO HEADER (Same dark slate aesthetic + Quick Actions) ══ */}
      <div className="relative overflow-hidden bg-slate-950 border border-slate-800 rounded-[2.5rem] p-7 md:p-11 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 to-transparent pointer-events-none" />
        <div className="absolute -top-10 -right-10 opacity-10 rotate-12 pointer-events-none">
          <Wrench size={240} color="white" />
        </div>

        <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 text-blue-500 mb-3">
              <TrendingUp size={20} />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">
                Workshop Operations Hub
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl xl:text-6xl font-black italic tracking-tighter text-white uppercase leading-none">
              Admin <span className="text-blue-600">Dashboard</span>
            </h1>
            <p className="text-slate-400 mt-4 max-w-xl font-medium text-sm leading-relaxed">
              Monitoring <span className="text-white font-bold">{stats.total} total units</span> in the service lifecycle,{" "}
              <span className="text-blue-400 font-bold">{stats.todayCount} added today</span>, and{" "}
              <span className="text-amber-400 font-bold">{stats.pendingRequests} customer requests</span> awaiting review.
            </p>
          </div>

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => navigate("/admin/services")}
              className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2"
            >
              <Wrench size={14} className="text-blue-400" /> Services
            </button>
            <button
              onClick={() => navigate("/admin/customer-requests")}
              className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2"
            >
              <Inbox size={14} className="text-amber-400" />
              Requests
              {stats.pendingRequests > 0 && (
                <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none">
                  {stats.pendingRequests}
                </span>
              )}
            </button>
            <button
              onClick={() => navigate("/admin/quality-records")}
              className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2"
            >
              <FileCheck2 size={14} className="text-emerald-400" /> Quality
            </button>
            <button
              onClick={fetchDashboardData}
              className="px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all active:scale-95 flex items-center gap-2 shadow-lg shadow-blue-900/20"
            >
              <Activity size={15} /> Refresh Data
            </button>
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE IF ANY */}
      {error && (
        <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center gap-3 text-red-600 font-bold text-sm">
          <AlertTriangle size={18} /> {error}
        </div>
      )}

      {/* ══ STATS GRID (4 balanced cards matching same StatCard UI) ══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Total Inventory"
          value={stats.total}
          sub={`${stats.todayCount} received today`}
          icon={<Activity size={24} />}
          color="text-blue-600"
          bg="bg-blue-50"
          onClick={() => navigate("/admin/services")}
        />
        <StatCard
          title="Active Queue"
          value={stats.pending}
          sub="Currently in workshop"
          icon={<Clock size={24} />}
          color="text-orange-600"
          bg="bg-orange-50"
          onClick={() => navigate("/admin/technician-status")}
        />
        <StatCard
          title="Completed Units"
          value={stats.completed}
          sub={`${stats.efficiency}% completion rate`}
          icon={<CheckCircle size={24} />}
          color="text-emerald-600"
          bg="bg-emerald-50"
          onClick={() => navigate("/admin/services")}
        />
        <StatCard
          title="Customer Requests"
          value={stats.pendingRequests}
          sub={stats.unreadRequests > 0 ? `${stats.unreadRequests} unread NEW` : "Pending approval"}
          icon={<Inbox size={24} />}
          color="text-purple-600"
          bg="bg-purple-50"
          onClick={() => navigate("/admin/customer-requests")}
        />
      </div>

      {/* ══ LOWER SECTION ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* RECENT OPERATIONS TABLE (with filter tabs + instant search) */}
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-gray-100 shadow-xl shadow-slate-200/50 overflow-hidden flex flex-col">
          <div className="p-6 sm:p-8 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
            <h2 className="text-xl font-black italic uppercase tracking-tighter text-gray-900 flex items-center gap-3">
              <BarChart3 size={22} className="text-blue-600" /> Recent Operations
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "completed", label: "Completed" },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setOpFilter(t.id)}
                  className={`text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full transition-all ${
                    opFilter === t.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                onClick={() => navigate("/admin/services")}
                className="text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 inline-flex items-center gap-1 transition-all"
              >
                View All <ArrowUpRight size={12} />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-6 sm:px-8 py-3 bg-slate-50/70 border-b border-gray-100">
            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={opSearch}
                onChange={e => setOpSearch(e.target.value)}
                placeholder="Filter by SRF, customer, motor make, technician, tracking code..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 text-[10px] font-black uppercase tracking-widest text-gray-400">
                  <th className="px-6 sm:px-8 py-4">SRF ID</th>
                  <th className="px-5 py-4">Customer &amp; Motor</th>
                  <th className="px-5 py-4">Technician</th>
                  <th className="px-5 py-4 text-center">Stage</th>
                  <th className="px-6 sm:px-8 py-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentOperations.length > 0 ? (
                  recentOperations.map((s) => (
                    <tr
                      key={s._id}
                      onClick={() => navigate("/admin/services")}
                      className="hover:bg-blue-50/25 transition-all group cursor-pointer"
                    >
                      <td className="px-6 sm:px-8 py-5">
                        <span className="font-black text-blue-600 italic text-base tracking-tighter group-hover:scale-105 transition-transform inline-block">
                          #{s.srfNumber}
                        </span>
                      </td>
                      <td className="px-5 py-5">
                        <p className="font-bold text-gray-800 text-sm">{s.customerName || "—"}</p>
                        <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                          {s.motorDetails?.make ? `${s.motorDetails.make}${s.motorDetails?.hp ? ` (${s.motorDetails.hp} HP)` : ""} · ` : ""}
                          TRK: {s.trackingCode || "N/A"}
                        </p>
                      </td>
                      <td className="px-5 py-5">
                        <span className="text-xs font-semibold text-slate-600">
                          {s.technician || <span className="text-slate-300 italic">Unassigned</span>}
                        </span>
                      </td>
                      <td className="px-5 py-5 text-center">
                        <span className={`px-3.5 py-1 text-[9px] font-black uppercase tracking-widest rounded-full border shadow-sm whitespace-nowrap ${
                          s.stage === "Completed" || s.stage === "Delivered"
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : "bg-orange-50 text-orange-600 border-orange-100"
                        }`}>
                          {s.stage}
                        </span>
                      </td>
                      <td className="px-6 sm:px-8 py-5 text-right text-xs font-bold text-gray-400 group-hover:text-gray-900 transition-colors whitespace-nowrap">
                        {s.createdAt
                          ? new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
                          : "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-8 py-12 text-center text-gray-400 font-bold italic">
                      No matching operations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT PANEL: ANALYTICS, STAGE PIPELINE & RESOURCES */}
        <div className="space-y-6 flex flex-col">

          {/* Operational Flux Card */}
          <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl shadow-slate-200/50 p-7 sm:p-8 flex flex-col">
            <h2 className="text-xl font-black italic uppercase tracking-tighter text-gray-900 mb-6">
              Operational Flux
            </h2>

            <div className="space-y-1">
              <ProgressBar
                label="Completion Rate"
                value={stats.efficiency}
                total={100}
                color="bg-blue-600"
                textColor="text-blue-600"
              />
              <ProgressBar
                label="Pending Workload"
                value={stats.pending}
                total={stats.total}
                color="bg-orange-500"
                textColor="text-orange-600"
              />
            </div>

            {/* Stage Distribution Pills */}
            {stats.stageList.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5">
                  <Layers size={12} className="text-blue-600" /> Stage Pipeline
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {stats.stageList.map(([stageName, count]) => (
                    <span
                      key={stageName}
                      className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-700"
                    >
                      <span>{stageName}</span>
                      <span className="bg-slate-900 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full">
                        {count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Workshop Resources Mini-Summary */}
            <div className="grid grid-cols-3 gap-2 pt-5 mt-5 border-t border-slate-100">
              <button
                onClick={() => navigate("/admin/quality-view")}
                className="bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-2xl p-3 text-center transition-colors"
              >
                <FileCheck2 size={15} className="mx-auto text-blue-600 mb-1" />
                <p className="text-base font-black text-slate-900 leading-none">{stats.qualityTotal}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">Q-Records</p>
              </button>
              <button
                onClick={() => navigate("/admin/technician-status")}
                className="bg-slate-50 hover:bg-emerald-50 border border-slate-100 rounded-2xl p-3 text-center transition-colors"
              >
                <Users size={15} className="mx-auto text-emerald-600 mb-1" />
                <p className="text-base font-black text-slate-900 leading-none">{stats.techTotal}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">Techs</p>
              </button>
              <button
                onClick={() => navigate("/admin/workers")}
                className="bg-slate-50 hover:bg-purple-50 border border-slate-100 rounded-2xl p-3 text-center transition-colors"
              >
                <HardHat size={15} className="mx-auto text-purple-600 mb-1" />
                <p className="text-base font-black text-slate-900 leading-none">{stats.activeWorkers}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">Workers</p>
              </button>
            </div>
          </div>

          {/* Priority Notification Dark Card */}
          <div className="p-7 bg-slate-900 rounded-[2rem] border border-slate-800 relative overflow-hidden group shadow-xl">
            <div className="absolute -right-4 -bottom-4 text-white/5 group-hover:rotate-12 transition-transform duration-500">
              <Wrench size={80} />
            </div>
            <div className="relative z-10 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-1.5">
                <Calendar size={12} /> Priority Summary
              </p>
              <p className="text-sm text-slate-100 leading-relaxed font-bold">
                <span className="text-orange-400">{stats.pending} active units</span> in workshop pipeline
                {stats.pendingRequests > 0 && (
                  <> · <span className="text-amber-400">{stats.pendingRequests} customer requests</span> waiting for review</>
                )}.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

/* STAT CARD COMPONENT */
function StatCard({ title, value, sub, icon, color, bg, onClick }) {
  return (
    <MotionDiv
      whileHover={{ y: -6, scale: 1.01 }}
      onClick={onClick}
      className={`bg-white p-7 rounded-[2.2rem] border border-gray-100 shadow-sm flex justify-between items-start transition-all ${
        onClick ? "cursor-pointer hover:shadow-md hover:border-blue-100" : ""
      }`}
    >
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">
          {title}
        </p>
        <h2 className={`text-4xl md:text-5xl font-black italic tracking-tighter ${color}`}>
          {value}
        </h2>
        {sub && (
          <p className="text-[11px] font-semibold text-slate-400 mt-2">{sub}</p>
        )}
      </div>
      <div className={`${bg} ${color} p-4 rounded-2xl shadow-inner`}>
        {icon}
      </div>
    </MotionDiv>
  );
}

/* PROGRESS BAR COMPONENT */
function ProgressBar({ label, value, total, color, textColor }) {
  const percentage = total === 0 ? 0 : (value / total) * 100;

  return (
    <div className="space-y-2.5 mb-6">
      <div className="flex justify-between items-end">
        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
          {label}
        </span>
        <span className={`text-xl font-black italic ${textColor}`}>
          {Math.round(percentage)}%
        </span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-4 p-1 shadow-inner">
        <MotionDiv
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className={`${color} h-2 rounded-full shadow-sm`}
        />
      </div>
    </div>
  );
}
