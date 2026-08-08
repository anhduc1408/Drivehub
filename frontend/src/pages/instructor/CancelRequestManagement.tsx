// d:\SE_GRA_ELE\drivehub\frontend\src\pages\instructor\CancelRequestManagement.tsx
// Thiết kế lại: filter theo trạng thái, xem chi tiết, không có stats dashboard
import { useState, useMemo } from "react";
import {
  Search,
  Clock,
  Calendar,
  CheckCircle,
  XCircle,
  ClipboardList,
  Filter,
  ChevronDown,
  ChevronUp,
  User,
  BookOpen,
  AlertCircle,
  Info,
} from "lucide-react";
import {
  useGetAllCancelRequests,
  useApproveCancelRequest,
  useRejectCancelRequest,
  useConfirm,
} from "@/hooks";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { RejectCancelModal } from "./components/RejectCancelModal";
import { CancelRequestResponse } from "@/types/cancelRequest";

// ─── Types ────────────────────────────────────────────────────────────────────

type StatusTab = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (d: string) => {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
};

const formatSlotTime = (slot: number): string => {
  const startHour = slot <= 5 ? 6 + slot : 7 + slot;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `Ca ${slot} · ${pad(startHour)}:00–${pad(startHour + 1)}:00`;
};

const STATUS_META: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  PENDING: {
    label: "Đang chờ",
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
  },
  APPROVED: {
    label: "Đã duyệt",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
  },
  REJECTED: {
    label: "Từ chối",
    bg: "bg-rose-50",
    text: "text-rose-700",
    dot: "bg-rose-500",
  },
};

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function DetailPanel({
  req,
  onClose,
}: {
  req: CancelRequestResponse;
  onClose: () => void;
}) {
  const meta = STATUS_META[req.status] ?? STATUS_META.PENDING;
  return (
    <div className="bg-surface rounded-2xl border border-surface-variant shadow-lg p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-bold text-on-surface text-base">
          Chi tiết đơn #{req.cancelRequestId}
        </h3>
        <button
          onClick={onClose}
          className="text-on-surface-variant hover:text-on-surface text-sm font-medium"
        >
          Đóng ✕
        </button>
      </div>

      {/* Status */}
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${meta.bg}`}
      >
        <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
        <span className={`text-xs font-bold ${meta.text}`}>{meta.label}</span>
      </div>

      {/* Learner */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-start gap-2">
          <User className="w-4 h-4 text-on-surface-variant mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs text-on-surface-variant font-medium">
              Học viên
            </p>
            <p className="font-bold text-on-surface">{req.learnerName}</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <BookOpen className="w-4 h-4 text-on-surface-variant mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs text-on-surface-variant font-medium">
              Khóa học
            </p>
            <p className="font-semibold text-on-surface">
              {req.courseName || "—"}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Calendar className="w-4 h-4 text-on-surface-variant mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs text-on-surface-variant font-medium">
              Ngày học
            </p>
            <p className="font-semibold text-on-surface">
              {formatDate(req.bookingDate)}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Clock className="w-4 h-4 text-on-surface-variant mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs text-on-surface-variant font-medium">
              Ca học
            </p>
            <p className="font-semibold text-on-surface">
              {formatSlotTime(req.timeSlot)}
            </p>
          </div>
        </div>
      </div>

      {/* Reason */}
      {req.reason && (
        <div className="p-3 bg-surface-container rounded-xl border border-surface-variant">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-on-surface-variant mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-on-surface-variant mb-0.5">
                Lý do xin hủy
              </p>
              <p className="text-sm text-on-surface">{req.reason}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Request Row ──────────────────────────────────────────────────────────────

interface RowProps {
  req: CancelRequestResponse;
  isExpanded: boolean;
  onToggle: () => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
}

function RequestRow({
  req,
  isExpanded,
  onToggle,
  onApprove,
  onReject,
}: RowProps) {
  const meta = STATUS_META[req.status] ?? STATUS_META.PENDING;
  const isPending = req.status === "PENDING";

  return (
    <div className="bg-surface rounded-xl border border-neutral-100 shadow-md overflow-hidden">
      {/* Main row */}
      <div
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-surface-container-lowest transition-colors"
        onClick={onToggle}
      >
        {/* Avatar */}
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/60 to-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
          {req.learnerName?.charAt(0)?.toUpperCase() || "U"}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-on-surface text-sm truncate">
            {req.learnerName}
          </p>
          <p className="text-xs text-on-surface-variant truncate">
            {req.courseName || "—"}
          </p>
        </div>

        {/* Date + slot */}
        <div className="hidden sm:flex flex-col items-end gap-0.5 text-xs text-on-surface-variant flex-shrink-0">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(req.bookingDate)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatSlotTime(req.timeSlot)}
          </span>
        </div>

        {/* Status badge */}
        <span
          className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${meta.bg} ${meta.text}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
          {meta.label}
        </span>

        {/* Expand icon */}
        <span className="text-on-surface-variant">
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </div>

      {/* Expandable detail */}
      {isExpanded && (
        <div className="border-t border-surface-variant px-4 pb-4 pt-3 space-y-3">
          {/* Full slot info on mobile */}
          <div className="sm:hidden flex flex-wrap gap-2 text-xs text-on-surface-variant">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(req.bookingDate)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatSlotTime(req.timeSlot)}
            </span>
            <span
              className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${meta.bg} ${meta.text}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          </div>

          {/* Reason */}
          {req.reason && (
            <div className="p-3 bg-surface-container-low rounded-xl border border-surface-variant text-sm">
              <span className="font-semibold text-on-surface">Lý do:</span>{" "}
              <span className="text-on-surface-variant">{req.reason}</span>
            </div>
          )}

          {/* Actions for PENDING only */}
          {isPending && (
            <div className="flex gap-2 pt-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onReject(req.cancelRequestId);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-rose-200 text-rose-600 rounded-xl text-sm font-semibold hover:bg-rose-50 transition-colors"
              >
                <XCircle className="w-4 h-4" /> Từ chối
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onApprove(req.cancelRequestId);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-md"
              >
                <CheckCircle className="w-4 h-4" /> Duyệt hủy
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CancelRequestManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<StatusTab>("PENDING");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(
    null,
  );

  const { data: allRes, isLoading } = useGetAllCancelRequests(0, 100);
  const { mutateAsync: approveRequest } = useApproveCancelRequest();
  const { confirmProps, confirm } = useConfirm();

  // ── Derived ─────────────────────────────────────────────────────────────────
  const allRequests = allRes?.result?.data || [];
  const pendingCount = allRequests.filter((r) => r.status === "PENDING").length;

  const filteredRequests = useMemo(() => {
    let list =
      activeTab === "ALL"
        ? allRequests
        : allRequests.filter((r) => r.status === activeTab);
    const term = searchTerm.toLowerCase().trim();
    if (term) {
      list = list.filter(
        (r) =>
          r.learnerName?.toLowerCase().includes(term) ||
          r.courseName?.toLowerCase().includes(term),
      );
    }
    return list;
  }, [allRequests, activeTab, searchTerm]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleApprove = (id: number) => {
    confirm({
      title: "Xác nhận duyệt hủy",
      message:
        "Chấp nhận yêu cầu hủy này? Quỹ giờ học viên sẽ được hoàn lại ngay.",
      confirmLabel: "Duyệt hủy",
      cancelLabel: "Hủy bỏ",
      variant: "warning",
      onConfirm: async () => {
        await approveRequest(id);
      },
    });
  };

  const handleRejectClick = (id: number) => {
    setSelectedRequestId(id);
    setRejectModalOpen(true);
  };

  const handleCloseRejectModal = () => {
    setRejectModalOpen(false);
    setSelectedRequestId(null);
  };

  const toggleExpand = (id: number) =>
    setExpandedId((prev) => (prev === id ? null : id));

  // ── Tabs ──────────────────────────────────────────────────────────────────────
  const tabs: { id: StatusTab; label: string; count?: number }[] = [
    {
      id: "PENDING",
      label: "Đang chờ",
      count: allRequests.filter((r) => r.status === "PENDING").length,
    },
    {
      id: "APPROVED",
      label: "Đã duyệt",
      count: allRequests.filter((r) => r.status === "APPROVED").length,
    },
    {
      id: "REJECTED",
      label: "Từ chối",
      count: allRequests.filter((r) => r.status === "REJECTED").length,
    },
    { id: "ALL", label: "Tất cả", count: allRequests.length },
  ];

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-28 space-y-6">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10">
          <ClipboardList className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight">
            Duyệt đơn xin hủy
          </h1>
          <p className="text-sm text-on-surface-variant">
            Quản lý toàn bộ yêu cầu hủy buổi học từ học viên
          </p>
        </div>
        {pendingCount > 0 && (
          <span className="ml-auto flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-amber-700 text-xs font-bold animate-pulse">
            <AlertCircle className="w-3.5 h-3.5" />
            {pendingCount} đơn cần xử lý
          </span>
        )}
      </header>

      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-neutral-100 shadow-md p-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm theo tên học viên hoặc khóa học..."
            className="w-full pl-10 pr-4 py-2.5 border border-surface-variant rounded-xl text-sm bg-surface-container-lowest placeholder-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setExpandedId(null);
            }}
          />
        </div>

        {/* Tab filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-on-surface-variant flex-shrink-0" />
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setExpandedId(null);
              }}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all ${
                activeTab === tab.id
                  ? "bg-primary text-white border-primary shadow-md"
                  : "bg-surface text-on-surface-variant border-surface-variant hover:border-primary/50 hover:text-primary"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    activeTab === tab.id
                      ? "bg-surface/20"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── List ─────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex justify-center py-24">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="text-center py-24 bg-surface rounded-2xl border border-dashed border-neutral-200">
          <CheckCircle className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
          <p className="font-semibold text-on-surface">
            {searchTerm ? "Không tìm thấy kết quả" : "Chưa có đơn nào"}
          </p>
          <p className="text-sm text-on-surface-variant mt-1">
            {searchTerm
              ? `Không có đơn nào khớp với "${searchTerm}"`
              : "Danh sách trống trong bộ lọc này."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req: CancelRequestResponse) => (
            <RequestRow
              key={req.cancelRequestId}
              req={req}
              isExpanded={expandedId === req.cancelRequestId}
              onToggle={() => toggleExpand(req.cancelRequestId)}
              onApprove={handleApprove}
              onReject={handleRejectClick}
            />
          ))}
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────────────────── */}
      <RejectCancelModal
        isOpen={rejectModalOpen}
        onClose={handleCloseRejectModal}
        cancelRequestId={selectedRequestId}
      />
      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
