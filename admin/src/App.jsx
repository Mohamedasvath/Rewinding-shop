import { Routes, Route, Navigate } from "react-router-dom";
import AdminLayout from "./components/layout/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminServices from "./pages/AdminServices";
import AdminLogin from "./pages/AdminLogin";
import AdminRegister from "./pages/AdminRegister";
import ProtectedRoute from "./routes/ProtectedRoute";
import WorkerProtectedRoute from "./routes/WorkerProtectedRoute";
import AllCustomers from "./pages/AllCustomers";
import AdminSettings from "./pages/AdminSettings";
import AdminQualityRecordForm from "./pages/AdminQualityRecordForm";
import QualityRecordView from "./pages/QualityRecordView";
import AdminDChallan from "./pages/AdminChallan";
import TechnicianWorkStatus from "./pages/TechnicianWorkStatus";
import WorkerManagement from "./pages/WorkerManagement";
import PendingRequests from "./pages/PendingRequests";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />

      {/* PUBLIC ROUTES */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/register" element={<AdminRegister />} />

      {/* ADMIN PROTECTED ROUTES */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="services" element={<AdminServices />} />
        <Route path="customers" element={<AllCustomers />} />
        <Route path="quality-records" element={<AdminQualityRecordForm />} />
        <Route path="quality-view" element={<QualityRecordView />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="d-challan" element={<AdminDChallan />} />
        <Route path="technician-status" element={<TechnicianWorkStatus />} />
        <Route path="workers" element={<WorkerManagement />} />
        <Route path="customer-requests" element={<PendingRequests />} />
        <Route path="motor-requests" element={<Navigate to="/admin/customer-requests" replace />} />
      </Route>

      {/* WORKER PROTECTED ROUTES */}
      <Route
        path="/worker"
        element={
          <WorkerProtectedRoute>
            <AdminLayout />
          </WorkerProtectedRoute>
        }
      >
        <Route index element={<Navigate to="quality-records" replace />} />
        <Route path="quality-records" element={<AdminQualityRecordForm />} />
      </Route>
    </Routes>
  );
}

export default App;
