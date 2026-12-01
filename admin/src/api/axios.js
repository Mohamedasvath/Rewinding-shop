import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the right token automatically
// Worker routes use workerToken; everything else uses adminToken
api.interceptors.request.use((config) => {
  const workerToken = localStorage.getItem("workerToken");
  const adminToken  = localStorage.getItem("adminToken");

  // Worker auth routes — always use workerToken if present
  const url = config.url || "";
  const isWorkerRoute = url.startsWith("/worker/");

  if (isWorkerRoute && workerToken) {
    config.headers.Authorization = `Bearer ${workerToken}`;
  } else if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  // If neither token exists, send without Authorization header

  return config;
});

export default api;
