import { LogOut, ShieldCheck, Menu, Cog, HardHat } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import NotificationBell from "../NotificationBell";

const MotionDiv = motion.div;
const MotionButton = motion.button;

const ROUTE_META = {
  "/admin": { title: "Dashboard", subtitle: "Workshop Overview" },
  "/admin/services": { title: "Service Requests", subtitle: "Motor Job Queue" },
  "/admin/customer-requests": { title: "Customer Requests", subtitle: "Website Leads" },
  "/admin/customers": { title: "Customer Directory", subtitle: "Client Records" },
  "/admin/quality-records": { title: "Quality Records", subtitle: "Inspection Entry" },
  "/admin/quality-view": { title: "Q-Record View", subtitle: "Archive & Reports" },
  "/admin/technician-status": { title: "Technician Status", subtitle: "Workload & Tasks" },
  "/admin/d-challan": { title: "D-Challan", subtitle: "Dispatch & Gatepass" },
  "/admin/workers": { title: "Worker Management", subtitle: "Team & Access" },
  "/admin/settings": { title: "System Settings", subtitle: "Security & Config" },
  "/worker/quality-records": { title: "Quality Records", subtitle: "Inspection Entry" },
};

export default function AdminNavbar({ toggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();

  /* ── Determine session type ── */
  const workerInfo = (() => {
    try {
      return JSON.parse(localStorage.getItem("workerInfo") || "null");
    } catch {
      return null;
    }
  })();
  const adminInfo = (() => {
    try {
      return JSON.parse(localStorage.getItem("adminInfo") || "null");
    } catch {
      return null;
    }
  })();
  const isWorker = !!localStorage.getItem("workerToken") || !!workerInfo;

  const handleLogout = () => {
    if (isWorker) {
      localStorage.removeItem("workerToken");
      localStorage.removeItem("workerInfo");
      toast.success("Worker session ended.");
      navigate("/admin/login", { replace: true });
    } else {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminInfo");
      toast.success("System Override: SRW Terminal Logged Out");
      navigate("/admin/login", { replace: true });
    }
  };

  const displayName = isWorker
    ? workerInfo?.name || "Worker"
    : adminInfo?.name || "SRW Manager";
  const displayRole = isWorker ? "WORKER" : "ADMIN";
  const avatarChar = displayName?.charAt(0)?.toUpperCase() || "S";
  const avatarBg = isWorker
    ? "bg-gradient-to-br from-emerald-500 to-teal-600"
    : "bg-gradient-to-br from-blue-600 to-indigo-700";
  const roleBadgeCls = isWorker
    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
    : "bg-blue-50 text-blue-700 border border-blue-200";

  const activeMeta = ROUTE_META[location.pathname] || {
    title: isWorker ? "Worker Portal" : "Admin Panel",
    subtitle: "SRW Management",
  };

  return (
    <header
      className="
        sticky top-0 z-40
        h-20
        bg-white/95 backdrop-blur-xl
        border-b border-slate-200/80
        flex items-center justify-between gap-4
        px-4 sm:px-6 lg:px-8
      "
    >
      {/* Ambient Top Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-[2px] bg-gradient-to-r from-transparent via-blue-600 to-transparent opacity-40 pointer-events-none" />

      {/* LEFT: Mobile Brand + Desktop Route Context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden text-slate-500 hover:text-blue-600 transition-colors p-2 hover:bg-slate-100 rounded-xl shrink-0"
        >
          <Menu size={22} />
        </button>

        {/* Compact SRW Brand on Mobile (Desktop shows this in Sidebar) */}
        <div className="flex lg:hidden items-center gap-2.5 min-w-0">
          <MotionDiv
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
            className="bg-blue-600 p-2 rounded-xl shadow-md shadow-blue-200 shrink-0"
          >
            <Cog size={18} className="text-white" />
          </MotionDiv>
          <div className="leading-tight min-w-0">
            <h1 className="text-base font-black italic tracking-tighter text-slate-900 uppercase truncate">
              S<span className="text-blue-600">RW.</span>
            </h1>
            <p className="flex items-center gap-1 text-[9px] font-black text-blue-500 uppercase tracking-[0.18em] truncate">
              {isWorker ? (
                <HardHat size={9} className="text-emerald-500 shrink-0" />
              ) : (
                <ShieldCheck size={9} className="text-emerald-500 shrink-0" />
              )}
              <span>{activeMeta.title}</span>
            </p>
          </div>
        </div>

        {/* Clean Page Header on Desktop */}
        <div className="hidden lg:flex items-center gap-3.5 min-w-0">
          <MotionDiv
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
            className="bg-blue-600 p-2.5 rounded-xl shadow-[0_6px_18px_rgba(37,99,235,0.22)] shrink-0"
          >
            <Cog size={18} className="text-white" />
          </MotionDiv>
          <div className="leading-tight min-w-0">
            <h1 className="text-base font-black italic tracking-tight text-slate-900 uppercase truncate">
              {activeMeta.title}
            </h1>
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] truncate mt-0.5">
              {isWorker ? (
                <HardHat size={11} className="text-emerald-500 shrink-0" />
              ) : (
                <ShieldCheck size={11} className="text-blue-500 shrink-0" />
              )}
              <span>{activeMeta.subtitle}</span>
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT: PROFILE, NOTIFICATIONS & LOGOUT */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
        {/* Profile Chip */}
        <button
          type="button"
          onClick={() => {
            if (!isWorker) navigate("/admin/settings");
          }}
          title={isWorker ? displayName : "Open System Settings"}
          className={`hidden md:flex items-center gap-2.5 h-11 bg-slate-50 border border-slate-200/80 pl-1.5 pr-3.5 rounded-2xl transition-all ${
            isWorker ? "cursor-default" : "hover:bg-white hover:border-blue-200 hover:shadow-sm"
          }`}
        >
          <div
            className={`w-8 h-8 rounded-xl ${avatarBg} flex items-center justify-center text-white text-xs font-black shadow-sm shrink-0`}
          >
            {avatarChar}
          </div>
          <div className="flex flex-col gap-0.5 text-left">
            <span className="text-xs font-black text-slate-900 tracking-tight leading-none max-w-[130px] truncate">
              {displayName}
            </span>
            <span
              className={`self-start text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md leading-none ${roleBadgeCls}`}
            >
              {displayRole}
            </span>
          </div>
        </button>

        {/* Notification Bell — Admin only */}
        {!isWorker && <NotificationBell />}

        {/* Logout Button */}
        <MotionButton
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="
            h-11 flex items-center gap-2
            px-3.5 sm:px-4
            bg-red-50 hover:bg-red-600
            border border-red-100 hover:border-red-600
            text-red-600 hover:text-white
            rounded-2xl text-[10px] font-black uppercase tracking-[0.18em]
            transition-all duration-200
          "
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Logout</span>
        </MotionButton>
      </div>
    </header>
  );
}
