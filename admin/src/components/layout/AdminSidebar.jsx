import { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  UserCog,
  ClipboardList,
  Users,
  Settings,
  LogOut,
  Zap,
  X,
  ChevronRight,
  ChevronDown,
  FileSearch,
  ClipboardCheck,
  Package,
  HardHat,
  Inbox,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../api/axios";

const MotionDiv = motion.div;

export default function AdminSidebar({
  open,
  setOpen,
  collapsed = false,
  setCollapsed,
  role = "admin",
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [openGroups, setOpenGroups] = useState({
    main: true,
    qa: true,
    admin: true,
  });
  const [counts, setCounts] = useState({
    activeJobs: 0,
    pendingRequests: 0,
    unreadRequests: 0,
    activeWorkers: 0,
  });

  const isWorker = role === "worker";

  const userInfo = useMemo(() => {
    try {
      const raw = localStorage.getItem(isWorker ? "workerInfo" : "adminInfo");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [isWorker]);

  useEffect(() => {
    if (isWorker) return;
    let active = true;

    const loadCounts = async () => {
      try {
        const [svcRes, reqRes, wrkRes] = await Promise.allSettled([
          api.get("/service"),
          api.get("/motor-requests"),
          api.get("/admin/workers"),
        ]);
        if (!active) return;

        const services =
          svcRes.status === "fulfilled" && Array.isArray(svcRes.value.data)
            ? svcRes.value.data
            : [];
        const requests =
          reqRes.status === "fulfilled" && Array.isArray(reqRes.value.data)
            ? reqRes.value.data
            : [];
        const workers =
          wrkRes.status === "fulfilled" && Array.isArray(wrkRes.value.data)
            ? wrkRes.value.data
            : [];

        setCounts({
          activeJobs: services.filter(
            (s) => s.stage !== "Completed" && s.stage !== "Delivered"
          ).length,
          pendingRequests: requests.filter((r) => r.status === "pending").length,
          unreadRequests: requests.filter(
            (r) => r.status === "pending" && !r.adminRead
          ).length,
          activeWorkers: workers.filter((w) => w.isActive).length,
        });
      } catch {
        // Keep previous counts on transient network failure
      }
    };

    loadCounts();
    const timer = setInterval(loadCounts, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [isWorker, location.pathname]);

  const handleLogout = () => {
    if (isWorker) {
      localStorage.removeItem("workerToken");
      localStorage.removeItem("workerInfo");
    } else {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminInfo");
    }
    navigate("/admin/login");
  };

  const closeMobile = () => {
    if (window.innerWidth < 1024) setOpen(false);
  };

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const adminSections = useMemo(
    () => [
      {
        key: "main",
        label: "Main Menu",
        items: [
          {
            to: "/admin",
            text: "Dashboard",
            icon: <LayoutDashboard size={20} />,
          },
          {
            to: "/admin/services",
            text: "Service Requests",
            icon: <ClipboardList size={20} />,
            badge: counts.activeJobs > 0 ? counts.activeJobs : null,
            badgeTone: "blue",
          },
          {
            to: "/admin/customer-requests",
            text: "Customer Requests",
            icon: <Inbox size={20} />,
            badge: counts.pendingRequests > 0 ? counts.pendingRequests : null,
            badgeTone: counts.unreadRequests > 0 ? "amber" : "slate",
            pulse: counts.unreadRequests > 0,
          },
          {
            to: "/admin/customers",
            text: "Customer Directory",
            icon: <Users size={20} />,
          },
        ],
      },
      {
        key: "qa",
        label: "Quality Assurance",
        items: [
          {
            to: "/admin/quality-records",
            text: "Quality Records",
            icon: <ClipboardCheck size={20} />,
          },
          {
            to: "/admin/quality-view",
            text: "Q-Record View",
            icon: <FileSearch size={20} />,
          },
          {
            to: "/admin/technician-status",
            text: "Technician Status",
            icon: <UserCog size={20} />,
          },
          {
            to: "/admin/d-challan",
            text: "D-challan",
            icon: <Package size={20} />,
          },
        ],
      },
      {
        key: "admin",
        label: "Administration",
        items: [
          {
            to: "/admin/workers",
            text: "Worker Management",
            icon: <HardHat size={20} />,
            badge: counts.activeWorkers > 0 ? counts.activeWorkers : null,
            badgeTone: "emerald",
          },
          {
            to: "/admin/settings",
            text: "System Settings",
            icon: <Settings size={20} />,
          },
        ],
      },
    ],
    [counts]
  );

  const displayName = userInfo?.name || (isWorker ? "Worker" : "SRW Manager");
  const avatarChar = displayName.charAt(0).toUpperCase();

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {open && (
          <MotionDiv
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50
          w-[85%] max-w-[280px] h-screen
          ${collapsed ? "lg:w-[88px]" : "lg:w-72"}
          bg-white border-r border-slate-200
          flex flex-col
          transform transition-all duration-300 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Header */}
        <div
          className={`h-20 flex items-center border-b border-slate-100 shrink-0 ${collapsed ? "lg:justify-center lg:px-3 px-6" : "px-6"
            }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-100 shrink-0">
              <Zap size={20} className="text-white fill-white" />
            </div>
            <div className={`flex flex-col min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
              <span className="font-black text-slate-900 text-lg tracking-tight uppercase leading-none">
                S<span className="text-blue-600">RW</span>
              </span>
              <span className="text-[9px] text-slate-400 font-bold tracking-widest uppercase mt-1 truncate">
                {isWorker ? "Worker Portal" : "Management Suite"}
              </span>
            </div>
          </div>

          {/* Desktop Collapse Button */}
          {setCollapsed && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`hidden lg:flex items-center justify-center p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors ${collapsed ? "lg:ml-1" : "ml-auto"
                }`}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          )}

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="ml-auto lg:hidden p-2 text-slate-400 hover:bg-slate-50 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav
          className={`flex-1 py-6 space-y-1 overflow-y-auto font-medium ${collapsed ? "lg:px-2.5 px-4" : "px-4"
            }`}
        >
          {isWorker ? (
            /* ── WORKER: only Quality Records ── */
            <div>
              {!collapsed && (
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.18em] mb-3 ml-3">
                  My Work
                </p>
              )}
              <SidebarItem
                to="/worker/quality-records"
                icon={<ClipboardCheck size={20} />}
                text="Quality Records"
                collapsed={collapsed}
                onClick={closeMobile}
              />
            </div>
          ) : (
            /* ── ADMIN: collapsible sections ── */
            adminSections.map((section, idx) => {
              const isSectionOpen = openGroups[section.key];
              return (
                <div key={section.key} className={idx > 0 ? "pt-5" : ""}>
                  {!collapsed ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(section.key)}
                      className="w-full flex items-center justify-between px-3 mb-2.5 text-[10px] font-black text-slate-400 hover:text-slate-700 uppercase tracking-[0.18em] transition-colors"
                    >
                      <span>{section.label}</span>
                      <ChevronDown
                        size={13}
                        className={`transition-transform duration-200 ${isSectionOpen ? "rotate-0" : "-rotate-90"
                          }`}
                      />
                    </button>
                  ) : (
                    idx > 0 && <div className="hidden lg:block my-2 mx-2 border-t border-slate-100" />
                  )}

                  {(isSectionOpen || collapsed) && (
                    <div className="space-y-1">
                      {section.items.map((item) => (
                        <SidebarItem
                          key={item.to}
                          to={item.to}
                          icon={item.icon}
                          text={item.text}
                          badge={item.badge}
                          badgeTone={item.badgeTone}
                          pulse={item.pulse}
                          collapsed={collapsed}
                          onClick={closeMobile}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>

        {/* Bottom Account & Logout Section */}
        <div
          className={`border-t border-slate-100 bg-slate-50/70 shrink-0 ${collapsed ? "lg:p-2.5 p-4" : "p-4"
            }`}
        >
          <div
            className={`mb-2.5 flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-white border border-slate-200/70 ${collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            title={`${displayName} (${isWorker ? "Worker" : "Admin"})`}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black shrink-0 ${isWorker
                  ? "bg-gradient-to-br from-emerald-500 to-teal-600"
                  : "bg-gradient-to-br from-blue-600 to-indigo-600"
                }`}
            >
              {avatarChar}
            </div>
            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="text-xs font-black text-slate-800 truncate leading-tight">
                {displayName}
              </p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">
                {isWorker ? "Technician" : "Administrator"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Logout Account"
            className={`group w-full flex items-center justify-center gap-2.5 bg-white text-slate-600 border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide transition-all duration-200 shadow-sm ${collapsed ? "lg:px-0" : "px-3"
              }`}
          >
            <LogOut size={16} />
            <span className={collapsed ? "lg:hidden" : ""}>Logout Account</span>
          </button>

          <p
            className={`mt-3 text-[9px] text-center font-bold tracking-widest uppercase text-slate-300 ${collapsed ? "lg:hidden" : ""
              }`}
          >
            System Version 2.4.0
          </p>
        </div>
      </aside>
    </>
  );
}

const BADGE_STYLES = {
  blue: "bg-blue-100 text-blue-700",
  amber: "bg-amber-100 text-amber-700",
  emerald: "bg-emerald-100 text-emerald-700",
  slate: "bg-slate-100 text-slate-600",
};

function SidebarItem({
  to,
  icon,
  text,
  badge = null,
  badgeTone = "slate",
  pulse = false,
  collapsed = false,
  onClick,
}) {
  return (
    <NavLink
      to={to}
      end={to === "/admin"}
      onClick={onClick}
      title={collapsed ? text : undefined}
      className={({ isActive }) =>
        `relative group flex items-center rounded-xl transition-all duration-200
        ${collapsed ? "lg:justify-center lg:px-0 lg:py-3 px-4 py-3" : "justify-between px-4 py-3"}
        ${isActive
          ? "bg-blue-50 text-blue-700 font-bold"
          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-600" />
          )}

          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`relative shrink-0 ${isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"
                } transition-colors`}
            >
              {icon}
              {collapsed && badge !== null && (
                <span
                  className={`hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full ring-2 ring-white ${pulse ? "bg-amber-500 animate-ping" : "bg-blue-600"
                    }`}
                />
              )}
            </span>
            <span className={`text-sm tracking-tight truncate ${collapsed ? "lg:hidden" : ""}`}>
              {text}
            </span>
          </div>

          <div className={`flex items-center gap-1.5 shrink-0 ${collapsed ? "lg:hidden" : ""}`}>
            {badge !== null && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black leading-none ${BADGE_STYLES[badgeTone] || BADGE_STYLES.slate
                  } ${pulse ? "ring-2 ring-amber-300/60" : ""}`}
              >
                {badge}
              </span>
            )}
            <ChevronRight
              size={14}
              className={`transition-all duration-200
                ${isActive
                  ? "text-blue-600 opacity-100 translate-x-0"
                  : "text-slate-300 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"
                }
              `}
            />
          </div>
        </>
      )}
    </NavLink>
  );
}
