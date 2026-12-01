import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "../layout/AdminSidebar";
import AdminNavbar from "../layout/AdminNavbar";

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("adminSidebarCollapsed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("adminSidebarCollapsed", String(collapsed));
    } catch {
      // Ignore storage failures
    }
  }, [collapsed]);

  /* Detect session type — worker takes priority */
  const isWorker = !!localStorage.getItem("workerToken");
  const role = isWorker ? "worker" : "admin";

  return (
    <div className="min-h-screen bg-gray-100 flex">

      {/* SIDEBAR */}
      <AdminSidebar
        open={sidebarOpen}
        setOpen={setSidebarOpen}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        role={role}
      />

      {/* MAIN CONTENT */}
      <div
        className={`flex-1 flex flex-col w-full min-w-0 transition-all duration-300 ${
          collapsed ? "lg:ml-[88px]" : "lg:ml-72"
        }`}
      >

        {/* NAVBAR */}
        <AdminNavbar toggleSidebar={() => setSidebarOpen(true)} />

        {/* PAGE CONTENT */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto overflow-x-auto">
          <Outlet />
        </main>

      </div>

    </div>
  );
}
