import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { toast } from "react-toastify";
import AuthShell, { CleanInput, PrimaryButton } from "../components/auth/AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminRegister() {
  const navigate = useNavigate();

  const [form, setForm]       = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);

  const errors = (() => {
    const e = {};
    const name  = form.name.trim();
    const email = form.email.trim();

    if (!name) e.name = "Full name is required.";
    else if (name.length < 2) e.name = "Name must be at least 2 characters.";

    if (!email) e.email = "Email is required.";
    else if (!EMAIL_RE.test(email)) e.email = "Enter a valid email address.";

    if (!form.password) e.password = "Password is required.";
    else if (form.password.length < 4) e.password = "Password must be at least 4 characters.";
    return e;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    if (Object.keys(errors).length > 0) {
      toast.error(Object.values(errors)[0]);
      return;
    }

    try {
      setLoading(true);
      await api.post("/admin/auth/register", {
        name:     form.name.trim(),
        email:    form.email.trim(),
        password: form.password,
      });
      toast.success("Account Created! You can login now.");
      navigate("/admin/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      accent="blue"
      heroTag="JOIN TOGETHER"
      heroSub="SENTHIL REWINDING WORKS"
      prefixWord="Join"
      highlightWord="SRW"
      subheading="Create your workshop administrator account"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
        <CleanInput
          accent="blue"
          name="name"
          type="text"
          autoComplete="name"
          value={form.name}
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
          onBlur={() => setTouched(p => ({ ...p, name: true }))}
          placeholder="Full name"
          error={touched.name ? errors.name : ""}
        />

        <CleanInput
          accent="blue"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
          onBlur={() => setTouched(p => ({ ...p, email: true }))}
          placeholder="Email address"
          error={touched.email ? errors.email : ""}
        />

        <CleanInput
          accent="blue"
          name="password"
          showToggle
          autoComplete="new-password"
          value={form.password}
          onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
          onBlur={() => setTouched(p => ({ ...p, password: true }))}
          placeholder="Password (min 4 characters)"
          error={touched.password ? errors.password : ""}
        />

        <div className="pt-1">
          <PrimaryButton
            accent="blue"
            label="Create Account"
            loadingLabel="Creating account..."
            loading={loading}
          />
        </div>
      </form>

      <p className="text-center text-xs text-slate-400 mt-6">
        Already have an account?{" "}
        <Link to="/admin/login" className="text-[#2658dc] hover:underline font-semibold">
          Login
        </Link>
      </p>
    </AuthShell>
  );
}
