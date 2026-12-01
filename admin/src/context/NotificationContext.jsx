import {
  createContext, useContext, useEffect,
  useRef, useState, useCallback,
} from "react";
import api from "../api/axios";

const NotificationContext = createContext(null);

/* ─────────────────────────────────────────────────────
   Helper: is the current session an admin (not worker)?
───────────────────────────────────────────────────── */
const getIsAdmin = () =>
  !!localStorage.getItem("adminToken") &&
  !localStorage.getItem("workerToken");

/* ═══════════════════════════════════════════════════
   Provider — polling-based real-time notifications
   Polls /api/notifications every 4 seconds.
   Only admins poll; workers skip entirely.
═══════════════════════════════════════════════════ */
export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [toasts,        setToasts]        = useState([]);
  const [unread,        setUnread]        = useState(0);
  const [panelOpen,     setPanelOpen]     = useState(false);

  /* Track which notification _ids we've already shown as toasts */
  const seenIdsRef    = useRef(new Set());
  /* Track whether this is the very first fetch (don't toast old records) */
  const initialDoneRef = useRef(false);

  /* ── Auto-dismiss a toast after 7 s ── */
  const addToast = useCallback((notif) => {
    const toastId = `${notif._id}-${Date.now()}`;
    setToasts(prev => [...prev, { ...notif, toastId }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.toastId !== toastId));
    }, 7000);
  }, []);

  /* ── Fetch + diff ── */
  const poll = useCallback(async () => {
    if (!getIsAdmin()) return;
    try {
      const { data } = await api.get("/notifications");
      if (!Array.isArray(data)) return;

      setNotifications(data);
      setUnread(data.filter(n => !n.read).length);

      if (!initialDoneRef.current) {
        /* First fetch: mark all existing as "seen" — don't toast them */
        data.forEach(n => seenIdsRef.current.add(String(n._id)));
        initialDoneRef.current = true;
        return;
      }

      /* Subsequent polls: toast anything we haven't seen yet */
      const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
      data.forEach(n => {
        const id = String(n._id);
        if (seenIdsRef.current.has(id)) return;      // already toasted
        seenIdsRef.current.add(id);
        /* Only toast recent unread notifications (within 30 min) */
        const arrivedAt = n.createdAt ? new Date(n.createdAt).getTime() : 0;
        if (!n.read && arrivedAt > thirtyMinAgo) {
          addToast(n);
        }
      });
    } catch {
      /* fail silently — backend might be restarting */
    }
  }, [addToast]);

  /* ── Start polling when admin is logged in ──
     We also watch localStorage via a storage event so that
     login / logout in the same tab is detected immediately.    */
  const [isAdmin, setIsAdmin] = useState(getIsAdmin);

  useEffect(() => {
    const onStorage = () => setIsAdmin(getIsAdmin());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /* Re-check isAdmin after every navigation (location change) */
  useEffect(() => {
    setIsAdmin(getIsAdmin());
  });

  useEffect(() => {
    if (!isAdmin) {
      /* Reset state on logout */
      setNotifications([]);
      setToasts([]);
      setUnread(0);
      seenIdsRef.current = new Set();
      initialDoneRef.current = false;
      return;
    }

    /* Immediate first poll */
    poll();

    /* Then poll every 4 seconds */
    const interval = setInterval(poll, 4000);
    return () => clearInterval(interval);
  }, [isAdmin, poll]);

  /* ── Dismiss a live toast ── */
  const dismissToast = useCallback((toastId) => {
    setToasts(prev => prev.filter(t => t.toastId !== toastId));
  }, []);

  /* ── Mark one notification read ── */
  const markRead = useCallback(async (id) => {
    try { await api.patch(`/notifications/${id}/read`); } catch { /* ignore */ }
    setNotifications(prev =>
      prev.map(n => n._id === id ? { ...n, read: true } : n)
    );
    setUnread(prev => Math.max(0, prev - 1));
  }, []);

  /* ── Mark all read ── */
  const markAllRead = useCallback(async () => {
    try { await api.patch("/notifications/mark-all-read"); } catch { /* ignore */ }
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnread(0);
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications, toasts, unread,
      panelOpen, setPanelOpen,
      dismissToast, markRead, markAllRead,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
