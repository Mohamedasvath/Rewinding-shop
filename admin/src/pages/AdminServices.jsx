import { useEffect, useState, useMemo, useCallback, useRef, memo } from "react";
import api from "../api/axios";
import {
  Trash2, Search, User, ClipboardCheck, X,
  Plus, Layers, AlertTriangle,
  Pencil, User2, Settings, ClipboardList,
  CheckCircle2, AlertCircle, Loader2, Wrench
} from "lucide-react";
import { toast } from "react-toastify";

/* ─────────────── CONSTANTS (outside component — never recreated) ─────────────── */
const EMPTY = {
  srfNumber: "", trackingCode: "", customerName: "", phone: "",
  address: "", date: "",
  make: "", hp: "", rpm: "", kw: "", volts: "", amps: "",
  phase: "", type: "", ins: "", frame: "",
  serialNumber: "", gatePassNumber: "", gatePassDate: "",
  technician: "", stage: "",
  natureOfComplaint: "", sparesReceived: ""
};

/* ─────────────── HELPERS ─────────────── */
const MotorField = memo(({ label, value }) => (
  <div className="flex flex-col gap-[2px]">
    <span className="text-[9px] text-slate-400 uppercase tracking-wide font-semibold">
      {label}
    </span>
    <span className={`text-[12px] leading-snug ${value ? "text-slate-700 font-medium" : "text-slate-300 italic"}`}>
      {value || "Not specified"}
    </span>
  </div>
));

/* ─────────────── FORM INPUT ─────────────── */
const FormInput = memo(({ label, placeholder, value, onChange, onBlur, error, touched: t, type = "text", required: req, mono }) => {
  const hasError = t && error;
  const isValid = t && !error && value;
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
          {label}{req && <span className="text-red-400 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          className={`w-full px-3 py-2.5 rounded-lg border text-sm outline-none transition-all
            ${mono ? "font-mono" : ""}
            ${hasError
              ? "border-red-300 bg-red-50 focus:ring-2 focus:ring-red-200"
              : isValid
                ? "border-emerald-300 bg-emerald-50/30 focus:ring-2 focus:ring-emerald-200"
                : "border-slate-200 bg-white focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
            }`}
        />
        {isValid && <CheckCircle2 size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-500" />}
        {hasError && <AlertCircle size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-red-400" />}
      </div>
      {hasError && <p className="text-[10px] text-red-500 font-medium">{error}</p>}
    </div>
  );
});

const FormTextarea = memo(({ label, placeholder, value, onChange, rows = 2 }) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</label>}
    <textarea
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      rows={rows}
      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm outline-none resize-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
    />
  </div>
));

const FormSelect = memo(({ label, value, onChange, children }) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</label>}
    <select
      value={value}
      onChange={onChange}
      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all appearance-none cursor-pointer"
    >
      {children}
    </select>
  </div>
));

/* ─────────────── SECTION HEADER ─────────────── */
const SectionHeader = memo(({ icon: Icon, label, color }) => (
  <div className={`flex items-center gap-2 pb-2 border-b ${color === 'blue' ? 'border-blue-100' : color === 'amber' ? 'border-amber-100' : color === 'emerald' ? 'border-emerald-100' : 'border-purple-100'}`}>
    <div className={`p-1.5 rounded-md ${color === 'blue' ? 'bg-blue-50 text-blue-600' : color === 'amber' ? 'bg-amber-50 text-amber-600' : color === 'emerald' ? 'bg-emerald-50 text-emerald-600' : 'bg-purple-50 text-purple-600'}`}>
      <Icon size={12} />
    </div>
    <span className={`text-[10px] font-black uppercase tracking-widest ${color === 'blue' ? 'text-blue-600' : color === 'amber' ? 'text-amber-600' : color === 'emerald' ? 'text-emerald-600' : 'text-purple-600'}`}>
      {label}
    </span>
  </div>
));

/* ══════════════════════════════════════════════
   ADD / EDIT MODAL — isolated component so the
   main table NEVER re-renders while typing
══════════════════════════════════════════════ */
const ServiceModal = memo(({ initialForm, editingId, services, technicians, statuses, onClose, onSaved }) => {
  const [form, setFormState] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeField, setActiveField] = useState(null);
  const suggBoxRef = useRef(null);
  const debounceRef = useRef(null);

  /* close suggestions on outside click */
  useEffect(() => {
    const h = (e) => { if (suggBoxRef.current && !suggBoxRef.current.contains(e.target)) setShowSuggestions(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  /* duplicate check */
  const isDuplicate = useMemo(() => {
    if (editingId) return false;
    const v = form.srfNumber.trim().toLowerCase();
    return v ? services.some(s => s.srfNumber?.trim().toLowerCase() === v) : false;
  }, [form.srfNumber, services, editingId]);

  /* validate */
  const validate = useCallback((data, dup) => {
    const e = {};
    if (!data.srfNumber.trim()) e.srfNumber = "SRF Number is required";
    if (dup) e.srfNumber = "⚠ SRF already exists";
    if (!data.customerName.trim()) e.customerName = "Customer name is required";
    if (data.phone && !/^\d{7,15}$/.test(data.phone.trim())) e.phone = "Invalid phone number";
    return e;
  }, []);

  /* form change */
  const setField = useCallback((field, value) => {
    setFormState(prev => {
      const updated = { ...prev, [field]: value };
      return updated;
    });
    setActiveField(field);

    // validate only touched fields — read latest form via functional update pattern
    setFormErrors(prevErrs => {
      if (!touched[field]) return prevErrs;
      // re-validate inline (we need the new value)
      const updated = { ...form, [field]: value };
      return validate(updated, field === "srfNumber" ? false : isDuplicate);
    });

    // debounce suggestion search (150ms) so fast typing doesn't lag
    if ((field === "srfNumber" || field === "customerName") && value.length > 1) {
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const v = value.toLowerCase();
        const m = services.filter(s =>
          String(s.srfNumber || "").toLowerCase().includes(v) ||
          String(s.customerName || "").toLowerCase().includes(v) ||
          String(s.phone || "").includes(v)
        ).slice(0, 6);
        setSuggestions(m);
        setShowSuggestions(m.length > 0);
      }, 150);
    } else {
      clearTimeout(debounceRef.current);
      setShowSuggestions(false);
    }
  }, [form, touched, validate, isDuplicate, services]);

  const blur = useCallback((field) => {
    setTouched(p => ({ ...p, [field]: true }));
    setFormErrors(validate(form, isDuplicate));
  }, [form, validate, isDuplicate]);

  /* autofill from suggestion */
  const pick = useCallback((s) => {
    setFormState({
      srfNumber: s.srfNumber || "", trackingCode: s.trackingCode || "",
      customerName: s.customerName || "", phone: s.phone || "",
      address: s.address || "",
      date: s.updatedDate ? new Date(s.updatedDate).toISOString().split("T")[0] : "",
      make: s.motorDetails?.make || "", hp: s.motorDetails?.hp || "",
      rpm: s.motorDetails?.rpm || "", kw: s.motorDetails?.kw || "",
      volts: s.motorDetails?.volts || "", amps: s.motorDetails?.amps || "",
      phase: s.motorDetails?.phase || "", type: s.motorDetails?.type || "",
      ins: s.motorDetails?.ins || "", frame: s.motorDetails?.frame || "",
      serialNumber: s.motorDetails?.serialNumber || "",
      gatePassNumber: s.motorDetails?.gatePassNumber || "",
      gatePassDate: s.motorDetails?.gatePassDate ? new Date(s.motorDetails.gatePassDate).toISOString().split("T")[0] : "",
      technician: s.technician || "", stage: s.stage || "",
      natureOfComplaint: s.natureOfComplaint || "",
      sparesReceived: s.sparesReceived || "",
    });
    setShowSuggestions(false); setActiveField(null);
    setFormErrors({}); setTouched({});
  }, []);

  /* submit */
  const submit = async (e) => {
    e.preventDefault();
    setTouched({ srfNumber: true, customerName: true, phone: true });
    const errs = validate(form, isDuplicate);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setIsSubmitting(true);
    try {
      const payload = {
        srfNumber: form.srfNumber, trackingCode: form.trackingCode,
        customerName: form.customerName, phone: form.phone, address: form.address,
        date: form.date ? new Date(form.date) : new Date(),
        technician: form.technician, stage: form.stage,
        motorDetails: {
          make: form.make, hp: form.hp, rpm: form.rpm, kw: form.kw,
          volts: form.volts, amps: form.amps, phase: form.phase,
          type: form.type, ins: form.ins, frame: form.frame,
          serialNumber: form.serialNumber, gatePassNumber: form.gatePassNumber,
          gatePassDate: form.gatePassDate || null,
        },
        natureOfComplaint: form.natureOfComplaint,
        sparesReceived: form.sparesReceived,
      };
      if (editingId) {
        await api.put(`/service/${editingId}`, payload);
        toast.success("Record updated ✓");
      } else {
        await api.post("/service", payload);
        toast.success("Service created ✓");
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-center items-center z-[110] p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[92vh] border border-slate-100">

        {/* Modal header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 bg-slate-50 rounded-t-2xl shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Settings size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">{editingId ? "Edit Service Record" : "New Service Entry"}</h2>
              <p className="text-[10px] text-slate-400">Fields marked <span className="text-red-400 font-bold">*</span> are required</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-500">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto">
          <form onSubmit={submit} className="p-6 space-y-6">

            {/* ── ROW 1: SRF + Job Code + Date ── */}
            <div ref={suggBoxRef} className="space-y-4">
              <SectionHeader icon={User2} label="Client Information" color="blue" />
              <div className="grid grid-cols-3 gap-4">

                {/* SRF with autocomplete */}
                <div className="relative">
                  <FormInput
                    label="SRF Number" required placeholder="e.g. SRF-001"
                    value={form.srfNumber}
                    onChange={e => setField("srfNumber", e.target.value)}
                    onBlur={() => { blur("srfNumber"); setTimeout(() => setShowSuggestions(false), 180); }}
                    error={formErrors.srfNumber} touched={touched.srfNumber}
                  />
                  {isDuplicate && !touched.srfNumber && (
                    <p className="text-[10px] text-red-500 font-medium mt-0.5 flex items-center gap-1">
                      <AlertCircle size={9} /> Already exists
                    </p>
                  )}
                  {showSuggestions && activeField === "srfNumber" && suggestions.length > 0 && (
                    <div className="absolute top-full left-0 w-[280px] bg-white border border-slate-200 mt-1 rounded-xl shadow-2xl z-[200] overflow-hidden">
                      <p className="px-3 py-1.5 text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b">Existing Records</p>
                      {suggestions.map(s => (
                        <div key={s._id} onMouseDown={() => pick(s)}
                          className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-slate-50 last:border-0">
                          <p className="text-xs font-bold text-slate-800">{s.srfNumber} — {s.customerName}</p>
                          <p className="text-[10px] text-slate-400">{s.phone}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <FormInput label="Job / Tracking Code" placeholder="e.g. TRK-123"
                  value={form.trackingCode} onChange={e => setField("trackingCode", e.target.value)}
                  error={formErrors.trackingCode} touched={touched.trackingCode}
                />
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date</label>
                  <input type="date" value={form.date} onChange={e => setField("date", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                  />
                </div>
              </div>

              {/* Customer Name + Phone + Address */}
              <div className="grid grid-cols-3 gap-4">
                <div className="relative">
                  <FormInput label="Customer Name" required placeholder="Full name"
                    value={form.customerName}
                    onChange={e => setField("customerName", e.target.value)}
                    onBlur={() => { blur("customerName"); setTimeout(() => setShowSuggestions(false), 180); }}
                    error={formErrors.customerName} touched={touched.customerName}
                  />
                  {showSuggestions && activeField === "customerName" && suggestions.length > 0 && (
                    <div className="absolute top-full left-0 w-[280px] bg-white border border-slate-200 mt-1 rounded-xl shadow-2xl z-[200] overflow-hidden">
                      <p className="px-3 py-1.5 text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b">Existing Customers</p>
                      {suggestions.map(s => (
                        <div key={s._id} onMouseDown={() => pick(s)}
                          className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-slate-50 last:border-0">
                          <p className="text-xs font-bold text-slate-800">{s.customerName}</p>
                          <p className="text-[10px] text-slate-400">{s.srfNumber} · {s.phone}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <FormInput label="Phone" placeholder="10-digit number"
                  value={form.phone} onChange={e => setField("phone", e.target.value)}
                  onBlur={() => blur("phone")}
                  error={formErrors.phone} touched={touched.phone}
                />
                <FormInput label="Address" placeholder="City / Area"
                  value={form.address} onChange={e => setField("address", e.target.value)}
                />
              </div>

              {/* Gate Pass Block */}
              <div className="grid grid-cols-2 gap-4">
                <FormInput label="Gate Pass Number" placeholder="e.g. GP-001"
                  value={form.gatePassNumber} mono onChange={e => setField("gatePassNumber", e.target.value)}
                />
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Gate Pass Date</label>
                  <input type="date" value={form.gatePassDate} onChange={e => setField("gatePassDate", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* ── ROW 2: Complaints ── */}
            <div className="space-y-3">
              <SectionHeader icon={ClipboardList} label="Complaints & Spares" color="amber" />
              <div className="grid grid-cols-2 gap-4">
                <FormTextarea label="Nature of Complaint" placeholder="Describe the problem..."
                  value={form.natureOfComplaint} onChange={e => setField("natureOfComplaint", e.target.value)}
                />
                <FormTextarea label="Spares Received" placeholder="List spares received..."
                  value={form.sparesReceived} onChange={e => setField("sparesReceived", e.target.value)}
                />
              </div>
            </div>

            {/* ── ROW 3: Motor Details ── */}
            <div className="space-y-3">
              <SectionHeader icon={Wrench} label="Motor / Technical Details" color="emerald" />
              <div className="grid grid-cols-4 gap-3">
                <FormInput label="Make" placeholder="e.g. Siemens" value={form.make} onChange={e => setField("make", e.target.value)} />
                <FormInput label="HP" placeholder="e.g. 5" value={form.hp} onChange={e => setField("hp", e.target.value)} />
                <FormInput label="RPM" placeholder="e.g. 1440" value={form.rpm} onChange={e => setField("rpm", e.target.value)} />
                <FormInput label="KW" placeholder="e.g. 3.7" value={form.kw} onChange={e => setField("kw", e.target.value)} />
                <FormInput label="Volts" placeholder="e.g. 415" value={form.volts} onChange={e => setField("volts", e.target.value)} />
                <FormInput label="Amps" placeholder="e.g. 8.5" value={form.amps} onChange={e => setField("amps", e.target.value)} />
                <FormInput label="Phase" placeholder="e.g. 3" value={form.phase} onChange={e => setField("phase", e.target.value)} />
                <FormInput label="Type" placeholder="e.g. TEFC" value={form.type} onChange={e => setField("type", e.target.value)} />
                <FormInput label="Insulation" placeholder="e.g. F" value={form.ins} onChange={e => setField("ins", e.target.value)} />
                <FormInput label="Frame" placeholder="e.g. 132M" value={form.frame} onChange={e => setField("frame", e.target.value)} />
                <FormInput label="Serial Number" placeholder="S/N" value={form.serialNumber} mono onChange={e => setField("serialNumber", e.target.value)} />
              </div>
            </div>

            {/* ── ROW 4: Assignment ── */}
            <div className="space-y-3">
              <SectionHeader icon={User} label="Assignment" color="purple" />
              <div className="grid grid-cols-2 gap-4">
                <FormSelect label="Assign Technician" value={form.technician} onChange={e => setField("technician", e.target.value)}>
                  <option value="">— Select Technician —</option>
                  {technicians.map(t => <option key={t._id} value={t.name}>{t.name}</option>)}
                </FormSelect>
                <FormSelect label="Initial Stage" value={form.stage} onChange={e => setField("stage", e.target.value)}>
                  <option value="">— Select Stage —</option>
                  {statuses.map(st => <option key={st._id} value={st.name}>{st.name}</option>)}
                </FormSelect>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting || (!editingId && isDuplicate)}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black rounded-xl transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 text-sm"
            >
              {isSubmitting
                ? <><Loader2 size={16} className="animate-spin" /> Processing...</>
                : editingId ? "💾 Save Changes" : "✓ Create Service Record"
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  );
});

/* ─────────────── STATUS COLOR HELPER ─────────────── */
const stageColor = (stage) => {
  if (!stage) return { row: "", badge: "bg-slate-100 text-slate-500 border-slate-300", select: "bg-white text-slate-600 border-slate-300" };
  const s = stage.toLowerCase();
  if (s === "completed")
    return { row: "bg-emerald-50/40", badge: "bg-emerald-100 text-emerald-800 border-emerald-300", select: "bg-emerald-50 text-emerald-800 border-emerald-300" };
  if (s.includes("pending") || s.includes("waiting"))
    return { row: "bg-orange-50/30", badge: "bg-orange-100 text-orange-800 border-orange-300", select: "bg-orange-50 text-orange-800 border-orange-300" };
  if (s.includes("repair") || s.includes("winding") || s.includes("work"))
    return { row: "bg-blue-50/30", badge: "bg-blue-100 text-blue-800 border-blue-300", select: "bg-blue-50 text-blue-800 border-blue-300" };
  if (s.includes("test") || s.includes("check") || s.includes("quality"))
    return { row: "bg-purple-50/30", badge: "bg-purple-100 text-purple-800 border-purple-300", select: "bg-purple-50 text-purple-800 border-purple-300" };
  if (s.includes("dispatch") || s.includes("ready"))
    return { row: "bg-teal-50/30", badge: "bg-teal-100 text-teal-800 border-teal-300", select: "bg-teal-50 text-teal-800 border-teal-300" };
  return { row: "bg-amber-50/30", badge: "bg-amber-100 text-amber-800 border-amber-300", select: "bg-amber-50 text-amber-800 border-amber-300" };
};

/* ─────────────── SHARED BORDERED TD ─────────────── */
const Td = ({ children, className = "", center = false }) => (
  <td className={`border border-slate-200 px-2.5 py-2 text-xs align-top ${center ? "text-center" : ""} ${className}`}>
    {children}
  </td>
);

/* ─────────────── TABLE ROW — memoized ─────────────── */
const ServiceRow = memo(({ s, idx, isNew, technicians, statuses, onEdit, onDelete, onStatusChange, onTechChange, onMarkSeen }) => {
  const sc = stageColor(s.stage);
  return (
    <tr
      onClick={() => isNew && onMarkSeen(s._id)}
      className={`hover:brightness-95 transition-all ${isNew ? "cursor-pointer bg-yellow-50 ring-2 ring-inset ring-yellow-400" : (idx % 2 === 0 ? "bg-white" : "bg-slate-50/60")} ${!isNew ? sc.row : ""}`}
    >
      {/* # + NEW badge */}
      <Td center className="w-10">
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-slate-400 font-bold">{idx + 1}</span>
          {isNew && (
            <span className="text-[8px] font-black text-yellow-900 bg-yellow-400 px-1.5 py-0.5 rounded-full leading-tight animate-pulse whitespace-nowrap">
              ✦ NEW
            </span>
          )}
        </div>
      </Td>

      {/* SRF + Tracking */}
      <Td className="w-[140px]">
        <div className="font-black text-blue-700 text-[12px] leading-tight mb-1.5">{s.srfNumber}</div>
        {s.trackingCode ? (
          <div
            className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-300 rounded-lg px-2 py-1.5 cursor-pointer hover:bg-emerald-100 transition-colors group"
            onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(s.trackingCode); toast.success("Copied!"); }}
            title="Click to copy"
          >
            <span className="text-emerald-600 shrink-0">📦</span>
            <div className="min-w-0">
              <div className="text-[7px] font-black text-emerald-500 uppercase tracking-widest">Tracking</div>
              <div className="text-[11px] font-black text-emerald-800 truncate">{s.trackingCode}</div>
            </div>
            <span className="text-[7px] text-emerald-400 ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">copy</span>
          </div>
        ) : (
          <div className="text-[9px] text-slate-300 italic">No tracking</div>
        )}
      </Td>

      {/* Date */}
      <Td className="w-[95px] whitespace-nowrap">
        <div className="text-[11px] font-semibold text-slate-700">
          {s.updatedDate ? new Date(s.updatedDate).toLocaleDateString("en-IN") : "—"}
        </div>
        {s.motorDetails?.gatePassDate && (
          <div className="text-[9px] text-slate-400 mt-0.5">GP: {new Date(s.motorDetails.gatePassDate).toLocaleDateString("en-IN")}</div>
        )}
      </Td>

      {/* Customer */}
      <Td className="w-[160px]">
        <div className="font-bold text-slate-800 text-[12px] leading-tight">{s.customerName}</div>
        {s.phone && <div className="text-[10px] text-slate-500 mt-1">📞 {s.phone}</div>}
        {s.address && <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">📍 {s.address}</div>}
      </Td>

      {/* Motor Details */}
      <Td className="w-[220px]">
        <div className="grid grid-cols-2 gap-x-2 gap-y-[3px] text-[10px]">
          {[["Make",s.motorDetails?.make],["HP",s.motorDetails?.hp],["RPM",s.motorDetails?.rpm],
            ["KW",s.motorDetails?.kw],["Volts",s.motorDetails?.volts],["Amps",s.motorDetails?.amps],
            ["Phase",s.motorDetails?.phase],["Type",s.motorDetails?.type],["Ins",s.motorDetails?.ins],
            ["Frame",s.motorDetails?.frame],["S/N",s.motorDetails?.serialNumber],["G.P.",s.motorDetails?.gatePassNumber],
          ].map(([lbl,val]) => (
            <div key={lbl} className="flex gap-1 items-baseline">
              <span className="text-slate-400 font-semibold shrink-0 w-[30px]">{lbl}</span>
              <span className="text-slate-700 font-medium truncate">{val || <span className="text-slate-300">—</span>}</span>
            </div>
          ))}
        </div>
      </Td>

      {/* Complaint + Spares */}
      <Td className="w-[170px]">
        <div className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Complaint</div>
        <div className="text-[11px] text-slate-700 leading-snug line-clamp-3 mb-2">
          {s.natureOfComplaint || <span className="text-slate-300 italic">—</span>}
        </div>
        <div className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Spares</div>
        <div className="text-[11px] text-slate-700 leading-snug line-clamp-2">
          {s.sparesReceived || <span className="text-slate-300 italic">—</span>}
        </div>
      </Td>

      {/* Technician */}
      <Td className="w-[130px]">
        {s.technician ? (
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="w-5 h-5 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center shrink-0">
              <span className="text-[9px] font-black text-indigo-700">{s.technician.charAt(0).toUpperCase()}</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-700 truncate">{s.technician}</span>
          </div>
        ) : (
          <div className="text-[9px] text-orange-600 font-bold bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded mb-1.5 w-fit">⚠ Unassigned</div>
        )}
        <select value={s.technician || ""} onChange={e => onTechChange(s._id, e.target.value)}
          onClick={e => e.stopPropagation()}
          className="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-[10px] font-semibold outline-none cursor-pointer">
          <option value="">Assign…</option>
          {technicians.map(t => <option key={t._id} value={t.name}>{t.name}</option>)}
        </select>
      </Td>

      {/* Status */}
      <Td className="w-[130px]">
        <div className={`text-[9px] font-black uppercase tracking-wide px-2 py-0.5 rounded border mb-1.5 w-fit ${sc.badge}`}>{s.stage || "—"}</div>
        <select value={s.stage} onChange={e => onStatusChange(s, e.target.value)}
          onClick={e => e.stopPropagation()}
          className={`w-full text-[10px] font-semibold px-1.5 py-1 rounded border outline-none cursor-pointer ${sc.select}`}>
          {statuses.map(st => <option key={st._id} value={st.name}>{st.name}</option>)}
        </select>
      </Td>

      {/* Actions */}
      <Td center className="w-[70px]">
        <div className="flex flex-col gap-1 items-center">
          <button onClick={e => { e.stopPropagation(); onEdit(s); }}
            className="w-full flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 transition-colors">
            <Pencil size={10} /> Edit
          </button>
          <button onClick={e => { e.stopPropagation(); onDelete(s); }}
            className="w-full flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded border border-red-200 transition-colors">
            <Trash2 size={10} /> Del
          </button>
        </div>
      </Td>
    </tr>
  );
});

/* ══════════════════════════════════════════════
   MAIN COMPONENT — only manages data + modals
══════════════════════════════════════════════ */
export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [activeModal, setActiveModal] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [receiverName, setReceiverName] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [modalInitialForm, setModalInitialForm] = useState(EMPTY);

  /* NEW-record highlighting — persisted across page refresh */
  const [newIds, setNewIds] = useState(() => {
    try {
      const stored = localStorage.getItem("svc_newIds");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch { return new Set(); }
  });

  const addNewId = useCallback((id) => {
    if (!id) return;
    setNewIds(prev => {
      const next = new Set([...prev, id]);
      localStorage.setItem("svc_newIds", JSON.stringify([...next]));
      return next;
    });
  }, []);

  const markSeen = useCallback((id) => {
    setNewIds(prev => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      localStorage.setItem("svc_newIds", JSON.stringify([...next]));
      return next;
    });
  }, []);

  /* fetch */
  const fetchAll = useCallback(async () => {
    try {
      const [s, t, st] = await Promise.all([
        api.get("/service"), api.get("/technicians"), api.get("/status")
      ]);
      setServices(s.data); setTechnicians(t.data); setStatuses(st.data);
    } catch { toast.error("Database sync failed"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* open new entry */
  const openNew = useCallback(() => {
    setEditingId(null);
    setModalInitialForm(EMPTY);
    setActiveModal("addService");
  }, []);

  /* open edit */
  const openEdit = useCallback((s) => {
    setEditingId(s._id);
    setModalInitialForm({
      srfNumber: s.srfNumber || "", trackingCode: s.trackingCode || "",
      customerName: s.customerName || "", phone: s.phone || "",
      address: s.address || "",
      date: s.updatedDate ? new Date(s.updatedDate).toISOString().split("T")[0] : "",
      make: s.motorDetails?.make || "", hp: s.motorDetails?.hp || "",
      rpm: s.motorDetails?.rpm || "", kw: s.motorDetails?.kw || "",
      volts: s.motorDetails?.volts || "", amps: s.motorDetails?.amps || "",
      phase: s.motorDetails?.phase || "", type: s.motorDetails?.type || "",
      ins: s.motorDetails?.ins || "", frame: s.motorDetails?.frame || "",
      serialNumber: s.motorDetails?.serialNumber || "",
      gatePassNumber: s.motorDetails?.gatePassNumber || "",
      gatePassDate: s.motorDetails?.gatePassDate ? new Date(s.motorDetails.gatePassDate).toISOString().split("T")[0] : "",
      technician: s.technician || "", stage: s.stage || "",
      natureOfComplaint: s.natureOfComplaint || "",
      sparesReceived: s.sparesReceived || "",
    });
    setActiveModal("addService");
  }, []);

  const closeModal = useCallback(() => setActiveModal(null), []);

  const handleSaved = useCallback((newId) => {
    if (newId) addNewId(newId);
    if (newId) toast.info("🆕 New record added — highlighted at top", { autoClose: 3000 });
    setActiveModal(null);
    fetchAll();
  }, [fetchAll, addNewId]);

  const handleStatusChange = useCallback(async (service, value) => {
    if (value === "Completed") { setSelectedService(service); setActiveModal("challan"); return; }
    try { await api.put(`/service/${service._id}`, { stage: value }); toast.success("Status updated"); fetchAll(); }
    catch { toast.error("Update failed"); }
  }, [fetchAll]);

  const handleTechChange = useCallback(async (id, name) => {
    try { await api.put(`/service/${id}`, { technician: name }); toast.success(`Assigned to ${name}`); fetchAll(); }
    catch { toast.error("Failed"); }
  }, [fetchAll]);

  const handleDelete = useCallback((s) => {
    setSelectedService(s);
    setActiveModal("confirmDelete");
  }, []);

  const filtered = useMemo(() => {
    const t = search.toLowerCase();
    return services
      .filter(s =>
        [s.srfNumber, s.trackingCode, s.customerName, s.phone, s.technician, s.stage, s.motorDetails?.serialNumber, s.address]
          .some(f => String(f || "").toLowerCase().includes(t))
      )
      .sort((a, b) => {
        const aNew = newIds.has(a._id), bNew = newIds.has(b._id);
        if (aNew && !bNew) return -1;
        if (!aNew && bNew) return 1;
        const da = a.updatedDate ? new Date(a.updatedDate).getTime() : 0;
        const db = b.updatedDate ? new Date(b.updatedDate).getTime() : 0;
        return db - da;
      });
  }, [services, search, newIds]);

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="animate-spin text-blue-600" size={32} />
    </div>
  );

  /* ══════════════ RENDER ══════════════ */
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <div className="p-4 md:p-6">

        {/* Header */}
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2">
              <Settings className="text-blue-600" size={26} /> SERVICE MANAGEMENT
            </h1>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mt-0.5">Workshop Admin Panel</p>
          </div>
          <button
            onClick={openNew}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-200"
          >
            <Plus size={16} /> New Entry
          </button>
        </div>

        {/* Search + buttons */}
        <div className="max-w-[1400px] mx-auto mb-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search by SRF, name, phone, tracking..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-400 outline-none text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button onClick={() => setActiveModal("tech")}
            className="bg-white border border-slate-200 px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 shadow-sm flex items-center gap-2 text-sm font-bold whitespace-nowrap">
            <User size={15} /> Techs
          </button>
          <button onClick={() => setActiveModal("status")}
            className="bg-white border border-slate-200 px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 shadow-sm flex items-center gap-2 text-sm font-bold whitespace-nowrap">
            <Layers size={15} /> Stages
          </button>
        </div>

        {/* ══════ UNIFIED SWIPEABLE TABLE — same layout on all screen sizes ══════ */}
        <div className="max-w-[1400px] mx-auto bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-700 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-200">
              {filtered.length} record{filtered.length !== 1 ? "s" : ""}{search ? " found" : " total"} · Sorted newest first
            </span>
            <span className="text-[10px] text-slate-400">Service Register</span>
          </div>
          {/* Mobile swipe hint */}
          <div className="md:hidden flex items-center justify-center gap-2 py-2 bg-blue-50 border-b border-blue-100">
            <span className="text-blue-500 text-[11px] font-bold tracking-wide">← Swipe left / right to view all columns →</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-xs">
              <colgroup>
                <col style={{ width: "36px"  }} />
                <col style={{ width: "140px" }} />
                <col style={{ width: "95px"  }} />
                <col style={{ width: "160px" }} />
                <col style={{ width: "220px" }} />
                <col style={{ width: "170px" }} />
                <col style={{ width: "130px" }} />
                <col style={{ width: "130px" }} />
                <col style={{ width: "70px"  }} />
              </colgroup>
              <thead>
                <tr className="bg-slate-700 text-white">
                  {[
                    { label: "#",                  sub: ""                    },
                    { label: "SRF No.",            sub: "ID / Tracking"       },
                    { label: "Date",               sub: "Received / GP Date"  },
                    { label: "Customer",           sub: "Name · Phone · Area" },
                    { label: "Motor Details",      sub: "Technical specs"     },
                    { label: "Complaint / Spares", sub: "Issue & parts"       },
                    { label: "Technician",         sub: "Assigned worker"     },
                    { label: "Status",             sub: "Current stage"       },
                    { label: "Actions",            sub: ""                    },
                  ].map((h, i) => (
                    <th key={i} className="border border-slate-600 px-2.5 py-2.5 text-left font-black uppercase tracking-wider whitespace-nowrap">
                      <div className="text-[10px] text-white">{h.label}</div>
                      {h.sub && <div className="text-[8px] font-normal text-slate-400 mt-0.5 normal-case tracking-normal">{h.sub}</div>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center py-16 text-slate-400 border border-slate-200">No records found</td>
                  </tr>
                )}
                {filtered.map((s, idx) => (
                  <ServiceRow
                    key={s._id}
                    s={s}
                    idx={idx}
                    isNew={newIds.has(s._id)}
                    technicians={technicians}
                    statuses={statuses}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                    onStatusChange={handleStatusChange}
                    onTechChange={handleTechChange}
                    onMarkSeen={markSeen}
                  />
                ))}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-300">
                    <td colSpan={9} className="border border-slate-200 px-3 py-2 text-[10px] text-slate-500 font-semibold">
                      Total: {filtered.length} · Completed: {filtered.filter(s => s.stage === "Completed").length} · In Progress: {filtered.filter(s => s.stage !== "Completed").length}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>

      {/* ══════════ ADD / EDIT MODAL (isolated component) ══════════ */}
      {activeModal === "addService" && (
        <ServiceModal
          key={editingId || "new"}
          initialForm={modalInitialForm}
          editingId={editingId}
          services={services}
          technicians={technicians}
          statuses={statuses}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}

      {/* ══════════ DELETE CONFIRM ══════════ */}
      {activeModal === "confirmDelete" && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-center items-center z-[120] p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-7 text-center border border-slate-100">
            <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-500">
              <AlertTriangle size={28} />
            </div>
            <h3 className="text-lg font-black text-slate-900">Delete Record?</h3>
            <p className="text-slate-500 text-sm mt-1">
              <span className="font-bold text-slate-800">{selectedService?.srfNumber}</span> will be permanently removed.
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setActiveModal(null)}
                className="flex-1 py-2.5 bg-slate-100 font-bold rounded-xl hover:bg-slate-200 transition-colors text-sm">
                Cancel
              </button>
              <button onClick={() => {
                api.delete(`/service/${selectedService._id}`)
                  .then(() => { fetchAll(); setActiveModal(null); toast.success("Deleted"); });
              }}
                className="flex-1 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors text-sm">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ TECH / STAGE MODAL ══════════ */}
      {(activeModal === "tech" || activeModal === "status") && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-center items-center z-[110] p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border border-slate-100 overflow-hidden">
            <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-black text-slate-900 text-sm uppercase tracking-widest">
                {activeModal === "tech" ? "Manage Technicians" : "Manage Stages"}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors text-slate-500">
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <div className="flex gap-2 mb-4">
                <input
                  value={newItemName} onChange={e => setNewItemName(e.target.value)}
                  onKeyDown={async e => {
                    if (e.key === "Enter" && newItemName.trim()) {
                      await api.post(activeModal === "tech" ? "/technicians" : "/status", { name: newItemName });
                      setNewItemName(""); fetchAll();
                    }
                  }}
                  placeholder="Enter name..."
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm focus:ring-2 focus:ring-blue-200"
                />
                <button onClick={async () => {
                  if (!newItemName.trim()) return;
                  await api.post(activeModal === "tech" ? "/technicians" : "/status", { name: newItemName });
                  setNewItemName(""); fetchAll();
                }}
                  className="bg-slate-900 text-white px-3 py-2 rounded-lg hover:bg-slate-700 transition-colors">
                  <Plus size={18} />
                </button>
              </div>
              <div className="space-y-1 max-h-56 overflow-y-auto">
                {(activeModal === "tech" ? technicians : statuses).map(item => (
                  <div key={item._id} className="flex justify-between items-center px-3 py-2 hover:bg-slate-50 rounded-lg group">
                    <span className="text-sm font-semibold text-slate-700">{item.name}</span>
                    <button onClick={async () => {
                      await api.delete(`${activeModal === "tech" ? "/technicians" : "/status"}/${item._id}`); fetchAll();
                    }}
                      className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ CHALLAN MODAL ══════════ */}
      {activeModal === "challan" && selectedService && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-center items-center z-[110] p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-7 border border-slate-100">
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-5 text-emerald-600">
              <ClipboardCheck size={32} />
            </div>
            <h2 className="text-xl font-black text-slate-900 text-center mb-1">Finalize Delivery</h2>
            <p className="text-slate-400 text-xs text-center mb-6">SRF: {selectedService.srfNumber}</p>
            <div className="space-y-1 mb-6">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Receiver Name</label>
              <input autoFocus value={receiverName} onChange={e => setReceiverName(e.target.value)}
                placeholder="Who received the motor?"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 transition-all"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setActiveModal(null); setReceiverName(""); }}
                className="flex-1 py-2.5 bg-slate-100 font-bold rounded-xl hover:bg-slate-200 transition-colors text-sm">
                Cancel
              </button>
              <button disabled={isSubmitting} onClick={async () => {
                setIsSubmitting(true);
                try {
                  await api.put(`/service/${selectedService._id}`, {
                    stage: "Completed",
                    deliveryChallan: { generated: true, receiverName, date: new Date() }
                  });
                  toast.success("Delivery finalized ✓");
                  setActiveModal(null); setReceiverName(""); fetchAll();
                } catch { toast.error("Failed"); }
                finally { setIsSubmitting(false); }
              }}
                className="flex-1 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Wait...</> : "✓ Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
