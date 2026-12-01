import { Navigate } from "react-router-dom";

export default function WorkerProtectedRoute({ children }) {
  const token = localStorage.getItem("workerToken");
  if (!token) return <Navigate to="/admin/login" replace />;
  return children;
}
