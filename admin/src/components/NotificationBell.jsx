import { useEffect, useRef } from "react";
import { Bell, X, CheckCheck, ChevronRight, HardHat, FileText, ClipboardList } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";

/* ── Format date nicely ── */
const fmt = (d) => {
  if (!d) return "";
  const date = new Date(d);
  const now  = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1)  return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24)   return `${diffH}h ago`;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

/* ══════════════════════════════════════════
   Live iPhone-style toast popup
══════════════════════════════════════════ */
function NotifToast({ toast: t, onDismiss, onNavigate }) {
  const timerRef = useRef(null);
  const isCustomerReq = t.type === "motor_request";

  useEffect(() => {
    timerRef.current = setTimeout(() => onDismiss(t.toastId), 6000);
    return () => clearTimeout(timerRef.current);
  }, [t.toastId, onDismiss]);

  return (
    <div
      className="
        flex items-start gap-3 w-80 max-w-[calc(100vw-2rem)]
        bg-gray-900/95 backdrop-blur-xl
        border border-white/10 rounded-2xl
        px-4 py-3 shadow-2xl cursor-pointer
        animate-slide-in-top
      "
      onClick={() => { onDismiss(t.toastId); onNavigate(t); }}
    >
      {/* Icon */}
      <div className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${
        isCustomerReq
          ? "bg-gradient-to-br from-blue-500 to-indigo-600"
          : "bg-gradient-to-br from-emerald-500 to-teal-600"
      }`}>
        {isCustomerReq
          ? <ClipboardList size={18} className="text-white" />
          : <HardHat size={18} className="text-white" />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <p className={`text-[11px] font-black uppercase tracking-widest ${
            isCustomerReq ? "text-blue-400" : "text-emerald-400"
          }`}>
            {isCustomerReq ? "New Customer Request" : "New Quality Record"}
          </p>
          <span className="text-[9px] text-gray-500 shrink-0">{fmt(t.createdAt)}</span>
        </div>
        <p className="text-[13px] font-bold text-white leading-snug mt-0.5 truncate">
          {t.workerName}
        </p>
        <p className="text-[11px] text-gray-400 leading-tight truncate">
          {isCustomerReq
            ? (t.companyName || t.message || "Motor service request submitted")
            : `${t.srfNumber ? `SRF #${t.srfNumber}` : "New record submitted"}${t.companyName ? ` · ${t.companyName}` : ""}`}
        </p>
      </div>

      {/* Dismiss */}
      <button
        onClick={(e) => { e.stopPropagation(); onDismiss(t.toastId); }}
        className="text-gray-600 hover:text-white transition-colors mt-0.5 shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════
   Notification panel dropdown
══════════════════════════════════════════ */
function NotifPanel({ onClose }) {
  const navigate  = useNavigate();
  const panelRef  = useRef(null);
  const { notifications, markRead, markAllRead } = useNotifications();

  /* Close on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const handleClick = (n) => {
    if (!n.read) markRead(n._id);
    onClose();
    if (n.type === "motor_request") {
      navigate("/admin/customer-requests", { state: { highlightId: n.recordId } });
    } else {
      navigate("/admin/quality-view", { state: { highlightId: n.recordId } });
    }
  };

  return (
    <div
      ref={panelRef}
      className="
        absolute right-0 top-full mt-3
        w-96 max-w-[calc(100vw-2rem)]
        bg-white rounded-2xl shadow-2xl border border-gray-100
        z-50 overflow-hidden
      "
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-blue-600" />
          <span className="text-sm font-black text-gray-900 uppercase tracking-wide">
            Notifications
          </span>
        </div>
        {notifications.some(n => !n.read) && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wider"
          >
            <CheckCheck size={12} />
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-50">
        {notifications.length === 0 ? (
          <div className="py-12 text-center">
            <Bell size={32} className="text-gray-200 mx-auto mb-2" />
            <p className="text-xs text-gray-400 font-medium">No notifications yet</p>
          </div>
        ) : (
          notifications.map((n) => {
            const isCustomerReq = n.type === "motor_request";
            return (
              <button
                key={n._id}
                onClick={() => handleClick(n)}
                className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                  !n.read ? "bg-blue-50/60" : ""
                }`}
              >
                {/* Avatar */}
                <div className={`
                  w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-white font-black text-sm
                  ${isCustomerReq
                    ? "bg-gradient-to-br from-blue-500 to-indigo-600"
                    : "bg-gradient-to-br from-emerald-500 to-teal-600"}
                `}>
                  {isCustomerReq ? <ClipboardList size={16} /> : (n.workerName?.[0]?.toUpperCase() || "W")}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[11px] font-black text-gray-900 truncate">
                      {n.workerName}
                    </span>
                    {!n.read && (
                      <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <p className="text-[11px] text-gray-600 leading-snug line-clamp-2">
                    {n.message || (isCustomerReq
                      ? "Submitted a new Customer Request"
                      : `Added a Quality Record${n.srfNumber ? ` (SRF #${n.srfNumber})` : ""}`)}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    {isCustomerReq ? (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full">
                        <ClipboardList size={8} />
                        Customer Request
                      </span>
                    ) : (
                      n.srfNumber && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">
                          <FileText size={8} />
                          SRF #{n.srfNumber}
                        </span>
                      )
                    )}
                    <span className="text-[9px] text-gray-400">{fmt(n.createdAt)}</span>
                  </div>
                </div>

                <ChevronRight size={14} className="text-gray-300 shrink-0 mt-1" />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   Bell button (placed in NavBar)
══════════════════════════════════════════ */
export default function NotificationBell() {
  const navigate = useNavigate();
  const {
    toasts, unread, panelOpen,
    setPanelOpen, dismissToast,
  } = useNotifications();

  const handleNavigate = (notif) => {
    if (notif?.type === "motor_request") {
      navigate("/admin/customer-requests", { state: { highlightId: notif.recordId } });
    } else {
      navigate("/admin/quality-view", { state: { highlightId: notif?.recordId } });
    }
  };

  return (
    <>
      {/* ── Toast stack (top-right fixed) ── */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.toastId} className="pointer-events-auto">
            <NotifToast
              toast={t}
              onDismiss={dismissToast}
              onNavigate={handleNavigate}
            />
          </div>
        ))}
      </div>

      {/* ── Bell button ── */}
      <div className="relative">
        <button
          onClick={() => setPanelOpen(o => !o)}
          className="relative p-2.5 rounded-xl hover:bg-gray-100 transition-colors text-gray-500 hover:text-blue-600"
          title="Notifications"
        >
          <Bell size={20} />
          {unread > 0 && (
            <span className="
              absolute -top-0.5 -right-0.5
              min-w-[18px] h-[18px] px-1
              bg-red-500 text-white
              text-[9px] font-black
              rounded-full flex items-center justify-center
              shadow-md
            ">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>

        {/* Panel */}
        {panelOpen && (
          <NotifPanel onClose={() => setPanelOpen(false)} />
        )}
      </div>
    </>
  );
}
