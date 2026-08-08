// frontend/src/pages/manager/HolidayManagement.tsx
import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CalendarOff,
  CalendarCheck,
  CalendarDays,
  Plus,
  Search,
  Edit2,
  Trash2,
  Loader2,
  MapPin,
  Clock,
  Calendar,
  PartyPopper,
} from "lucide-react";
import {
  useSystemHolidays,
  useCreateSystemHoliday,
  useUpdateSystemHoliday,
  useDeleteSystemHoliday,
  useConfirm,
  usePagination,
} from "@/hooks";
import {
  Button,
  Input,
  Modal,
  ConfirmDialog,
  Pagination as UIPagination,
} from "@/components/ui";
import type { SystemHoliday, SystemHolidayRequest, LearningLocation } from "@/types";
import { learningLocationService } from "@/services";

// ============================================================
// VALIDATION SCHEMA
// ============================================================

const holidaySchema = z
  .object({
    title: z
      .string()
      .min(1, "Tên ngày lễ không được để trống")
      .max(255, "Tên ngày lễ không được vượt quá 255 ký tự"),
    startDate: z.string().min(1, "Vui lòng chọn ngày bắt đầu"),
    endDate: z.string().min(1, "Vui lòng chọn ngày kết thúc"),
    description: z.string().optional().or(z.literal("")),
    location: z.string().min(1, "Vui lòng chọn khu vực / phạm vi ảnh hưởng"),
  })
  .refine(
    (data) => {
      if (!data.startDate) return true;
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      return data.startDate >= today;
    },
    { message: "Ngày bắt đầu không được chọn trong quá khứ", path: ["startDate"] },
  )
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: "Ngày kết thúc phải muộn hơn hoặc bằng ngày bắt đầu",
    path: ["endDate"],
  });

type HolidayFormValues = z.infer<typeof holidaySchema>;

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function formatDate(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatDateTime(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getHolidayStatus(startDate: string, endDate: string): { label: string; color: string; bgColor: string; dotColor: string } {
  // Parse as local date (avoid UTC offset issues)
  const todayStr = new Date().toISOString().split("T")[0]; // "YYYY-MM-DD" in local-ish

  // Use string comparison for dates in YYYY-MM-DD format to avoid timezone issues
  const todayParts = new Date();
  const todayFormatted = `${todayParts.getFullYear()}-${String(todayParts.getMonth() + 1).padStart(2, "0")}-${String(todayParts.getDate()).padStart(2, "0")}`;

  if (todayFormatted < startDate) {
    return {
      label: "Sắp tới",
      color: "text-blue-700",
      bgColor: "bg-blue-50 border-blue-200",
      dotColor: "bg-primary",
    };
  }
  if (todayFormatted >= startDate && todayFormatted <= endDate) {
    return {
      label: "Đang diễn ra",
      color: "text-emerald-700",
      bgColor: "bg-emerald-50 border-emerald-200",
      dotColor: "bg-emerald-500",
    };
  }
  return {
    label: "Đã qua",
    color: "text-neutral-500",
    bgColor: "bg-neutral-100 border-neutral-300",
    dotColor: "bg-neutral-400",
  };
}

function getDaysDiff(startDate: string, endDate: string): number {
  // Parse as local dates to avoid timezone shift
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function HolidayManagement() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [locations, setLocations] = useState<LearningLocation[]>([]);

  const { page, size, onPageChange, onSizeChange } = usePagination({
    initialPage: 0,
    initialSize: 10,
  });

  const queryParams = useMemo(
    () => ({
      page: page + 1,
      size,
    }),
    [page, size],
  );

  const { data: holidaysData, isLoading } = useSystemHolidays(queryParams);

  // Today string for date min and stats
  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  const stats = useMemo(() => {
    const list = holidaysData?.data || [];
    const upcoming = list.filter((h) => todayStr < h.startDate).length;
    const ongoing = list.filter((h) => todayStr >= h.startDate && todayStr <= h.endDate).length;

    return { total: holidaysData?.totalElements || 0, upcoming, ongoing };
  }, [holidaysData, todayStr]);

  // Mutations
  const createMutation = useCreateSystemHoliday();
  const updateMutation = useUpdateSystemHoliday();
  const deleteMutation = useDeleteSystemHoliday();

  // Dialog & Form states
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedHoliday, setSelectedHoliday] = useState<SystemHoliday | null>(null);

  const { confirmProps, confirm } = useConfirm();

  const {
    register,
    handleSubmit,
    reset: resetForm,
    setError,
    formState: { errors },
  } = useForm<HolidayFormValues>({
    resolver: zodResolver(holidaySchema),
    defaultValues: {
      title: "",
      startDate: "",
      endDate: "",
      description: "",
      location: "",
    },
  });

  // Load learning locations from DB
  useEffect(() => {
    learningLocationService.getAllActiveLocations()
      .then((res) => setLocations(res.result || []))
      .catch(() => {});
  }, []);

  // Filtered data based on search
  const filteredData = useMemo(() => {
    if (!holidaysData?.data) return [];
    if (!search) return holidaysData.data;
    const lowerSearch = search.toLowerCase();
    return holidaysData.data.filter(
      (h) =>
        h.title.toLowerCase().includes(lowerSearch) ||
        (h.location && h.location.toLowerCase().includes(lowerSearch)) ||
        (h.description && h.description.toLowerCase().includes(lowerSearch)),
    );
  }, [holidaysData?.data, search]);

  // Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  // Open drawer for Create
  const handleOpenCreate = () => {
    setSelectedHoliday(null);
    resetForm({
      title: "",
      startDate: "",
      endDate: "",
      description: "",
      location: "",
    });
    setDrawerOpen(true);
  };

  // Open drawer for Edit
  const handleOpenEdit = (holiday: SystemHoliday) => {
    setSelectedHoliday(holiday);
    resetForm({
      title: holiday.title,
      startDate: holiday.startDate,
      endDate: holiday.endDate,
      description: holiday.description || "",
      location: holiday.location || "",
    });
    setDrawerOpen(true);
  };

  // Form submit
  const onSubmit = (values: HolidayFormValues) => {
    const data: SystemHolidayRequest = {
      title: values.title,
      startDate: values.startDate,
      endDate: values.endDate,
      description: values.description || undefined,
      location: values.location || undefined,
    };

    if (selectedHoliday) {
      updateMutation.mutate(
        { id: selectedHoliday.id, data },
        {
          onSuccess: () => setDrawerOpen(false),
          onError: (err: any) => {
            if (err?.response?.data?.code === 1070) {
              setError("title", { message: "Tên ngày lễ đã tồn tại. Vui lòng chọn tên khác!" });
            }
          },
        },
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => setDrawerOpen(false),
        onError: (err: any) => {
          if (err?.response?.data?.code === 1070) {
            setError("title", { message: "Tên ngày lễ đã tồn tại. Vui lòng chọn tên khác!" });
          }
        },
      });
    }
  };

  // Confirm delete
  const handleDelete = (holiday: SystemHoliday) => {
    confirm({
      title: "Xác nhận xóa ngày nghỉ lễ?",
      message: `Bạn có chắc chắn muốn xóa ngày lễ "${holiday.title}"? Hành động này không thể hoàn tác.`,
      variant: "danger",
      confirmLabel: "Có, xóa ngay",
      cancelLabel: "Quay lại",
      onConfirm: async () => {
        await deleteMutation.mutateAsync(holiday.id);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-on-surface flex items-center gap-2">
            <CalendarOff className="text-primary" size={28} />
            Quản lý Ngày nghỉ lễ
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">
            Tạo và quản lý các ngày nghỉ lễ hệ thống. Khi tạo ngày lễ, các lịch
            học bị ảnh hưởng sẽ tự động bị chặn và thông báo đến học viên, giảng viên.
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 self-start md:self-auto bg-primary text-white hover:bg-primary/90 transition-colors"
        >
          + Thêm ngày lễ mới
        </Button>
      </header>

      {/* Stats Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <PartyPopper size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Tổng ngày lễ
            </p>
            <p className="text-lg font-bold text-on-surface">
              {stats.total}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-primary">
            <CalendarDays size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Sắp tới
            </p>
            <p className="text-lg font-bold text-on-surface">
              {stats.upcoming}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CalendarCheck size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Đang diễn ra
            </p>
            <p className="text-lg font-bold text-on-surface">
              {stats.ongoing}
            </p>
          </div>
        </div>
      </section>

      {/* Search Bar */}
      <section className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col md:flex-row gap-4"
        >
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
              <Search size={18} />
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm kiếm ngày lễ theo tên, khu vực hoặc mô tả..."
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl pl-10 pr-4 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>
          <Button
            type="submit"
            variant="outline"
            className="flex items-center gap-1.5"
          >
            Tìm kiếm
          </Button>
        </form>
      </section>

      {/* Holiday List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-sm text-on-surface-variant">
            Đang tải danh sách ngày nghỉ lễ...
          </p>
        </div>
      ) : !filteredData || filteredData.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-outline-variant rounded-xl bg-surface-container-lowest">
          <CalendarOff
            size={48}
            className="mx-auto text-on-surface-variant mb-3 opacity-60"
          />
          <h3 className="text-base font-semibold text-on-surface">
            Chưa có ngày nghỉ lễ nào
          </h3>
          <p className="text-sm text-on-surface-variant mt-1">
            Nhấn "Thêm ngày lễ mới" để bắt đầu cấu hình ngày nghỉ lễ hệ thống.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Holiday Cards Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredData.map((holiday) => {
              const status = getHolidayStatus(holiday.startDate, holiday.endDate);
              const duration = getDaysDiff(holiday.startDate, holiday.endDate);

              return (
                <article
                  key={holiday.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-md hover:shadow-md transition-all duration-300 flex flex-col group"
                >
                  {/* Gradient Header */}
                  <div className="relative h-24 bg-gradient-to-br from-primary/80 via-primary/60 to-blue-400 flex items-center justify-center">
                    <PartyPopper size={36} className="text-white/80" />
                    <div className="absolute top-3 right-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-md border ${status.bgColor} ${status.color}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
                        {status.label}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-surface/20 backdrop-blur-sm text-white text-xs font-medium">
                        <Clock size={12} />
                        {duration} ngày
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <h3 className="text-base font-bold text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
                        {holiday.title}
                      </h3>

                      {holiday.description && (
                        <p className="text-xs text-on-surface-variant line-clamp-2">
                          {holiday.description}
                        </p>
                      )}

                      <div className="space-y-1.5">
                        <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                          <Calendar size={13} className="shrink-0 text-primary" />
                          <span className="font-medium">{formatDate(holiday.startDate)}</span>
                          <span>→</span>
                          <span className="font-medium">{formatDate(holiday.endDate)}</span>
                        </p>

                        {holiday.location && (
                          <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                            <MapPin size={13} className="shrink-0 text-primary" />
                            <span className="line-clamp-1">{holiday.location}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
                      <span className="text-[10px] text-on-surface-variant italic">
                        {holiday.createdBy ? `Bởi: ${holiday.createdBy}` : ""}
                        {holiday.createdAt ? ` · ${formatDateTime(holiday.createdAt)}` : ""}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(holiday)}
                          className="p-1.5 rounded-xl text-on-surface-variant hover:bg-surface-variant hover:text-on-surface transition-colors"
                          title="Sửa"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(holiday)}
                          className="p-1.5 rounded-xl text-error hover:bg-error-50 transition-colors"
                          title="Xóa"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Pagination */}
          {holidaysData && holidaysData.totalPages > 1 && (
            <UIPagination
              page={page}
              totalPages={holidaysData.totalPages}
              totalElements={holidaysData.totalElements}
              size={size}
              onPageChange={onPageChange}
              onSizeChange={onSizeChange}
            />
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        size="lg"
        title={selectedHoliday ? "Chỉnh sửa ngày nghỉ lễ" : "Thêm ngày nghỉ lễ mới"}
        description="Vui lòng điền đầy đủ các thông tin bắt buộc để cấu hình ngày nghỉ lễ hệ thống"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="Tên ngày lễ"
            required
            placeholder="VD: Tết Nguyên Đán 2026, Quốc Khánh 2/9..."
            error={errors.title?.message}
            {...register("title")}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-on-surface">
                Ngày bắt đầu <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                min={todayStr}
                className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${errors.startDate ? "border-error-500" : "border-outline-variant"
                  }`}
                {...register("startDate")}
              />
              {errors.startDate && (
                <p className="text-xs text-error-500">{errors.startDate.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-on-surface">
                Ngày kết thúc <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                min={todayStr}
                className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${errors.endDate ? "border-error-500" : "border-outline-variant"
                  }`}
                {...register("endDate")}
              />
              {errors.endDate && (
                <p className="text-xs text-error-500">{errors.endDate.message}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-on-surface">
              Khu vực / Phạm vi ảnh hưởng <span className="text-red-500">*</span>
            </label>
            <select
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${errors.location ? "border-error-500" : "border-outline-variant"
                }`}
              {...register("location")}
            >
              <option value="">-- Chọn phạm vi ảnh hưởng --</option>
              <option value="Toàn bộ hệ thống">Toàn bộ hệ thống</option>
              {locations.map((loc) => (
                <option key={loc.learningLocationId} value={loc.yardName}>
                  {loc.yardName}{loc.areaName ? ` (${loc.areaName})` : ''}
                </option>
              ))}
            </select>
            {errors.location && (
              <p className="text-xs text-error-500">{errors.location.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-on-surface">
              Mô tả
            </label>
            <textarea
              rows={3}
              placeholder="Nhập mô tả chi tiết về ngày nghỉ lễ (tùy chọn)..."
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-on-surface-variant transition-colors resize-none ${errors.description ? "border-error-500" : "border-outline-variant"
                }`}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-error-500">{errors.description.message}</p>
            )}
          </div>

          {/* Info Box */}
          {!selectedHoliday && (
            <div className="flex items-start gap-3 p-3 rounded-xl bg-blue-50 border border-blue-200">
              <CalendarOff size={18} className="text-primary shrink-0 mt-0.5" />
              <div className="text-xs text-blue-700">
                <p className="font-semibold mb-0.5">Lưu ý khi tạo ngày lễ</p>
                <p>
                  Sau khi lưu, hệ thống sẽ tự động chặn các lịch học trùng với thời gian
                  nghỉ lễ và gửi thông báo đến các học viên, giảng viên bị ảnh hưởng.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDrawerOpen(false)}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              className="bg-primary text-white"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {selectedHoliday ? "Lưu thay đổi" : "Tạo ngày lễ"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Dialog */}
      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
