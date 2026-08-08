// frontend/src/pages/manager/FacilitiesSettings.tsx
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  MapPin,
  Map,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  X,
  Loader2,
  ExternalLink,
  MapPinned,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import httpClient from "@/lib/httpClient";
import LearningLocationManagement from "./LearningLocationManagement";
import {
  useExamLocations,
  useCreateExamLocation,
  useUpdateExamLocation,
  useToggleExamLocationStatus,
  useDeleteExamLocation,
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
import type {
  ExamLocation,
  ExamLocationRequest,
  ExamLocationStatus,
} from "@/types";

// ============================================================
// PRESET IMAGES & CONSTANTS
// ============================================================

const PRESET_IMAGES = [
  "https://images.unsplash.com/photo-1594897030264-ab7d87efc473?auto=format&fit=crop&q=80&w=600",
  "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
  "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&q=80&w=600",
  "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=600",
];

const googleMapsRegex =
  /^(https?:\/\/)?(www\.)?(google\.com\/maps|maps\.app\.goo\.gl)\/.+$/;

const examLocationSchema = z.object({
  name: z
    .string()
    .min(1, "Tên sân thi không được để trống")
    .max(100, "Tên sân thi không được vượt quá 100 ký tự"),
  address: z
    .string()
    .min(1, "Địa chỉ không được để trống")
    .max(255, "Địa chỉ không được vượt quá 255 ký tự"),
  googleMapUrl: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || googleMapsRegex.test(val), {
      message:
        "Đường dẫn bản đồ không hợp lệ (Phải từ google.com/maps hoặc maps.app.goo.gl)",
    }),
  image: z.string().optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});

type ExamLocationFormValues = z.infer<typeof examLocationSchema>;

export default function FacilitiesSettings() {
  const [activeTab, setActiveTab] = useState<'learning' | 'exam'>('learning');
  // Query state parameters
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [previewMapUrl, setPreviewMapUrl] = useState<string | null>(null);

  const { page, size, params, onPageChange, onSizeChange } = usePagination({
    initialPage: 0,
    initialSize: 10,
  });

  // API query
  const queryParams = useMemo(
    () => ({
      page: page + 1, // Backend is 1-indexed
      size,
      search: search || undefined,
      status: (statusFilter as ExamLocationStatus) || undefined,
    }),
    [page, size, search, statusFilter],
  );

  const { data: examLocationsData, isLoading } = useExamLocations(queryParams);

  // Stats query (retrieve all active/inactive count using a larger size fetch or calculating)
  const { data: allLocationsForStats } = useExamLocations({
    page: 1, // Backend is 1-indexed
    size: 100,
  });

  const stats = useMemo(() => {
    const list = allLocationsForStats?.data || [];
    const active = list.filter((item) => item.status === "ACTIVE").length;
    const inactive = list.filter((item) => item.status === "INACTIVE").length;
    return {
      total: list.length,
      active,
      inactive,
    };
  }, [allLocationsForStats]);

  // Mutations
  const createMutation = useCreateExamLocation();
  const updateMutation = useUpdateExamLocation();
  const deleteMutation = useDeleteExamLocation();
  const toggleMutation = useToggleExamLocationStatus();

  // Dialog & Form states
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<ExamLocation | null>(
    null,
  );

  // File Upload states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imagePreview, setImagePreview] = useState<string>("");

  const { confirmProps, confirm } = useConfirm();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset: resetForm,
    setError,
    formState: { errors },
  } = useForm<ExamLocationRequest>({
    resolver: zodResolver(examLocationSchema),
    defaultValues: {
      name: "",
      address: "",
      googleMapUrl: "",
      image: "",
      status: "ACTIVE",
    },
  });

  const formImage = watch("image");
  const formStatus = watch("status");
  const formGoogleMapUrl = watch("googleMapUrl");

  // Submit search
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    onPageChange(0);
  };

  // Open Drawer for Create
  const handleOpenCreate = () => {
    setSelectedLocation(null);
    setImagePreview("");
    resetForm({
      name: "",
      address: "",
      googleMapUrl: "",
      image: "",
      status: "ACTIVE",
    });
    setDrawerOpen(true);
  };

  // Open Drawer for Edit
  const handleOpenEdit = (location: ExamLocation) => {
    setSelectedLocation(location);
    setImagePreview(location.image || "");
    resetForm({
      name: location.name,
      address: location.address || "",
      googleMapUrl: location.googleMapUrl || "",
      image: location.image || "",
      status: location.status,
    });
    setDrawerOpen(true);
  };

  // File Change handling (real upload to Cloudinary via backend)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size < 5MB
    if (file.size > 5 * 1024 * 1024) {
      alert("Kích thước ảnh phải nhỏ hơn 5MB");
      return;
    }

    // Validate type
    if (!file.type.startsWith("image/")) {
      alert("Vui lòng chỉ tải lên file định dạng ảnh");
      return;
    }

    setIsUploading(true);
    setUploadProgress(10); // Show it started

    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const res = await httpClient.post("/uploads/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        }
      });
      
      const url = res.data.result;
      setValue("image", url);
      setImagePreview(url);
    } catch (error) {
      alert("Lỗi khi tải ảnh lên. Vui lòng thử lại!");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Form Submit Action
  const onSubmit = (values: any) => {
    const data = values as ExamLocationFormValues;
    if (selectedLocation) {
      updateMutation.mutate(
        {
          id: selectedLocation.examLocationId,
          data,
        },
        {
          onSuccess: () => {
            setDrawerOpen(false);
          },
          onError: (err: any) => {
            if (err?.response?.status === 409) {
              setError("name", { message: "Tên sân thi đã tồn tại. Vui lòng chọn tên khác!" });
            } else {
              alert("Lỗi khi cập nhật sân thi. Vui lòng thử lại!");
            }
          }
        },
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => {
          setDrawerOpen(false);
        },
        onError: (err: any) => {
          if (err?.response?.status === 409) {
            setError("name", { message: "Tên sân thi đã tồn tại. Vui lòng chọn tên khác!" });
          } else {
            alert("Lỗi khi tạo sân thi. Vui lòng thử lại!");
          }
        }
      });
    }
  };

  // Confirm delete location
  const handleDelete = (location: ExamLocation) => {
    confirm({
      title: "Xác nhận xóa sân thi?",
      message: `Bạn có chắc chắn muốn xóa sân thi "${location.name}"? Hành động này sẽ chuyển trạng thái của sân thi thành ARCHIVED (không thể đảo ngược) và ẩn khỏi danh sách.`,
      variant: "danger",
      confirmLabel: "Có, xóa ngay",
      cancelLabel: "Quay lại",
      onConfirm: async () => {
        await deleteMutation.mutateAsync(location.examLocationId);
      },
    });
  };

  // Confirm status toggle
  const handleToggleStatus = (location: ExamLocation) => {
    const nextStatus =
      location.status === "ACTIVE" ? "NGỪNG hoạt động" : "HOẠT ĐỘNG";
    confirm({
      title: "Thay đổi trạng thái sân thi?",
      message: `Bạn có chắc chắn muốn thay đổi trạng thái của sân thi "${location.name}" thành ${nextStatus}?`,
      variant: "warning",
      confirmLabel: "Xác nhận",
      cancelLabel: "Hủy",
      onConfirm: async () => {
        await toggleMutation.mutateAsync(location.examLocationId);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="border-b border-outline-variant mb-4">
        <nav className="flex gap-6">
          <button
            onClick={() => setActiveTab('learning')}
            className={`pb-3 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'learning'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Sân tập thực hành
          </button>
          <button
            onClick={() => setActiveTab('exam')}
            className={`pb-3 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'exam'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Sân thi sát hạch
          </button>
        </nav>
      </div>

      {activeTab === 'learning' ? (
        <LearningLocationManagement />
      ) : (
        <div className="space-y-6">
          {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-on-surface">
            Quản lý Sân thi
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">
            Hệ thống quản lý địa điểm sát hạch lái xe Trần Long. Cập nhật thông
            tin, trạng thái và vị trí các sân thi trong hệ thống đào tạo.
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 self-start md:self-auto bg-primary text-white hover:bg-primary/95"
        >
          + Thêm sân thi mới
        </Button>
      </header>

      {/* Bento Grid Stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <MapPinned size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Tổng số sân thi
            </p>
            <p className="text-lg font-bold text-on-surface">
              {stats.total} Điểm
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-success-50 flex items-center justify-center text-success-700">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Đang hoạt động
            </p>
            <p className="text-lg font-bold text-on-surface">
              {stats.active} Điểm
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
          <div className="w-12 h-12 rounded-full bg-error-50 flex items-center justify-center text-error-700">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Ngừng hoạt động
            </p>
            <p className="text-lg font-bold text-on-surface">
              {stats.inactive} Điểm
            </p>
          </div>
        </div>
      </section>

      {/* Filter / Search Bar */}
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
              placeholder="Tìm kiếm sân thi theo tên hoặc địa chỉ..."
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl pl-10 pr-4 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>
          <div className="flex gap-4">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                onPageChange(0);
              }}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-on-surface"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Ngừng hoạt động</option>
            </select>
            <Button
              type="submit"
              variant="outline"
              className="flex items-center gap-1.5"
            >
              Tìm kiếm
            </Button>
          </div>
        </form>
      </section>

      {/* Exam Location List (Grid Cards) */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-sm text-on-surface-variant">
            Đang tải danh sách sân thi...
          </p>
        </div>
      ) : !examLocationsData?.data || examLocationsData.data.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-outline-variant rounded-xl bg-surface-container-lowest">
          <Map
            size={48}
            className="mx-auto text-on-surface-variant mb-3 opacity-60"
          />
          <h3 className="text-base font-semibold text-on-surface">
            Không tìm thấy sân thi nào
          </h3>
          <p className="text-sm text-on-surface-variant mt-1">
            Vui lòng thử lại với các tiêu chí tìm kiếm hoặc bộ lọc khác.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {examLocationsData.data.map((location) => {
              const isActive = location.status === "ACTIVE";
              return (
                <article
                  key={location.examLocationId}
                  className={`bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-md hover:shadow-md transition-all duration-300 flex flex-col group ${
                    !isActive ? "opacity-80 grayscale-[0.2]" : ""
                  }`}
                >
                  <div className="relative h-48 overflow-hidden bg-surface-variant">
                    <img
                      src={location.image || PRESET_IMAGES[0]}
                      alt={location.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 right-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-md ${
                          isActive
                            ? "bg-success-50 text-success-700 border border-success-200"
                            : "bg-error-50 text-error-700 border border-error-200"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-success-500" : "bg-error-500"}`}
                        />
                        {isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="text-base font-bold text-on-surface line-clamp-1 group-hover:text-primary transition-colors">
                        {location.name}
                      </h3>
                      <p className="text-xs text-on-surface-variant flex items-start gap-1 line-clamp-2 min-h-[32px]">
                        <MapPin
                          size={14}
                          className="shrink-0 text-primary mt-0.5"
                        />
                        {location.address}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
                      {location.googleMapUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewMapUrl(location.googleMapUrl)}
                          className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                        >
                          <Map size={14} />
                          Xem Bản đồ
                        </button>
                      ) : (
                        <span className="text-xs text-on-surface-variant flex items-center gap-1">
                          <Map size={14} />
                          Chưa có bản đồ
                        </span>
                      )}

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(location)}
                          className="p-1.5 rounded-xl text-on-surface-variant hover:bg-surface-variant hover:text-on-surface transition-colors"
                          title="Sửa"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(location)}
                          className="p-1.5 rounded-xl text-on-surface-variant hover:bg-surface-variant hover:text-on-surface transition-colors"
                          title={isActive ? "Tắt hoạt động" : "Bật hoạt động"}
                        >
                          {isActive ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} className="text-success-700" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(location)}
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
          {examLocationsData.totalPages > 1 && (
            <UIPagination
              page={page}
              totalPages={examLocationsData.totalPages}
              totalElements={examLocationsData.totalElements}
              size={size}
              onPageChange={onPageChange}
              onSizeChange={onSizeChange}
            />
          )}
        </div>
      )}

      {/* Form Drawer (Create / Edit Modal) */}
      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        size="lg"
        title={
          selectedLocation ? "Chỉnh sửa thông tin sân thi" : "Thêm sân thi mới"
        }
        description="Vui lòng điền đầy đủ các thông tin bắt buộc dưới đây"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="Tên sân thi"
            required
            placeholder="VD: Sân thi Trần Long - Thủ Đức"
            error={errors.name?.message}
            {...register("name")}
          />

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-on-surface">
              Địa chỉ chi tiết <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Nhập địa chỉ đầy đủ của sân thi..."
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-on-surface-variant transition-colors resize-none ${
                errors.address ? "border-error-500" : "border-outline-variant"
              }`}
              {...register("address")}
            />
            {errors.address && (
              <p className="text-xs text-error-500">{errors.address.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <Input
              label="Đường dẫn Google Maps"
              placeholder="https://maps.app.goo.gl/... hoặc https://google.com/maps/..."
              error={errors.googleMapUrl?.message}
              {...register("googleMapUrl")}
            />
            {formGoogleMapUrl && !errors.googleMapUrl && formGoogleMapUrl.includes("google.com/maps/embed") && (
              <div className="mt-1 rounded-xl overflow-hidden border border-outline-variant h-48 relative bg-surface-variant">
                <iframe 
                  src={formGoogleMapUrl} 
                  width="100%" 
                  height="100%" 
                  style={{ border: 0 }} 
                  allowFullScreen 
                  loading="lazy" 
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
            {formGoogleMapUrl && !errors.googleMapUrl && !formGoogleMapUrl.includes("google.com/maps/embed") && (
              <p className="text-xs text-on-surface-variant italic mt-1">
                Gợi ý: Lấy URL có chứa "/embed" (chọn "Nhúng bản đồ" trên Google Maps) để bản đồ được hiển thị tại đây.
              </p>
            )}
          </div>

          {/* Image Uploader */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-on-surface">
              Hình ảnh sân thi
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-dashed border-outline-variant rounded-xl p-6 flex flex-col items-center justify-center gap-3 bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer relative group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={isUploading}
                />
                {isUploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="animate-spin text-primary" size={24} />
                    <p className="text-xs text-on-surface-variant">
                      Đang tải lên... {uploadProgress}%
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface-variant group-hover:scale-110 transition-transform">
                      <Upload size={20} />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-semibold text-on-surface">
                        Tải lên hình ảnh
                      </p>
                      <p className="text-[10px] text-on-surface-variant mt-0.5">
                        PNG, JPG, JPEG tối đa 5MB
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Preview Box */}
              <div className="border border-outline-variant rounded-xl overflow-hidden bg-surface-container-low flex items-center justify-center relative min-h-[108px]">
                {imagePreview ? (
                  <>
                    <img
                      src={imagePreview}
                      alt="Xem trước hình ảnh"
                      className="w-full h-full object-cover max-h-[108px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setValue("image", "");
                        setImagePreview("");
                      }}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/60 text-white hover:bg-black/85 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-on-surface-variant italic">
                    Chưa có ảnh
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Status Checkbox */}
          <div className="flex items-center justify-between p-3 border border-outline-variant rounded-xl bg-surface-container-lowest shadow-md">
            <div>
              <p className="text-sm font-semibold text-on-surface">
                Trạng thái hoạt động
              </p>
              <p className="text-xs text-on-surface-variant">
                Cho phép học viên đăng ký hoặc phân lớp tại sân này
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formStatus === "ACTIVE"}
                onChange={(e) =>
                  setValue("status", e.target.checked ? "ACTIVE" : "INACTIVE")
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-strong after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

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
              {selectedLocation ? "Lưu thay đổi" : "Tạo mới"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Map Preview Modal */}
      <Modal
        open={!!previewMapUrl}
        onClose={() => setPreviewMapUrl(null)}
        title="Bản đồ sân thi"
        size="xl"
      >
        <div className="w-full aspect-video rounded-xl overflow-hidden bg-surface-variant border border-outline-variant">
          {previewMapUrl && (
            <iframe
              src={previewMapUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Google Map Preview"
            />
          )}
        </div>
      </Modal>

      {/* Confirmation Dialog */}
      <ConfirmDialog {...confirmProps} />
        </div>
      )}
    </div>
  );
}
