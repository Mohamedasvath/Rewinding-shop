import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ShieldCheck, HardHat } from "lucide-react";
import api from "../api/axios";
import { toast } from "react-toastify";
import AuthShell, { CleanInput, PrimaryButton } from "../components/auth/AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminLogin() {
  const navigate = useNavigate();

  const [tab, setTab] = useState("admin"); // "admin" | "worker"
  const isWorker = tab === "worker";

  const [rememberMe, setRememberMe] = useState(
    () => !!localStorage.getItem("srw_remember_email")
  );

  /* ── Admin form ── */
  const [adminForm, setAdminForm] = useState({
    email: localStorage.getItem("srw_remember_email") || "",
    password: "",
  });
  const [adminTouched, setAdminTouched] = useState({});
  const [adminLoading, setAdminLoading] = useState(false);

  /* ── Worker form ── */
  const [workerForm, setWorkerForm] = useState({ name: "", phone: "", pin: "" });
  const [workerTouched, setWorkerTouched] = useState({});
  const [workerLoading, setWorkerLoading] = useState(false);

  /* ── Validation rules ── */
  const adminErrors = (() => {
    const e = {};
    const email = adminForm.email.trim();
    if (!email) e.email = "Email is required.";
    else if (!EMAIL_RE.test(email)) e.email = "Enter a valid email address.";

    if (!adminForm.password) e.password = "Password is required.";
    else if (adminForm.password.length < 4) e.password = "Password must be at least 4 characters.";
    return e;
  })();

  const workerErrors = (() => {
    const e = {};
    const name = workerForm.name.trim();
    const phone = workerForm.phone.trim();
    const pin = workerForm.pin.trim();

    if (!name) e.name = "Worker name is required.";
    else if (name.length < 2) e.name = "Name must be at least 2 characters.";

    if (!phone) e.phone = "Phone number is required.";
    else if (!/^\d{7,15}$/.test(phone)) e.phone = "Enter a valid phone number (7–15 digits).";

    if (!pin) e.pin = "Worker PIN is required.";
    else if (pin.length < 4) e.pin = "PIN must be at least 4 characters.";
    return e;
  })();

  const switchTab = (next) => {
    setTab(next);
    setAdminTouched({});
    setWorkerTouched({});
  };

  /* ════════ ADMIN SUBMIT ════════ */
  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setAdminTouched({ email: true, password: true });
    if (Object.keys(adminErrors).length > 0) {
      toast.error(Object.values(adminErrors)[0]);
      return;
    }
    try {
      setAdminLoading(true);
      const email = adminForm.email.trim();
      const { data } = await api.post("/admin/auth/login", {
        email,
        password: adminForm.password,
      });
      if (rememberMe) localStorage.setItem("srw_remember_email", email);
      else localStorage.removeItem("srw_remember_email");

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminInfo", JSON.stringify(data.admin));
      toast.success("Login Successful!");
      navigate("/admin");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid Email or Password");
    } finally {
      setAdminLoading(false);
    }
  };

  /* ════════ WORKER SUBMIT ════════ */
  const handleWorkerSubmit = async (e) => {
    e.preventDefault();
    setWorkerTouched({ name: true, phone: true, pin: true });
    if (Object.keys(workerErrors).length > 0) {
      toast.error(Object.values(workerErrors)[0]);
      return;
    }
    try {
      setWorkerLoading(true);
      const { data } = await api.post("/worker/auth/login", {
        name: workerForm.name.trim(),
        phone: workerForm.phone.trim(),
        pin: workerForm.pin.trim(),
      });
      localStorage.setItem("workerToken", data.token);
      localStorage.setItem("workerInfo", JSON.stringify(data.worker));
      toast.success("Worker Login Successful!");
      navigate("/worker/quality-records");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid credentials");
    } finally {
      setWorkerLoading(false);
    }
  };

  return (
    <AuthShell
      accent={isWorker ? "emerald" : "blue"}
      heroTag={isWorker ? "WORKER LOGIN." : "ADMIN LOGIN."}
      heroSub={isWorker ? "SHOP-FLOOR QUALITY PORTAL" : "CREATE TOGETHER · SRW"}
      prefixWord={isWorker ? "WORKER LOGIN" : "ADMIN PANEL"}
      highlightWord="SRW"
      subheading={isWorker ? "Please login to your worker account" : "Please login to your admin account"}
    >
      {/* ── Top Admin / Worker Switch (easy access above form) ── */}
      <div className="grid grid-cols-2 gap-1.5 bg-[#f4f6fb] p-1 rounded-xl mb-5">
        <button
          type="button"
          onClick={() => switchTab("admin")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all ${!isWorker
              ? "bg-[#2658dc] text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800"
            }`}
        >
          <ShieldCheck size={15} />
          Admin Login
        </button>

        <button
          type="button"
          onClick={() => switchTab("worker")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all ${isWorker
              ? "bg-[#0D906A] text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800"
            }`}
        >
          <HardHat size={15} />
          Worker Login
        </button>
      </div>

      {/* ════════ ADMIN FORM ════════ */}
      {!isWorker && (
        <form noValidate onSubmit={handleAdminSubmit} className="space-y-3.5">
          <CleanInput
            accent="blue"
            name="email"
            type="email"
            autoComplete="email"
            value={adminForm.email}
            onChange={e => setAdminForm(p => ({ ...p, email: e.target.value }))}
            onBlur={() => setAdminTouched(p => ({ ...p, email: true }))}
            placeholder="Email address"
            error={adminTouched.email ? adminErrors.email : ""}
          />

          <CleanInput
            accent="blue"
            name="password"
            showToggle
            autoComplete="current-password"
            value={adminForm.password}
            onChange={e => setAdminForm(p => ({ ...p, password: e.target.value }))}
            onBlur={() => setAdminTouched(p => ({ ...p, password: true }))}
            placeholder="Password"
            error={adminTouched.password ? adminErrors.password : ""}
          />

          <div className="flex items-center justify-between pt-0.5 pb-1">
            <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-[#495AF1] focus:ring-[#495AF1]"
              />
              <span>Remember me</span>
            </label>
            <span className="text-xs text-slate-400 font-medium">Admin Portal</span>
          </div>

          <PrimaryButton
            accent="blue"
            label="Login"
            loadingLabel="Logging in..."
            loading={adminLoading}
          />
        </form>
      )}

      {/* ════════ WORKER FORM ════════ */}
      {isWorker && (
        <form noValidate onSubmit={handleWorkerSubmit} className="space-y-3.5">
          <CleanInput
            accent="emerald"
            type="text"
            autoComplete="name"
            value={workerForm.name}
            onChange={e => setWorkerForm(p => ({ ...p, name: e.target.value }))}
            onBlur={() => setWorkerTouched(p => ({ ...p, name: true }))}
            placeholder="Worker name"
            error={workerTouched.name ? workerErrors.name : ""}
          />

          <CleanInput
            accent="emerald"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            value={workerForm.phone}
            onChange={e => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 15);
              setWorkerForm(p => ({ ...p, phone: digits }));
            }}
            onBlur={() => setWorkerTouched(p => ({ ...p, phone: true }))}
            placeholder="Phone number"
            error={workerTouched.phone ? workerErrors.phone : ""}
          />

          <CleanInput
            accent="emerald"
            showToggle
            inputMode="numeric"
            value={workerForm.pin}
            onChange={e => setWorkerForm(p => ({ ...p, pin: e.target.value }))}
            onBlur={() => setWorkerTouched(p => ({ ...p, pin: true }))}
            placeholder="Worker PIN"
            error={workerTouched.pin ? workerErrors.pin : ""}
          />

          <div className="pt-1">
            <PrimaryButton
              accent="emerald"
              label="Worker Login"
              loadingLabel="Logging in..."
              loading={workerLoading}
            />
          </div>
        </form>
      )}

      <p className="text-center text-xs text-slate-400 mt-5">
        {isWorker ? (
          "Credentials are managed by your Workshop Admin"
        ) : (
          <>
            Don&apos;t have an account?{" "}
            <Link to="/admin/register" className="text-[#2658dc] hover:underline font-semibold">
              Signup
            </Link>
          </>
        )}
      </p>
    </AuthShell>
  );
}
