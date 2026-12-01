import { useState } from "react";
import { AlertCircle, Eye, EyeOff, MousePointer2 } from "lucide-react";
import srwMascot3d from "../../assets/srw-mascot-3d.jpg";
import workerMascot3d from "../../assets/worker-mascot-3d.jpg";

/* ─── Soft-Gray Rounded Input ──────────────────────────── */
export function CleanInput({
  error,
  accent = "blue",
  type = "text",
  showToggle = false,
  ...props
}) {
  const [revealed, setRevealed] = useState(false);
  const inputType = showToggle ? (revealed ? "text" : "password") : type;

  const focusCls = accent === "emerald"
    ? "focus-within:bg-white focus-within:border-[#0D906A] focus-within:ring-2 focus-within:ring-[#0D906A]/15"
    : "focus-within:bg-white focus-within:border-[#2658dc] focus-within:ring-2 focus-within:ring-[#2658dc]/15";

  return (
    <div className="space-y-1">
      <div
        className={`flex items-center rounded-xl border transition-all ${
          error
            ? "border-red-400 bg-red-50/70 focus-within:ring-2 focus-within:ring-red-200"
            : `border-slate-200/80 bg-[#f4f6fb] ${focusCls}`
        }`}
      >
        <input
          type={inputType}
          className="w-full px-4 py-3 bg-transparent outline-none text-sm text-slate-900 placeholder:text-slate-400"
          {...props}
        />

        {showToggle && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setRevealed(v => !v)}
            className="pr-3.5 text-slate-400 hover:text-slate-700 transition-colors shrink-0"
            aria-label={revealed ? "Hide" : "Show"}
          >
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>

      {error && (
        <p className="flex items-center gap-1 text-[11px] font-medium text-red-600 pl-1">
          <AlertCircle size={11} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/* ─── Primary Full-Width Button ─────────────────────────── */
export function PrimaryButton({
  label,
  loadingLabel = "Please wait...",
  loading = false,
  accent = "blue",
}) {
  const btnCls = accent === "emerald"
    ? "bg-[#0D906A] hover:bg-[#0a7a59] shadow-[#0D906A]/25"
    : "bg-[#2658dc] hover:bg-[#1c48bf] shadow-[#2658dc]/25";

  return (
    <button
      type="submit"
      disabled={loading}
      className={`w-full py-3 rounded-xl ${btnCls} text-white font-semibold text-sm shadow-lg transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center`}
    >
      {loading ? loadingLabel : label}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   AUTH SHELL — MasterGo-Inspired 3D Studio + Crisp White Form
═══════════════════════════════════════════════════════════ */
export default function AuthShell({
  accent = "blue",
  heroTag = "CREATE TOGETHER",
  heroSub = "SENTHIL REWINDING WORKS",
  prefixWord = "ADMIN",
  highlightWord = "SRW",
  subheading = "Please login to your account",
  children,
}) {
  const isEmerald = accent === "emerald";
  const heroStyle = {
    background: isEmerald
      ? "linear-gradient(180deg, #005842 0%, #007C52 55%, #01AA71 76%, #56B289 100%)"
      : "linear-gradient(180deg, #2860DB 0%, #2050CC 55%, #2F6CDF 76%, #597DDE 100%)",
  };
  const heroImg   = isEmerald ? workerMascot3d : srwMascot3d;
  const boxStroke = isEmerald ? "border-[#0D906A]" : "border-[#6d6af8]";
  const wordGrad  = isEmerald
    ? "from-emerald-600 via-teal-500 to-cyan-600"
    : "from-emerald-500 via-blue-600 to-indigo-600";

  return (
    <div className="min-h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-12 font-sans overflow-x-hidden">

      {/* ══ LEFT COLUMN: 3D STUDIO MASCOT & MOTOR STAGE ══ */}
      <div
        style={heroStyle}
        className="lg:col-span-6 h-[240px] sm:h-[280px] lg:h-auto relative flex flex-col justify-between px-5 pt-4 pb-2 sm:px-8 sm:pt-6 lg:p-10 overflow-hidden transition-all duration-300"
      >
        {/* Top Row: Brand Pill & Italic Display Tag (matches MasterGo reference) */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-white/15 border border-white/25 text-white text-[11px] font-black flex items-center justify-center">
              S
            </span>
            <span className="text-xs font-bold text-white/90 tracking-tight">
              SRW
            </span>
          </div>

          <div className="text-right">
            <p className="text-sm sm:text-xl lg:text-2xl font-extrabold italic tracking-tight text-white leading-none">
              {heroTag}
            </p>
            <p className="text-[9px] sm:text-[10px] font-semibold tracking-[0.2em] text-white/70 uppercase mt-1">
              {heroSub}
            </p>
          </div>
        </div>

        {/* Center/Bottom 3D Illustration — identical height on mobile for Admin & Worker */}
        <div className="relative z-10 flex-1 flex items-center justify-center my-1 lg:my-4">
          <img
            src={heroImg}
            alt="SRW 3D Motor Workshop Mascot"
            style={{
              WebkitMaskImage: "radial-gradient(closest-side, black 55%, rgba(0,0,0,0.65) 76%, transparent 97%)",
              maskImage:       "radial-gradient(closest-side, black 55%, rgba(0,0,0,0.65) 76%, transparent 97%)",
            }}
            className="h-40 sm:h-48 lg:h-auto lg:w-full lg:max-w-[560px] lg:max-h-[410px] w-auto object-contain select-none"
          />
        </div>

        {/* Bottom Studio Footer Strip */}
        <div className="hidden lg:flex items-center justify-between text-[10px] font-semibold text-white/65 tracking-wider uppercase relative z-10">
          <span>Motor Rewinding &amp; Quality Suite</span>
          <span>SRW </span>
        </div>
      </div>

      {/* ══ RIGHT COLUMN: CRISP SWISS-EDITORIAL WHITE FORM ══ */}
      <div className="lg:col-span-6 bg-white relative flex flex-col justify-center items-center px-6 py-8 sm:px-12 lg:py-12 overflow-hidden">

        {/* Subtle minimalist confetti dots matching bottom half of reference */}
        <span className="hidden sm:block absolute top-12 left-12 w-2 h-2 rounded-full bg-amber-400" />
        <span className="hidden sm:block absolute top-20 right-16 w-2.5 h-2.5 rounded-full bg-[#2658dc]/70" />
        <span className="hidden sm:block absolute bottom-14 left-16 w-2 h-2 rounded-full bg-emerald-400" />
        <span className="hidden sm:block absolute bottom-20 right-14 w-2 h-2 rounded-full bg-rose-400" />

        <div className="w-full max-w-[370px] relative z-10">

          {/* Editorial Bounding-Box Title ("Hello → [SRW]") */}
          <div className="mb-6">
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {prefixWord}
              </span>
              <span className="text-xl text-slate-400 font-bold"></span>

              {/* Bounding box with corner handles + cursor pointer */}
             
            </div>

            <p className="text-xs text-slate-400 font-medium text-center mt-3">
              {subheading}
            </p>
          </div>

          {children}
        </div>
      </div>

    </div>
  );
}
