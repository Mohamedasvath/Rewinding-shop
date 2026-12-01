import { useEffect, useState, useMemo, useCallback, memo } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Wrench, Search, Download, FileX, Printer, Calendar,
  FileDown, FileText, CheckCircle2, ClipboardCheck,
  ChevronDown, ChevronUp, MapPin, Phone, X, Filter,
  Tag, Layers, BadgeCheck, Lock, Eye, EyeOff, ShieldCheck,
  FolderDown, Database, CalendarRange, ArrowLeft,
} from "lucide-react";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/* ─── Financial year label helper ─── */
const getFinancialYear = (date) => {
  const d = new Date(date);
  if (isNaN(d)) return null;
  const y = d.getFullYear(), m = d.getMonth();
  return m >= 3 ? `${y}-${String(y + 1).slice(2)}` : `${y - 1}-${String(y).slice(2)}`;
};

/* ─── Stage color helper (matches AdminServices) ─── */
const stageColor = (stage) => {
  if (!stage) return { badge: "bg-slate-100 text-slate-500 border-slate-300" };
  const s = stage.toLowerCase();
  if (s === "completed" || s.includes("finish") || s.includes("deliver"))
    return { badge: "bg-emerald-100 text-emerald-800 border-emerald-300" };
  if (s.includes("pending") || s.includes("waiting"))
    return { badge: "bg-orange-100 text-orange-800 border-orange-300" };
  if (s.includes("repair") || s.includes("winding") || s.includes("work"))
    return { badge: "bg-blue-100 text-blue-800 border-blue-300" };
  if (s.includes("test") || s.includes("check") || s.includes("quality"))
    return { badge: "bg-purple-100 text-purple-800 border-purple-300" };
  if (s.includes("dispatch") || s.includes("ready"))
    return { badge: "bg-teal-100 text-teal-800 border-teal-300" };
  return { badge: "bg-amber-100 text-amber-800 border-amber-300" };
};

/* ─── Shared bordered TD (Excel style) ─── */
const Td = ({ children, className = "", center = false }) => (
  <td className={`border border-slate-200 px-2.5 py-2 text-xs align-top ${center ? "text-center" : ""} ${className}`}>
    {children}
  </td>
);

/* ─── Customer Table Row ─── */
const CustomerRow = memo(({ s, idx, isNew, onMarkSeen, onPrintPdf }) => {
  const md = s.motorDetails || {};
  const sc = stageColor(s.stage);
  return (
    <tr
      onClick={() => isNew && onMarkSeen(s._id)}
      className={`hover:brightness-95 transition-all ${isNew ? "cursor-pointer bg-yellow-50 ring-2 ring-inset ring-yellow-400" : (idx % 2 === 0 ? "bg-white" : "bg-slate-50/60")}`}
    >
      {/* # + NEW */}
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
        <div className="font-black text-blue-700 text-[12px] leading-tight mb-1.5">{s.srfNumber || "—"}</div>
        {s.trackingCode ? (
          <div
            className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-300 rounded-lg px-2 py-1.5 cursor-pointer hover:bg-emerald-100 transition-colors group"
            onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(s.trackingCode); toast.success("Tracking code copied!"); }}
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
          {s.updatedDate ? new Date(s.updatedDate).toLocaleDateString("en-IN") : s.createdAt ? new Date(s.createdAt).toLocaleDateString("en-IN") : "—"}
        </div>
        {md.gatePassDate && (
          <div className="text-[9px] text-slate-400 mt-0.5">GP: {new Date(md.gatePassDate).toLocaleDateString("en-IN")}</div>
        )}
      </Td>

      {/* Customer */}
      <Td className="w-[160px]">
        <div className="font-bold text-slate-800 text-[12px] leading-tight">{s.customerName || "—"}</div>
        {s.phone && <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1"><Phone size={9} /> {s.phone}</div>}
        {s.address && <div className="text-[10px] text-slate-400 mt-0.5 flex items-start gap-1 line-clamp-2"><MapPin size={9} className="shrink-0 mt-0.5" />{s.address}</div>}
      </Td>

      {/* Motor Details */}
      <Td className="w-[220px]">
        <div className="grid grid-cols-2 gap-x-2 gap-y-[3px] text-[10px]">
          {[
            ["Make", md.make], ["HP", md.hp],
            ["RPM", md.rpm], ["KW", md.kw],
            ["Volts", md.volts], ["Amps", md.amps],
            ["Phase", md.phase], ["Type", md.type],
            ["Ins", md.ins], ["Frame", md.frame],
            ["S/N", md.serialNumber], ["G.P.", md.gatePassNumber],
          ].map(([lbl, val]) => (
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
      <Td className="w-[110px]">
        {s.technician ? (
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center shrink-0">
              <span className="text-[9px] font-black text-indigo-700">{s.technician.charAt(0).toUpperCase()}</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-700 truncate">{s.technician}</span>
          </div>
        ) : (
          <span className="text-[9px] text-orange-500 font-bold bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded">⚠ Unassigned</span>
        )}
      </Td>

      {/* Status */}
      <Td className="w-[120px]">
        <span className={`text-[9px] font-black uppercase tracking-wide px-2 py-0.5 rounded border ${sc.badge}`}>
          {s.stage || "Pending"}
        </span>
        {s.deliveryChallan?.receiverName && (
          <div className="text-[9px] text-slate-400 mt-1 flex items-center gap-1">
            <CheckCircle2 size={9} className="text-emerald-500" />
            {s.deliveryChallan.receiverName}
          </div>
        )}
      </Td>

      {/* Actions */}
      <Td center className="w-[70px]">
        <button
          onClick={e => { e.stopPropagation(); onPrintPdf(s); }}
          className="w-full flex items-center justify-center gap-1 px-2 py-1.5 text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 transition-colors"
        >
          <FileDown size={10} /> PDF
        </button>
      </Td>
    </tr>
  );
});

/* ══════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════ */
export default function AllCustomers() {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedYear, setSelectedYear] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState("All");
  const [loading, setLoading] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedStage, setSelectedStage] = useState("All");
  const [selectedFY, setSelectedFY] = useState("All");
  const [openFilter, setOpenFilter] = useState(null);

  /* NEW-record highlighting — shared localStorage key with AdminServices */
  const [newIds, setNewIds] = useState(() => {
    try {
      const stored = localStorage.getItem("svc_newIds");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch { return new Set(); }
  });

  const markSeen = useCallback((id) => {
    setNewIds(prev => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      localStorage.setItem("svc_newIds", JSON.stringify([...next]));
      return next;
    });
  }, []);

  /* ─── Password Lock (verified via System Settings backend) ─── */
  const handleClose = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/admin/services");
  };
  const [isUnlocked, setIsUnlocked]         = useState(false);
  const [checkingLock, setCheckingLock]     = useState(true);
  const [lockConfigured, setLockConfigured] = useState(true);
  const [verifying, setVerifying]           = useState(false);
  const [passwordInput, setPasswordInput]   = useState("");
  const [passwordError, setPasswordError]   = useState("");
  const [showPassword, setShowPassword]     = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/settings/passwords/customerDirectory")
      .then(({ data }) => {
        if (!active) return;
        setLockConfigured(!!data?.configured);
        if (!data?.configured && data?.allowOpenWithoutPassword) {
          setIsUnlocked(true);
        }
      })
      .catch(() => {
        if (active) setLockConfigured(true);
      })
      .finally(() => {
        if (active) setCheckingLock(false);
      });
    return () => { active = false; };
  }, []);

  const handleUnlock = async () => {
    if (!passwordInput.trim() || verifying) return;
    setVerifying(true);
    setPasswordError("");
    try {
      const { data } = await api.post("/settings/passwords/verify", {
        section:  "customerDirectory",
        password: passwordInput,
      });
      if (data?.valid) {
        setIsUnlocked(true);
        setPasswordInput("");
      } else {
        setPasswordError("Incorrect passcode. Please try again.");
        setPasswordInput("");
      }
    } catch (err) {
      setPasswordError(err.response?.data?.message || "Incorrect passcode. Please try again.");
      setPasswordInput("");
    } finally {
      setVerifying(false);
    }
  };

  /* ─── Download Modal ─── */
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadFileName, setDownloadFileName]   = useState("");
  const [downloadType, setDownloadType]           = useState("overall"); // "overall" | "yearwise"
  const [downloadFY, setDownloadFY]               = useState("");

  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* ─── Fetch ─── */
  const fetchServices = useCallback(async () => {
    try {
      const { data } = await api.get("/service");
      setServices(data);
    } catch { toast.error("Failed to load customers"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  /* Poll for new records every 30s so NEW badges auto-appear cross-tab */
  useEffect(() => {
    const timer = setInterval(() => {
      const stored = localStorage.getItem("svc_newIds");
      if (stored) {
        const ids = new Set(JSON.parse(stored));
        setNewIds(prev => {
          // only update state if something changed
          const added = [...ids].filter(id => !prev.has(id));
          if (added.length === 0) return prev;
          added.forEach(() => toast.info("🆕 New service record added!", { autoClose: 3000 }));
          return ids;
        });
      }
    }, 5000); // check every 5s for cross-tab sync
    return () => clearInterval(timer);
  }, []);

  /* ─── Helpers ─── */
  const formatDateShort = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };
  const isCompleted = (status) => status?.toLowerCase().includes("complete");

  /* ─── Derived filter options ─── */
  const years = useMemo(() => {
    const unique = [...new Set(services.map(s => new Date(s.updatedDate || s.createdAt).getFullYear().toString()))];
    return unique.sort((a, b) => b - a);
  }, [services]);

  const financialYears = useMemo(() => {
    const fys = [...new Set(services.map(s => getFinancialYear(s.updatedDate || s.createdAt)).filter(Boolean))];
    return fys.sort((a, b) => b.localeCompare(a));
  }, [services]);

  const stageOptions = useMemo(() => {
    const vals = [...new Set(services.map(s => s.stage).filter(Boolean))];
    return vals.sort();
  }, [services]);

  const STATUS_GROUPS = [
    { label: "Completed", match: (st) => /complete|finish|deliver/i.test(st || ""), color: "emerald" },
    { label: "Pending", match: (st) => /pending/i.test(st || ""), color: "amber" },
    { label: "In Process", match: (st) => /process/i.test(st || ""), color: "blue" },
    { label: "Cancelled", match: (st) => /cancel|reject/i.test(st || ""), color: "red" },
  ];

  const clearAllFilters = () => {
    setSearch(""); setSelectedYear("All"); setSelectedStatus("All");
    setSelectedStage("All"); setSelectedFY("All"); setOpenFilter(null);
  };
  const hasActiveFilters = search || selectedYear !== "All" || selectedStatus !== "All" ||
    selectedStage !== "All" || selectedFY !== "All";

  /* ─── Filtered + sorted list ─── */
  const sortByDateDesc = (arr) => {
    const toMs = (s) => {
      const d = new Date(s.updatedDate || s.createdAt);
      return isNaN(d) ? 0 : d.getTime();
    };
    return [...arr].sort((a, b) => toMs(b) - toMs(a));
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const safe = (val) => (val != null ? val.toString().toLowerCase() : "");
    const result = services.filter((s) => {
      const date = new Date(s.updatedDate || s.createdAt);
      if (selectedYear !== "All" && date.getFullYear().toString() !== selectedYear) return false;
      if (selectedFY !== "All" && getFinancialYear(s.updatedDate || s.createdAt) !== selectedFY) return false;
      if (selectedStatus !== "All") {
        const group = STATUS_GROUPS.find(g => g.label === selectedStatus);
        if (group && !group.match(s.stage)) return false;
      }
      if (selectedStage !== "All" && (s.stage || "") !== selectedStage) return false;
      if (!term) return true;
      const md = s.motorDetails || {};
      return (
        safe(s.srfNumber).includes(term) || safe(s.trackingCode).includes(term) ||
        safe(s.customerName).includes(term) || safe(s.phone).includes(term) ||
        safe(s.address).includes(term) || safe(s.technician).includes(term) ||
        safe(s.stage).includes(term) || safe(s.natureOfComplaint).includes(term) ||
        safe(s.sparesReceived).includes(term) || safe(md.make).includes(term) ||
        safe(md.serialNumber).includes(term) || safe(md.gatePassNumber).includes(term)
      );
    });
    return sortByDateDesc(result);

    // NEW records float to top, then date order
    return result.sort((a, b) => {
      const aNew = newIds.has(a._id), bNew = newIds.has(b._id);
      if (aNew && !bNew) return -1;
      if (!aNew && bNew) return 1;
      const da = a.updatedDate ? new Date(a.updatedDate).getTime() : 0;
      const db = b.updatedDate ? new Date(b.updatedDate).getTime() : 0;
      return db - da;
    });
  }, [services, search, selectedYear, selectedFY, selectedStatus, selectedStage, newIds]);

  const completedServices = useMemo(() => services.filter(s => isCompleted(s.stage)), [services]);

  /* ─── Challan API ─── */
  const handleChallanAction = async (id, action = "view") => {
    const toastId = toast.loading("Preparing Challan...");
    try {
      const response = await api.get(`/service/challan/${id}`, { responseType: "blob" });
      const fileURL = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      if (action === "view") {
        window.open(fileURL, "_blank");
        toast.update(toastId, { render: "Challan opened", type: "success", isLoading: false, autoClose: 2000 });
      } else {
        const f = document.createElement("iframe");
        f.style.display = "none"; f.src = fileURL;
        document.body.appendChild(f);
        f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => { document.body.removeChild(f); URL.revokeObjectURL(fileURL); }, 1000); };
        toast.update(toastId, { render: "Sending to printer...", type: "success", isLoading: false, autoClose: 2000 });
      }
    } catch { toast.update(toastId, { render: "Could not retrieve Challan PDF", type: "error", isLoading: false, autoClose: 3000 }); }
  };

  /* ─── PDF utilities ─── */
  const addHeader = (doc, subTitle, isLandscape = false) => {
    const pw = isLandscape ? 297 : 210;
    doc.setFillColor(30, 41, 59); doc.rect(0, 0, pw, 38, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.setTextColor(255, 255, 255);
    doc.text("SENTHIL REWINDING WORKSHOP", pw / 2, 14, { align: "center" });
    doc.setFontSize(10); doc.setTextColor(148, 163, 184);
    doc.text(subTitle.toUpperCase(), pw / 2, 22, { align: "center" });
    doc.setDrawColor(59, 130, 246); doc.setLineWidth(1.2); doc.line(14, 38, pw - 14, 38);
  };

  const addFooter = (doc, isLandscape = false) => {
    const count = doc.internal.getNumberOfPages();
    const pw = isLandscape ? 297 : 210, ph = isLandscape ? 210 : 297;
    for (let i = 1; i <= count; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.5); doc.line(14, ph - 15, pw - 14, ph - 15);
      doc.setFontSize(8); doc.setTextColor(148, 163, 184);
      doc.text(`Generated: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}`, 14, ph - 9);
      doc.text(`Page ${i} of ${count}`, pw - 14, ph - 9, { align: "right" });
    }
  };

  const printIndividual = (s) => {
    const doc = new jsPDF("p", "mm", "a4");
    const md = s.motorDetails || {};
    addHeader(doc, "Service Request Detail", false);
    const section = (title, color, startY) => {
      doc.setFillColor(...color); doc.rect(14, startY, 182, 7, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(255, 255, 255);
      doc.text(title, 18, startY + 5); return startY + 7;
    };
    let y = 46;
    y = section("  CUSTOMER INFORMATION", [30, 41, 59], y);
    autoTable(doc, {
      startY: y, body: [
        ["SRF Number", s.srfNumber || "-", "Tracking Code", s.trackingCode || "-"],
        ["Customer Name", s.customerName || "-", "Phone", s.phone || "-"],
        ["Address", { content: s.address || "-", colSpan: 3 }],
        ["Date", formatDateShort(s.updatedDate || s.createdAt), "Status", (s.stage || "Pending").toUpperCase()],
      ], theme: "grid", styles: { fontSize: 9, cellPadding: 3.5, valign: "middle", lineColor: [226, 232, 240] },
      columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 38 }, 1: { cellWidth: 52 }, 2: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 38 }, 3: { cellWidth: 52 } },
      margin: { left: 14, right: 14 }
    });
    y = doc.lastAutoTable.finalY + 4;
    y = section("  MOTOR DETAILS", [37, 99, 235], y);
    autoTable(doc, {
      startY: y, body: [
        ["Make", md.make || "-", "HP", md.hp || "-"], ["RPM", md.rpm || "-", "KW", md.kw || "-"],
        ["Volts", md.volts || "-", "Amps", md.amps || "-"], ["Phase", md.phase || "-", "Type", md.type || "-"],
        ["Insulation", md.ins || "-", "Frame", md.frame || "-"],
        ["Serial Number", md.serialNumber || "-", "Gate Pass No.", md.gatePassNumber || "-"],
        ["Gate Pass Date", md.gatePassDate ? new Date(md.gatePassDate).toLocaleDateString("en-IN") : "-", "", ""],
      ], theme: "grid", styles: { fontSize: 9, cellPadding: 3.5, valign: "middle", lineColor: [226, 232, 240] },
      columnStyles: { 0: { fontStyle: "bold", fillColor: [239, 246, 255], cellWidth: 38 }, 1: { cellWidth: 52 }, 2: { fontStyle: "bold", fillColor: [239, 246, 255], cellWidth: 38 }, 3: { cellWidth: 52 } },
      margin: { left: 14, right: 14 }
    });
    y = doc.lastAutoTable.finalY + 4;
    y = section("  COMPLAINT & SPARES", [245, 158, 11], y);
    autoTable(doc, {
      startY: y, body: [
        ["Nature of Complaint", s.natureOfComplaint || "-"],
        ["Spares Received", s.sparesReceived || "-"],
        ["Assigned Technician", s.technician || "Unassigned"],
      ], theme: "grid", styles: { fontSize: 9, cellPadding: 3.5, valign: "middle", lineColor: [226, 232, 240] },
      columnStyles: { 0: { fontStyle: "bold", fillColor: [255, 251, 235], cellWidth: 55 }, 1: { cellWidth: "auto" } },
      margin: { left: 14, right: 14 }
    });
    y = doc.lastAutoTable.finalY + 4;
    if (isCompleted(s.stage) && s.deliveryChallan) {
      y = section("  DELIVERY CHALLAN", [5, 150, 105], y);
      autoTable(doc, {
        startY: y, body: [
          ["Receiver Name", s.deliveryChallan?.receiverName || "-", "Delivered At",
            s.deliveryChallan?.deliveredAt ? formatDateShort(s.deliveryChallan.deliveredAt) : "-"],
        ], theme: "grid", styles: { fontSize: 9, cellPadding: 3.5, valign: "middle", lineColor: [226, 232, 240] },
        columnStyles: { 0: { fontStyle: "bold", fillColor: [236, 253, 245], cellWidth: 38 }, 1: { cellWidth: 52 }, 2: { fontStyle: "bold", fillColor: [236, 253, 245], cellWidth: 38 }, 3: { cellWidth: 52 } },
        margin: { left: 14, right: 14 }
      });
    }
    const sigY = Math.max(doc.lastAutoTable.finalY + 24, 250);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(100, 116, 139);
    doc.text("Customer Signature", 14, sigY + 6); doc.setDrawColor(200); doc.line(14, sigY, 70, sigY);
    doc.text("Authorized Signature", 148, sigY + 6); doc.line(140, sigY, 196, sigY);
    addFooter(doc, false);
    doc.save(`SRF_${s.srfNumber || "Record"}_Service_Report.pdf`);
    toast.success(`PDF saved for SRF #${s.srfNumber}`);
  };

  const generateReportPDF = (data, title, fileName) => {
    if (!data.length) return toast.error("No records to export");
    const doc = new jsPDF("l", "mm", "a4");
    addHeader(doc, title, true);
    const head = [["SRF", "Tracking", "Date", "Customer", "Phone", "Make", "HP", "RPM", "KW", "Volts", "Amps", "Phase", "Type", "S/N", "GP Info", "Complaint", "Spares", "Technician", "Status", "Receiver", "Delivered"]];
    const body = data.map(s => {
      const md = s.motorDetails || {};
      return [s.srfNumber || "-", s.trackingCode || "-", formatDateShort(s.updatedDate || s.createdAt), s.customerName || "-", s.phone || "-", md.make || "-", md.hp || "-", md.rpm || "-", md.kw || "-", md.volts || "-", md.amps || "-", md.phase || "-", md.type || "-", md.serialNumber || "-", (md.gatePassNumber || "-") + (md.gatePassDate ? `\n${new Date(md.gatePassDate).toLocaleDateString("en-IN")}` : ""), s.natureOfComplaint || "-", s.sparesReceived || "-", s.technician || "-", (s.stage || "Pending").toUpperCase(), s.deliveryChallan?.receiverName || "-", s.deliveryChallan?.deliveredAt ? formatDateShort(s.deliveryChallan.deliveredAt) : "-"];
    });
    autoTable(doc, {
      startY: 44, head, body, theme: "grid",
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: "bold", halign: "center", fontSize: 6, valign: "middle", cellPadding: 2 },
      styles: { fontSize: 6, cellPadding: 1.8, valign: "middle", overflow: "linebreak" },
      columnStyles: { 0: { halign: "center", cellWidth: 13 }, 1: { cellWidth: 14 }, 2: { halign: "center", cellWidth: 16 }, 3: { cellWidth: 22 }, 4: { cellWidth: 16 }, 5: { cellWidth: 14 }, 6: { halign: "center", cellWidth: 9 }, 7: { halign: "center", cellWidth: 10 }, 8: { halign: "center", cellWidth: 9 }, 9: { halign: "center", cellWidth: 10 }, 10: { halign: "center", cellWidth: 10 }, 11: { halign: "center", cellWidth: 10 }, 12: { cellWidth: 12 }, 13: { cellWidth: 18 }, 14: { cellWidth: 13 }, 15: { cellWidth: 22 }, 16: { cellWidth: 18 }, 17: { cellWidth: 16 }, 18: { halign: "center", cellWidth: 18 }, 19: { cellWidth: 18 }, 20: { halign: "center", cellWidth: 16 } },
      alternateRowStyles: { fillColor: [248, 250, 252] }, margin: { top: 44, left: 4, right: 4 }
    });
    addFooter(doc, true);
    doc.save(fileName);
    toast.success("Report exported successfully");
  };

  const downloadMonthlyChallans = () => {
    if (selectedMonth === "All") return toast.info("Please select a month first");
    const monthIdx = months.indexOf(selectedMonth);
    const mData = completedServices.filter(s => {
      const d = new Date(s.deliveryChallan?.deliveredAt || s.updatedDate || s.createdAt);
      return d.getMonth() === monthIdx && (selectedYear === "All" || d.getFullYear().toString() === selectedYear);
    });
    if (!mData.length) return toast.error("No records found for selection");
    generateReportPDF(mData, `Monthly Delivery Report — ${selectedMonth}${selectedYear !== "All" ? " " + selectedYear : ""}`, `Monthly_Challan_${selectedMonth}_Report.pdf`);
  };

  /* ─── Bulk Download Handler ─── */
  const handleBulkDownload = () => {
    const name = downloadFileName.trim() || `Service_Report_${new Date().toLocaleDateString("en-IN").replace(/\//g, "-")}`;
    const fileName = `${name}.pdf`;

    if (downloadType === "overall") {
      generateReportPDF(services, "All Service Records — Overall Report", fileName);
    } else {
      if (!downloadFY) return toast.error("Please select a financial year");
      const fyData = services.filter(s => getFinancialYear(s.updatedDate || s.createdAt) === downloadFY);
      if (!fyData.length) return toast.error(`No records found for FY ${downloadFY}`);
      generateReportPDF(fyData, `Service Records — Financial Year ${downloadFY}`, fileName);
    }
    setShowDownloadModal(false);
    setDownloadFileName("");
    setDownloadType("overall");
    setDownloadFY("");
  };

  /* ─── Password screen ─── */
  if (checkingLock) return (
    <div className="min-h-screen bg-slate-100/80 flex items-center justify-center p-4">
      <Wrench className="animate-spin text-blue-600" size={32} />
    </div>
  );

  if (!isUnlocked) return (
    <div className="min-h-screen bg-slate-100/80 flex items-center justify-center p-4 selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-md relative">

        {/* Ambient background glow behind card */}
        <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 rounded-[2.5rem] blur-xl opacity-75 pointer-events-none" />

        {/* Card */}
        <div className="relative bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          
          {/* Top-Right Close Button */}
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-all flex items-center justify-center border border-slate-200/60 shadow-sm hover:scale-105 active:scale-95 cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          {/* Top header section */}
          <div className="pt-8 pb-5 px-6 sm:px-8 text-center flex flex-col items-center bg-gradient-to-b from-slate-50 to-white border-b border-slate-100">
            {/* Security icon badge with pulse ring */}
            <div className="relative mb-3.5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30 ring-4 ring-blue-50">
                <Lock size={28} className="text-white" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-sm">
                <ShieldCheck size={13} className="text-white" />
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 text-[11px] font-bold tracking-wider uppercase mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
              Admin Security Gate
            </div>

            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Customer Directory
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-[300px] leading-relaxed">
              Enter your administrator passcode to access protected customer records and service archives.
            </p>
          </div>

          {/* Form section */}
          <div className="p-6 sm:p-8 space-y-5">
            {!lockConfigured ? (
              <div className="space-y-4">
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-4 py-3 rounded-xl font-semibold leading-relaxed text-center">
                  No password has been set for Customer Directory yet. Please configure a password in System Settings first.
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/admin/settings")}
                  className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-xl transition-all shadow-md shadow-blue-500/25 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck size={17} /> Go to System Settings
                </button>
              </div>
            ) : (
              <>
                {/* Password input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest">
                      PassWord
                    </label>
                    <span className="text-[10px] font-bold text-slate-400"></span>
                  </div>

                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder=" passcode"
                      value={passwordInput}
                      autoFocus
                      onChange={e => { setPasswordInput(e.target.value); setPasswordError(""); }}
                      onKeyDown={e => {
                        if (e.key === "Enter") handleUnlock();
                      }}
                      className={`w-full pl-10 pr-11 py-3.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                        passwordError
                          ? "border-red-300 bg-red-50 text-red-800 focus:ring-2 focus:ring-red-200"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 focus:ring-2 focus:ring-blue-200 focus:border-blue-500 focus:bg-white"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors p-1 cursor-pointer"
                      tabIndex={-1}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {passwordError && (
                    <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg font-semibold">
                      <X size={13} className="shrink-0" />
                      <span>{passwordError}</span>
                    </div>
                  )}
                </div>

                {/* Unlock Button */}
                <button
                  type="button"
                  disabled={verifying || !passwordInput.trim()}
                  onClick={handleUnlock}
                  className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 active:scale-[0.99] text-white font-black rounded-xl transition-all shadow-md shadow-blue-500/25 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck size={17} /> {verifying ? "Verifying..." : "Unlock"}
                </button>
              </>
            )}

            {/* Cancel Button */}
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 font-bold rounded-xl transition-all border border-slate-200 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />Back
            </button>
          </div>
        </div>

        <p className="text-center text-slate-400 text-[11px] mt-4 font-medium">
          🔒 Senthil Rewinding Works · Secure Admin Access
        </p>
      </div>
    </div>
  );

  if (loading) return (
    <div className="fixed inset-0 bg-slate-50 flex flex-col items-center justify-center gap-4">
      <Wrench className="animate-spin text-blue-600" size={48} />
      <p className="text-slate-500 font-medium tracking-wide">Loading workshop data…</p>
    </div>
  );

  /* ─── Filter dropdown component ─── */
  const FilterDropdown = ({ id, label, icon: Icon, value, options, onChange }) => {
    const isOpen = openFilter === id, isActive = value !== "All";
    return (
      <div className="relative">
        <button onClick={() => setOpenFilter(isOpen ? null : id)}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold border transition-all ${isActive ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-200" : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-blue-600"}`}>
          <Icon size={15} />
          <span className="hidden sm:inline">{label}</span>
          {isActive && <span className="bg-white/30 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full max-w-[80px] truncate">{value}</span>}
          {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpenFilter(null)} />
            <div className="absolute top-full left-0 mt-1.5 z-20 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden min-w-[170px]">
              <div className="px-3 py-2 border-b border-slate-100"><p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{label}</p></div>
              <div className="max-h-52 overflow-y-auto">
                <button onClick={() => { onChange("All"); setOpenFilter(null); }}
                  className={`w-full text-left px-3 py-2 text-sm font-semibold transition-colors hover:bg-slate-50 ${value === "All" ? "text-blue-600 bg-blue-50" : "text-slate-600"}`}>
                  All {label}s
                </button>
                {options.map(opt => (
                  <button key={opt.value ?? opt} onClick={() => { onChange(opt.value ?? opt); setOpenFilter(null); }}
                    className={`w-full text-left px-3 py-2 text-sm font-semibold transition-colors hover:bg-slate-50 flex items-center justify-between ${value === (opt.value ?? opt) ? "text-blue-600 bg-blue-50" : "text-slate-700"}`}>
                    <span>{opt.label ?? opt}</span>
                    {opt.color && <span className={`w-2 h-2 rounded-full bg-${opt.color}-500`} />}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  /* ══════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <div className="p-4 md:p-6">

        {/* ── HEADER ── */}
        <div className="max-w-[1400px] mx-auto mb-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 px-4 sm:px-6 py-4 space-y-3">
            {/* Row 1: Title + stats + Export */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2">
                  <div className="p-2 bg-blue-600 rounded-xl shadow-md shadow-blue-200"><Wrench size={20} className="text-white" /></div>
                  ALL CUSTOMERS
                </h1>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mt-0.5">
                  {filtered.length} of {services.length} records
                  {selectedYear !== "All" && ` · ${selectedYear}`}
                  {selectedFY !== "All" && ` · FY ${selectedFY}`}
                  {selectedStatus !== "All" && ` · ${selectedStatus}`}
                  {newIds.size > 0 && <span className="text-yellow-600 font-black ml-2">· {newIds.size} NEW</span>}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {/* quick stats */}
                <div className="hidden md:flex items-center gap-2">
                  <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-center shadow-sm">
                    <p className="text-lg font-black text-slate-800">{services.length}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Total</p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-center shadow-sm">
                    <p className="text-lg font-black text-emerald-700">{completedServices.length}</p>
                    <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest">Done</p>
                  </div>
                  {newIds.size > 0 && (
                    <div className="bg-yellow-50 border-2 border-yellow-400 rounded-xl px-3 py-2 text-center shadow-sm animate-pulse">
                      <p className="text-lg font-black text-yellow-700">{newIds.size}</p>
                      <p className="text-[9px] font-bold text-yellow-600 uppercase tracking-widest">New</p>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setShowDownloadModal(true)}
                  className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-slate-200 transition-all"
                >
                  <Download size={16} /> Export Data
                </button>
              </div>
            </div>

            {/* Row 2: Search + Filter Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input type="text" placeholder="Search name, SRF, phone, make…" value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl w-full text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                />
                {search && <button onClick={() => setSearch("")} className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X size={14} /></button>}
              </div>
              <FilterDropdown id="status" label="Status" icon={BadgeCheck} value={selectedStatus} onChange={setSelectedStatus}
                options={STATUS_GROUPS.map(g => ({ value: g.label, label: g.label, color: g.color }))} />
              <FilterDropdown id="stage" label="Stage" icon={Layers} value={selectedStage} onChange={setSelectedStage} options={stageOptions} />
              <FilterDropdown id="fy" label="Fin. Year" icon={Tag} value={selectedFY} onChange={setSelectedFY} options={financialYears} />
              <FilterDropdown id="year" label="Year" icon={Calendar} value={selectedYear} onChange={setSelectedYear} options={years} />
              {hasActiveFilters && (
                <button onClick={clearAllFilters}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-bold text-red-500 border border-red-200 bg-red-50 hover:bg-red-100 transition-all">
                  <X size={14} /> Clear All
                </button>
              )}
            </div>

            {/* Filter pills */}
            {hasActiveFilters && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {search && <span className="flex items-center gap-1.5 text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full border border-slate-200"><Search size={10} /> "{search}" <button onClick={() => setSearch("")} className="text-slate-400 hover:text-slate-700"><X size={10} /></button></span>}
                {selectedStatus !== "All" && <span className="flex items-center gap-1.5 text-[11px] font-bold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-200"><BadgeCheck size={10} /> Status: {selectedStatus} <button onClick={() => setSelectedStatus("All")} className="text-blue-400 hover:text-blue-700"><X size={10} /></button></span>}
                {selectedStage !== "All" && <span className="flex items-center gap-1.5 text-[11px] font-bold bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full border border-purple-200"><Layers size={10} /> Stage: {selectedStage} <button onClick={() => setSelectedStage("All")} className="text-purple-400 hover:text-purple-700"><X size={10} /></button></span>}
                {selectedFY !== "All" && <span className="flex items-center gap-1.5 text-[11px] font-bold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full border border-amber-200"><Tag size={10} /> FY: {selectedFY} <button onClick={() => setSelectedFY("All")} className="text-amber-400 hover:text-amber-700"><X size={10} /></button></span>}
                {selectedYear !== "All" && <span className="flex items-center gap-1.5 text-[11px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200"><Calendar size={10} /> Year: {selectedYear} <button onClick={() => setSelectedYear("All")} className="text-emerald-400 hover:text-emerald-700"><X size={10} /></button></span>}
              </div>
            )}
          </div>
        </div>

        {/* ── MAIN TABLE ── */}
        <div className="max-w-[1400px] mx-auto bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden mb-8">
          {/* toolbar */}
          <div className="px-4 py-2.5 bg-slate-700 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-200">
              {filtered.length} record{filtered.length !== 1 ? "s" : ""}{search ? " found" : " total"} · Sorted newest first
            </span>
            <span className="text-[10px] text-slate-400">Customer Register</span>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 gap-3">
              <FileX size={48} className="text-slate-200" />
              <p className="font-semibold text-sm">No records found</p>
              {search && <p className="text-xs">Try clearing your search or filters</p>}
            </div>
          ) : (
            /* ── Unified swipeable table — same layout on all screen sizes ── */
            <div className="overflow-x-auto">
              {/* Mobile swipe hint */}
              <div className="md:hidden flex items-center justify-center gap-2 py-2 bg-blue-50 border-b border-blue-100">
                <span className="text-blue-500 text-[11px] font-bold tracking-wide">← Swipe left / right to view all columns →</span>
              </div>
              <table className="w-full min-w-[1100px] border-collapse text-xs">
                <colgroup>
                  <col style={{ width: "36px" }} />
                  <col style={{ width: "140px" }} />
                  <col style={{ width: "95px" }} />
                  <col style={{ width: "160px" }} />
                  <col style={{ width: "220px" }} />
                  <col style={{ width: "170px" }} />
                  <col style={{ width: "110px" }} />
                  <col style={{ width: "120px" }} />
                  <col style={{ width: "70px" }} />
                </colgroup>
                <thead>
                  <tr className="bg-slate-700 text-white">
                    {[
                      { label: "#", sub: "" },
                      { label: "SRF No.", sub: "ID / Tracking" },
                      { label: "Date", sub: "Received / GP" },
                      { label: "Customer", sub: "Name · Phone · Area" },
                      { label: "Motor Details", sub: "Technical specs" },
                      { label: "Complaint / Spares", sub: "Issue & parts" },
                      { label: "Technician", sub: "Assigned worker" },
                      { label: "Status", sub: "Current stage" },
                      { label: "Actions", sub: "" },
                    ].map((h, i) => (
                      <th key={i} className="border border-slate-600 px-2.5 py-2.5 text-left font-black uppercase tracking-wider whitespace-nowrap">
                        <div className="text-[10px] text-white">{h.label}</div>
                        {h.sub && <div className="text-[8px] font-normal text-slate-400 mt-0.5 normal-case tracking-normal">{h.sub}</div>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, idx) => (
                    <CustomerRow
                      key={s._id}
                      s={s}
                      idx={idx}
                      isNew={newIds.has(s._id)}
                      onMarkSeen={markSeen}
                      onPrintPdf={printIndividual}
                    />
                  ))}
                </tbody>
                {filtered.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-slate-300">
                      <td colSpan={9} className="border border-slate-200 px-3 py-2 text-[10px] text-slate-500 font-semibold">
                        Total: {filtered.length} · Completed: {filtered.filter(s => isCompleted(s.stage)).length} · Active: {filtered.filter(s => !isCompleted(s.stage)).length}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </div>

        {/* ── COMPLETED / CHALLAN TOGGLE ── */}
        {completedServices.length > 0 && (
          <div className="max-w-[1400px] mx-auto flex justify-center pb-4">
            <button onClick={() => setShowCompleted(!showCompleted)}
              className="flex items-center gap-2 px-8 py-3 bg-white border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:border-blue-500 hover:text-blue-600 transition-all shadow-sm text-sm">
              {showCompleted ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              {showCompleted ? "Hide Delivery Challans" : `View Delivery Challans (${completedServices.length})`}
            </button>
          </div>
        )}

        {/* ── COMPLETED CHALLANS SECTION ── */}
        {showCompleted && completedServices.length > 0 && (
          <div className="max-w-[1400px] mx-auto space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-4 flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600"><ClipboardCheck size={20} /></div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">Delivery Challans Summary</h2>
                  <p className="text-slate-400 text-xs font-semibold">{completedServices.length} completed service records</p>
                </div>
                <span className="bg-emerald-100 text-emerald-700 text-xs font-black px-3 py-1 rounded-full border border-emerald-200">{completedServices.length} Total</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => generateReportPDF(completedServices, "All Completed Delivery Challans Summary", "Completed_Challans_Full_Report.pdf")}
                  className="bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black transition-all flex items-center gap-2">
                  <Download size={13} /> Download All
                </button>
                <div className="flex items-center gap-1 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                  <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}
                    className="bg-transparent border-none text-xs py-1 px-2 outline-none font-bold text-slate-600 cursor-pointer">
                    <option value="All">Select Month</option>
                    {months.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <button onClick={downloadMonthlyChallans}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1">
                    <Printer size={12} /> Print Monthly
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-700">
                      {["SRF / Tracking", "Customer", "Motor", "Receiver", "Delivered", "Challan"].map(h => (
                        <th key={h} className="border border-slate-600 px-4 py-3 font-black text-white uppercase tracking-widest text-[10px]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {completedServices.map((s, idx) => {
                      const md = s.motorDetails || {};
                      return (
                        <tr key={s._id} className={`hover:brightness-95 transition-all ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"}`}>
                          <td className="border border-slate-200 px-4 py-3">
                            <p className="font-black text-blue-700 text-sm">#{s.srfNumber}</p>
                            {s.trackingCode && (
                              <div className="flex items-center gap-1.5 mt-1 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-1 cursor-pointer hover:bg-emerald-100"
                                onClick={() => { navigator.clipboard.writeText(s.trackingCode); toast.success("Copied!"); }}>
                                <span className="text-[9px]">📦</span>
                                <span className="text-[10px] font-black text-emerald-800">{s.trackingCode}</span>
                              </div>
                            )}
                          </td>
                          <td className="border border-slate-200 px-4 py-3">
                            <p className="font-bold text-slate-800 text-sm">{s.customerName}</p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5"><Phone size={9} /> {s.phone || "—"}</p>
                          </td>
                          <td className="border border-slate-200 px-4 py-3">
                            <p className="text-xs font-semibold text-slate-700">{md.make || "—"}</p>
                            <p className="text-[10px] text-slate-400">{[md.hp && `${md.hp}HP`, md.rpm && `${md.rpm}RPM`].filter(Boolean).join(" / ") || "—"}</p>
                          </td>
                          <td className="border border-slate-200 px-4 py-3 font-semibold text-slate-700 text-sm">{s.deliveryChallan?.receiverName || "N/A"}</td>
                          <td className="border border-slate-200 px-4 py-3 text-slate-500 text-sm">{s.deliveryChallan?.deliveredAt ? new Date(s.deliveryChallan.deliveredAt).toLocaleDateString("en-IN") : "—"}</td>
                          <td className="border border-slate-200 px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button onClick={() => handleChallanAction(s._id, "view")}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-all font-bold text-[10px] uppercase border border-blue-200">
                                <FileText size={13} /> View
                              </button>
                              <button onClick={() => handleChallanAction(s._id, "print")}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-all font-bold text-[10px] uppercase border border-amber-200">
                                <Printer size={13} /> Print
                              </button>
                              <button onClick={() => printIndividual(s)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 transition-all font-bold text-[10px] uppercase border border-slate-200">
                                <FileDown size={13} /> PDF
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </div>
      {/* ══════════ DOWNLOAD MODAL ══════════ */}
      {showDownloadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-xl">
                  <FolderDown size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-white font-black text-base tracking-tight">Export Records</h3>
                  <p className="text-slate-400 text-[11px] font-semibold mt-0.5">Download as PDF</p>
                </div>
              </div>
              <button
                onClick={() => { setShowDownloadModal(false); setDownloadFileName(""); setDownloadType("overall"); setDownloadFY(""); }}
                className="p-2 hover:bg-white/10 rounded-xl transition-colors text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* File Name */}
              <div>
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2 block">
                  File Name <span className="font-normal text-slate-400 normal-case tracking-normal">(optional)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder={`Service_Report_${new Date().toLocaleDateString("en-IN").replace(/\//g, "-")}`}
                    value={downloadFileName}
                    onChange={e => setDownloadFileName(e.target.value)}
                    className="w-full px-4 py-3 pr-14 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all font-medium"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded">.pdf</span>
                </div>
              </div>

              {/* Download Type */}
              <div>
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-3 block">
                  Download Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {/* Overall */}
                  <button
                    onClick={() => setDownloadType("overall")}
                    className={`flex flex-col items-center gap-2.5 p-4 rounded-2xl border-2 transition-all text-left ${
                      downloadType === "overall"
                        ? "border-blue-500 bg-blue-50 shadow-md shadow-blue-100"
                        : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${downloadType === "overall" ? "bg-blue-100" : "bg-slate-100"}`}>
                      <Database size={20} className={downloadType === "overall" ? "text-blue-600" : "text-slate-500"} />
                    </div>
                    <div>
                      <p className={`text-sm font-black ${downloadType === "overall" ? "text-blue-700" : "text-slate-700"}`}>
                        Overall Data
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">{services.length} records</p>
                    </div>
                    {downloadType === "overall" && (
                      <div className="absolute top-2 right-2">
                        <CheckCircle2 size={16} className="text-blue-500" />
                      </div>
                    )}
                  </button>

                  {/* Year-wise */}
                  <button
                    onClick={() => setDownloadType("yearwise")}
                    className={`relative flex flex-col items-center gap-2.5 p-4 rounded-2xl border-2 transition-all text-left ${
                      downloadType === "yearwise"
                        ? "border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-100"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${downloadType === "yearwise" ? "bg-indigo-100" : "bg-slate-100"}`}>
                      <CalendarRange size={20} className={downloadType === "yearwise" ? "text-indigo-600" : "text-slate-500"} />
                    </div>
                    <div>
                      <p className={`text-sm font-black ${downloadType === "yearwise" ? "text-indigo-700" : "text-slate-700"}`}>
                        Year-wise
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">By financial year</p>
                    </div>
                    {downloadType === "yearwise" && (
                      <div className="absolute top-2 right-2">
                        <CheckCircle2 size={16} className="text-indigo-500" />
                      </div>
                    )}
                  </button>
                </div>
              </div>

              {/* Financial Year Selector (only when yearwise) */}
              {downloadType === "yearwise" && (
                <div>
                  <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2 block">
                    Financial Year <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <CalendarRange size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <select
                      value={downloadFY}
                      onChange={e => setDownloadFY(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm outline-none font-semibold appearance-none cursor-pointer transition-all ${
                        !downloadFY
                          ? "border-orange-200 bg-orange-50 text-slate-500 focus:ring-2 focus:ring-orange-200"
                          : "border-indigo-200 bg-indigo-50 text-indigo-800 focus:ring-2 focus:ring-indigo-200"
                      }`}
                    >
                      <option value="">— Select financial year —</option>
                      {financialYears.map(fy => {
                        const count = services.filter(s => getFinancialYear(s.updatedDate || s.createdAt) === fy).length;
                        return (
                          <option key={fy} value={fy}>FY {fy}  ({count} records)</option>
                        );
                      })}
                    </select>
                    <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                  {downloadFY && (
                    <p className="text-[11px] text-indigo-600 font-semibold mt-1.5 flex items-center gap-1">
                      <CheckCircle2 size={11} />
                      {services.filter(s => getFinancialYear(s.updatedDate || s.createdAt) === downloadFY).length} records will be exported
                    </p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => { setShowDownloadModal(false); setDownloadFileName(""); setDownloadType("overall"); setDownloadFY(""); }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 font-bold rounded-xl transition-colors text-sm text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkDownload}
                  disabled={downloadType === "yearwise" && !downloadFY}
                  className="flex-1 py-3 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black rounded-xl transition-all shadow-lg text-sm flex items-center justify-center gap-2"
                >
                  <Download size={15} /> Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}