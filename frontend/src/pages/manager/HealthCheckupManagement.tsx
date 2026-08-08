// d:\SE_GRA_ELE\drivehub\frontend\src\pages\manager\HealthCheckupManagement.tsx
import React, { useState, useCallback, useMemo, useRef } from "react";
// remove uuid import
import {
  useSearchByDateRange,
  useSearchByKeyword,
  useBulkUpdateStatus,
} from "@/hooks/useHealthCheckup";
import {
  HealthCheckupLearnerResponse,
  StatusUpdateItem,
  MEDICAL_STATUS_LABELS,
} from "@/types/healthCheckup";
import { useToastStore } from "@/store";

// ─── Validation helpers ──────────────────────────────────────────────────────
const EMAIL_RE = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
/**
 * UC-60 BR-05: exactly 10 digits, starts with '0'
 * Valid: 0901234567 | Invalid: +84901234567, 012345678, 09012345678
 */
const PHONE_RE = /^0\d{9}$/;
const ALL_DIGITS_RE = /^\d+$/;

/** UC-60 shared error message — mirrors backend ErrorCode.MEDICAL_SEARCH_KEYWORD_INVALID */
const KEYWORD_ERROR_MSG = "Định dạng Email hoặc Số điện thoại không hợp lệ";

function validateKeyword(kw: string): string | null {
  const t = kw.trim();
  if (!t) return "Vui lòng nhập từ khóa";
  if (t.includes("@")) {
    // Email branch: must pass email regex
    if (!EMAIL_RE.test(t)) return KEYWORD_ERROR_MSG;
  } else if (ALL_DIGITS_RE.test(t)) {
    // All-digits branch: must be exactly 10 digits starting with '0'
    if (!PHONE_RE.test(t)) return KEYWORD_ERROR_MSG;
  } else {
    // Neither email nor phone format
    return KEYWORD_ERROR_MSG;
  }
  return null;
}

function daysBetween(a: string, b: string) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
}

// Today in yyyy-MM-dd format (local timezone) — used as max for date pickers
const TODAY = new Date().toLocaleDateString("en-CA"); // 'en-CA' gives yyyy-MM-dd

// ─── Sub-components ──────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 8 }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          {i === 1 ? (
            <div className="w-9 h-9 rounded-full bg-gray-200 animate-pulse mx-auto" />
          ) : (
            <div className="h-4 bg-gray-200 rounded animate-pulse" />
          )}
        </td>
      ))}
    </tr>
  );
}

function StatusBadge({ status }: { status: string | null }) {
  const info = MEDICAL_STATUS_LABELS[status ?? ""] ?? {
    label: status ?? "-",
    color: "gray",
  };
  const colorMap: Record<string, string> = {
    green: "bg-green-100 text-green-700",
    yellow: "bg-yellow-100 text-yellow-800",
    blue: "bg-blue-100 text-blue-700",
    red: "bg-red-100 text-red-700",
    gray: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorMap[info.color]}`}
    >
      {info.label}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function HealthCheckupManagement() {
  const toast = useToastStore();
  const uuidv4 = () => crypto.randomUUID();

  // Search mode: 'date' | 'keyword'
  const [mode, setMode] = useState<"date" | "keyword">("date");

  // UC-59 state
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dateError, setDateError] = useState("");
  const [activeDateParams, setActiveDateParams] = useState<{
    fromDate: string;
    toDate: string;
    page: number;
  } | null>(null);

  // UC-60 state
  const [keyword, setKeyword] = useState("");
  const [keywordError, setKeywordError] = useState("");
  const [activeKeyword, setActiveKeyword] = useState("");

  // Pagination
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;

  // Dirty records (UC-61)
  const [dirtyRecords, setDirtyRecords] = useState<
    Map<number, StatusUpdateItem>
  >(new Map());

  // Confirm modal
  const [showConfirm, setShowConfirm] = useState(false);

  // Pagination navigation guard
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const [showPageGuard, setShowPageGuard] = useState(false);

  // In-grid filters (debounced)
  const [gridClass, setGridClass] = useState("");
  const [gridName, setGridName] = useState("");
  const [gridPhone, setGridPhone] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedFilters, setDebouncedFilters] = useState({
    gridClass: "",
    gridName: "",
    gridPhone: "",
  });

  const handleGridFilter = (field: string, value: string) => {
    if (field === "class") setGridClass(value);
    if (field === "name") setGridName(value);
    if (field === "phone") setGridPhone(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedFilters((prev) => ({
        ...prev,
        [field === "class"
          ? "gridClass"
          : field === "name"
            ? "gridName"
            : "gridPhone"]: value,
      }));
    }, 500);
  };

  // ── Queries ──────────────────────────────────────────────────────────────
  const dateEnabled = !!activeDateParams;
  const { data: datePage, isFetching: dateFetching } = useSearchByDateRange(
    {
      fromDate: activeDateParams?.fromDate ?? "",
      toDate: activeDateParams?.toDate ?? "",
      page,
      size: PAGE_SIZE,
    },
    dateEnabled && mode === "date",
  );

  const keywordEnabled = activeKeyword.length > 0;
  const { data: keywordResults, isFetching: keywordFetching } =
    useSearchByKeyword(activeKeyword, keywordEnabled && mode === "keyword");

  const bulkUpdate = useBulkUpdateStatus();

  // ── Derived data ─────────────────────────────────────────────────────────
  const rawRows: HealthCheckupLearnerResponse[] = useMemo(() => {
    if (mode === "date") return datePage?.data ?? [];
    return keywordResults ?? [];
  }, [mode, datePage, keywordResults]);

  const isFetching = mode === "date" ? dateFetching : keywordFetching;

  const filteredRows = useMemo(
    () =>
      rawRows.filter((r) => {
        const cls = debouncedFilters.gridClass.toLowerCase();
        const nm = debouncedFilters.gridName.toLowerCase();
        const ph = debouncedFilters.gridPhone.toLowerCase();
        return (
          (!cls || (r.classType ?? "").toLowerCase().includes(cls)) &&
          (!nm || (r.fullName ?? "").toLowerCase().includes(nm)) &&
          (!ph || (r.phone ?? "").toLowerCase().includes(ph))
        );
      }),
    [rawRows, debouncedFilters],
  );

  // ── UC-59: validate & search ──────────────────────────────────────────────
  const handleDateSearch = () => {
    setDateError("");
    if (!fromDate || !toDate) {
      setDateError("Vui lòng nhập đủ Từ ngày và Đến ngày");
      return;
    }
    if (fromDate > TODAY) {
      setDateError("Ngày bắt đầu không được là ngày tương lai");
      return;
    }
    if (toDate > TODAY) {
      setDateError("Đến ngày không được là ngày tương lai");
      return;
    }
    if (new Date(fromDate) > new Date(toDate)) {
      setDateError("Ngày bắt đầu phải ≤ ngày kết thúc");
      return;
    }
    if (daysBetween(fromDate, toDate) > 90) {
      setDateError("Phạm vi tìm kiếm tối đa là 90 ngày");
      return;
    }
    setDirtyRecords(new Map());
    setPage(0);
    setActiveDateParams({ fromDate, toDate, page: 0 });
    setMode("date");
  };

  // ── UC-60: validate & search ──────────────────────────────────────────────
  const handleKeywordSearch = () => {
    const err = validateKeyword(keyword);
    if (err) {
      setKeywordError(err);
      return;
    }
    setKeywordError("");
    setDirtyRecords(new Map());
    setActiveKeyword(keyword.trim());
    setMode("keyword");
  };

  // ── UC-60: clear keyword input (1.2: CLEAR SEARCH INPUT) ────────────────
  const handleKeywordClear = () => {
    setKeyword("");
    setKeywordError("");
    setActiveKeyword("");
    // Reset về initial state, KHÔNG gọi API (NFR-05)
  };

  // ── UC-60: onBlur validation (NFR-04) ────────────────────────────────────
  const handleKeywordBlur = () => {
    const err = validateKeyword(keyword);
    setKeywordError(err ?? "");
  };

  // ── UC-61: checkbox toggle ────────────────────────────────────────────────
  const handleCheckbox = (
    row: HealthCheckupLearnerResponse,
    checked: boolean,
  ) => {
    setDirtyRecords((prev) => {
      const next = new Map(prev);
      const newStatus = checked ? "VERIFIED" : "PENDING";
      next.set(row.enrollmentId, {
        enrollmentId: row.enrollmentId,
        newStatus,
        updatedAt: row.updatedAt,
      });
      return next;
    });
  };

  // ── Pagination guard ──────────────────────────────────────────────────────
  const handlePageChange = (newPage: number) => {
    if (dirtyRecords.size > 0) {
      setPendingPage(newPage);
      setShowPageGuard(true);
      return;
    }
    setPage(newPage);
  };

  const confirmPageChange = async (save: boolean) => {
    if (save && dirtyRecords.size > 0) await handleSave(true);
    setDirtyRecords(new Map());
    setPage(pendingPage!);
    setPendingPage(null);
    setShowPageGuard(false);
  };

  // ── UC-61: open confirm popup ─────────────────────────────────────────────
  const handleSaveClick = () => {
    if (dirtyRecords.size === 0) return;
    setShowConfirm(true);
  };

  const handleSave = async (silent = false) => {
    const updates = Array.from(dirtyRecords.values());
    const toVerified = updates.filter((u) => u.newStatus === "VERIFIED").length;
    const toPending = updates.filter((u) => u.newStatus === "PENDING").length;
    try {
      await bulkUpdate.mutateAsync({ idempotencyKey: uuidv4(), updates });
      if (!silent)
        toast.success(
          "Lưu thành công",
          `${toVerified} xác nhận, ${toPending} về Chưa xác nhận`,
        );
      setDirtyRecords(new Map());
      setShowConfirm(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Có lỗi xảy ra";
      toast.error("Lỗi cập nhật", msg);
      setShowConfirm(false);
    }
  };

  const toVerifiedCount = useMemo(
    () =>
      Array.from(dirtyRecords.values()).filter(
        (u) => u.newStatus === "VERIFIED",
      ).length,
    [dirtyRecords],
  );
  const toPendingCount = useMemo(
    () =>
      Array.from(dirtyRecords.values()).filter((u) => u.newStatus === "PENDING")
        .length,
    [dirtyRecords],
  );
  const totalPages = datePage?.totalPages ?? 1;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Quản lý Khám Sức Khỏe
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Tra cứu và cập nhật kết quả khám sức khỏe học viên
          </p>
        </div>

        {/* Search panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* UC-59: Date range */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              Tìm theo Ngày Khám
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label className="text-xs text-gray-500 mb-1 block">
                  Từ ngày
                </label>
                <input
                  type="date"
                  value={fromDate}
                  max={TODAY}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setDateError("");
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-gray-500 mb-1 block">
                  Đến ngày
                </label>
                <input
                  type="date"
                  value={toDate}
                  max={TODAY}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setDateError("");
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            {dateError && (
              <p className="text-red-500 text-xs mt-2">{dateError}</p>
            )}
            <button
              onClick={handleDateSearch}
              disabled={!!dateError && dateError.includes("90")}
              className="mt-3 w-full sm:w-auto px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Tìm kiếm
            </button>
          </div>

          {/* UC-60: Keyword */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              Tìm theo Email hoặc Số điện thoại
            </h2>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">
                Từ khóa (Email hoặc Số điện thoại)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => {
                    const val = e.target.value;
                    setKeyword(val);
                    // UC-60 1.2: Xóa lỗi ngay khi input thay đổi
                    if (!val.trim()) {
                      setKeywordError("");
                    }
                  }}
                  onBlur={handleKeywordBlur}
                  onKeyDown={(e) => e.key === "Enter" && handleKeywordSearch()}
                  placeholder="abc@gmail.com hoặc 0901234567"
                  className={`w-full border rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 transition-colors ${keywordError ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:ring-indigo-400"}`}
                />
                {/* UC-60 1.2: Clear button — resets to initial state, no API call */}
                {keyword && (
                  <button
                    type="button"
                    onClick={handleKeywordClear}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Xóa từ khóa"
                    aria-label="Xóa từ khóa tìm kiếm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                )}
              </div>
              {keywordError && (
                <p className="text-red-500 text-xs mt-1">{keywordError}</p>
              )}
            </div>
            <button
              onClick={handleKeywordSearch}
              className="mt-3 w-full sm:w-auto px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Tìm kiếm
            </button>
          </div>
        </div>

        {/* Data grid */}
        {(activeDateParams || activeKeyword) && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-gray-700">
                  Danh sách học viên
                </span>
                {dirtyRecords.size > 0 && (
                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">
                    {dirtyRecords.size} thay đổi chưa lưu
                  </span>
                )}
              </div>
              {dirtyRecords.size > 0 && (
                <button
                  onClick={handleSaveClick}
                  className="px-4 py-1.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                >
                  💾 Lưu thay đổi
                </button>
              )}
            </div>

            {/* In-grid filters (UC-59 AF 59.1) */}
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 grid grid-cols-3 gap-3">
              <input
                placeholder="Lọc Hạng học..."
                value={gridClass}
                onChange={(e) => handleGridFilter("class", e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <input
                placeholder="Lọc Họ tên..."
                value={gridName}
                onChange={(e) => handleGridFilter("name", e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <input
                placeholder="Lọc SĐT..."
                value={gridPhone}
                onChange={(e) => handleGridFilter("phone", e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                    <th className="px-3 py-3 text-left">Xác nhận</th>
                    <th className="px-3 py-3 text-center">Ảnh</th>
                    <th className="px-3 py-3 text-left">Họ tên</th>
                    <th className="px-3 py-3 text-left">Email</th>
                    <th className="px-3 py-3 text-left">SĐT</th>
                    <th className="px-3 py-3 text-left">Hạng học</th>
                    <th className="px-3 py-3 text-left">Ngày khám</th>
                    <th className="px-3 py-3 text-left">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isFetching ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <SkeletonRow key={i} />
                    ))
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="text-center py-12 text-gray-400"
                      >
                        Không tìm thấy dữ liệu phù hợp
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const isLocked = row.medicalStatus === "EXAM_SCHEDULED";
                      const dirty = dirtyRecords.get(row.enrollmentId);
                      const isChecked = dirty
                        ? dirty.newStatus === "VERIFIED"
                        : row.medicalStatus === "VERIFIED" ||
                          row.medicalStatus === "EXAM_SCHEDULED";

                      return (
                        <tr
                          key={row.enrollmentId}
                          className={`hover:bg-gray-50 transition-colors ${dirty ? "bg-yellow-50" : ""}`}
                        >
                          <td className="px-3 py-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isLocked}
                              onChange={(e) =>
                                handleCheckbox(row, e.target.checked)
                              }
                              className="w-4 h-4 accent-blue-600 disabled:cursor-not-allowed"
                              title={
                                isLocked
                                  ? "Học viên đã xếp lịch thi – không thể thay đổi"
                                  : ""
                              }
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            {row.avatarUrl ? (
                              <img
                                src={row.avatarUrl}
                                alt={row.fullName ?? ""}
                                className="w-9 h-9 rounded-full object-cover mx-auto ring-2 ring-gray-200"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 text-xs font-bold flex items-center justify-center mx-auto">
                                {(row.fullName ?? "?").charAt(0).toUpperCase()}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 font-medium text-gray-900">
                            {row.fullName ?? "-"}
                          </td>
                          <td className="px-3 py-3 text-gray-600">
                            {row.email}
                          </td>
                          <td className="px-3 py-3 text-gray-600">
                            {row.phone}
                          </td>
                          <td className="px-3 py-3">
                            <span className="inline-block bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">
                              {row.classType ?? "-"}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-gray-600">
                            {row.medicalExamDate ?? "-"}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge
                              status={
                                dirty ? dirty.newStatus : row.medicalStatus
                              }
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination (UC-59 only) */}
            {mode === "date" && totalPages > 1 && (
              <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-500">
                  Trang {page + 1} / {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 0}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition-colors"
                  >
                    ← Trước
                  </button>
                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= totalPages - 1}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition-colors"
                  >
                    Tiếp →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* UC-61: Confirm save modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-3">
              Xác nhận lưu thay đổi
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Trong tổng số <strong>{filteredRows.length}</strong> học viên đang
              hiển thị, bạn đang <strong>THAY ĐỔI</strong> trạng thái của{" "}
              <strong>{dirtyRecords.size}</strong> học viên. Trong đó:{" "}
              <span className="text-green-700 font-medium">
                {toVerifiedCount} chuyển sang Xác nhận
              </span>
              ,{" "}
              <span className="text-yellow-700 font-medium">
                {toPendingCount} chuyển về Chưa xác nhận
              </span>
              .
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={() => handleSave()}
                disabled={bulkUpdate.isPending}
                className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60 transition-colors flex items-center gap-2"
              >
                {bulkUpdate.isPending ? "Đang lưu..." : "Xác nhận lưu"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pagination guard modal */}
      {showPageGuard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-3">
              ⚠️ Thay đổi chưa lưu
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Bạn có thay đổi chưa lưu. Việc chuyển trang sẽ làm mất dữ liệu.
              Bạn có muốn lưu lại trước không?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => confirmPageChange(false)}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Bỏ qua & chuyển trang
              </button>
              <button
                onClick={() => confirmPageChange(true)}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Lưu rồi chuyển
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
