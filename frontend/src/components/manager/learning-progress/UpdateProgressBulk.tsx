import { useState, useRef, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiX, FiCheckCircle, FiXCircle, FiUploadCloud, FiFile, FiLoader } from "react-icons/fi";
import {
  manualProgressSchema,
  ManualProgressFormValues,
} from "../../../schemas/learningProgress.schema";
import {
  useActiveLearningProgressSettings,
  useUpdateBulkProgress,
  useBulkJobStatus,
} from "../../../hooks/useLearningProgress";
import { useCourses } from "../../../hooks/useCourse";
import { LearnerProgressResultResponse } from "../../../types";
import { useToastStore } from "../../../store/toastStore";

export default function UpdateProgressBulk() {
  const { data: settings } = useActiveLearningProgressSettings();
  const { data: coursesData } = useCourses({ size: 100 });
  const updateMutation = useUpdateBulkProgress();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const showToast = useToastStore((state) => state.toast);

  const [file, setFile] = useState<File | null>(null);
  const [results, setResults] = useState<LearnerProgressResultResponse[] | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);

  const { data: jobData } = useBulkJobStatus(jobId);

  useEffect(() => {
    if (jobData) {
      if (jobData.status === "Completed") {
        showToast("success", "Cập nhật tiến độ thành công cho tất cả học viên!");
        setResults(null);
        setJobId(null);
        removeFile();
      } else if (jobData.status === "Partial_Success" || jobData.status === "Failed") {
        showToast("warning", "Quá trình hoàn tất, có một số lỗi xảy ra!");
        setResults(jobData.errors);
        setJobId(null);
      }
    }
  }, [jobData, showToast]);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<ManualProgressFormValues>({
    resolver: zodResolver(manualProgressSchema),
    defaultValues: {
      courseIds: [],
    },
  });

  const progressSettingId = watch("progressSettingId");
  const courseIds = watch("courseIds");
  const canUpload = progressSettingId > 0 && courseIds.length > 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (!canUpload) {
        showToast("error", "Vui lòng chọn Loại tiến độ học và Hạng học trước khi tải file lên");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
      const selectedFile = e.target.files[0];
      if (!selectedFile.name.endsWith(".xlsx") && !selectedFile.name.endsWith(".xls")) {
        showToast("error", "Chỉ chấp nhận file Excel (.xlsx, .xls)");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        showToast("error", "File quá lớn. Vui lòng chọn file nhỏ hơn 5MB");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
      setFile(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSubmit = (data: ManualProgressFormValues) => {
    if (!file) {
      showToast("error", "Vui lòng chọn file Excel để tải lên");
      return;
    }

    setResults(null);
    
    updateMutation.mutate(
      {
        progressSettingId: data.progressSettingId,
        courseIds: data.courseIds,
        file: file,
      },
      {
        onSuccess: (res) => {
          if (res.result && res.result.jobId) {
            setJobId(res.result.jobId);
            showToast("info", "Đang tải dữ liệu và xử lý...");
          }
        },
        onError: (err: any) => {
          showToast("error", err.response?.data?.message || "Tải lên thất bại");
        },
      }
    );
  };

  const isProcessing = updateMutation.isPending || !!jobId;

  return (
    <div className="space-y-6 relative">
      {/* Overlay Loading for processing to prevent clicking */}
      {isProcessing && (
        <div className="absolute inset-0 z-50 bg-surface/50 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center">
          <div className="bg-surface p-8 rounded-2xl shadow-xl flex flex-col items-center w-full max-w-md">
            <FiLoader className="text-primary text-5xl animate-spin mb-4" />
            <h3 className="text-xl font-bold text-on-surface mb-2">Đang xử lý dữ liệu...</h3>
            
            {jobData && jobData.totalRows > 0 ? (
              <div className="w-full mt-4">
                <div className="flex justify-between text-sm font-medium mb-2 text-on-surface-variant">
                  <span>Tiến độ: {jobData.processedRows} / {jobData.totalRows}</span>
                  <span>{Math.round((jobData.processedRows / jobData.totalRows) * 100)}%</span>
                </div>
                <div className="w-full h-3 bg-surface-variant rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-300 ease-out" 
                    style={{ width: `${(jobData.processedRows / jobData.totalRows) * 100}%` }}
                  ></div>
                </div>
                <p className="text-center text-sm text-on-surface-variant mt-3">
                  Vui lòng không đóng trình duyệt hoặc làm mới trang.
                </p>
              </div>
            ) : (
              <p className="text-on-surface-variant text-center">Đang phân tích file Excel...</p>
            )}
          </div>
        </div>
      )}

      <div className="bg-surface p-6 rounded-xl shadow-md border border-outline/20">
        <h2 className="text-xl font-bold text-on-surface mb-6">Nhập tiến độ từ file Excel</h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">Loại tiến độ học</label>
              <select
                {...register("progressSettingId", { valueAsNumber: true })}
                className="w-full px-4 py-2 bg-surface-variant/50 border border-outline/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value={0}>-- Chọn loại tiến độ --</option>
                {settings?.map((setting) => (
                  <option key={setting.progressSettingId} value={setting.progressSettingId}>
                    {setting.name}
                  </option>
                ))}
              </select>
              {errors.progressSettingId && (
                <p className="text-error text-sm mt-1">{errors.progressSettingId.message}</p>
              )}
            </div>
            
            <div className="flex flex-col justify-end">
              <div className="bg-primary/5 p-4 rounded-xl border border-primary/20 flex gap-3">
                <div className="text-primary mt-1"><FiCheckCircle size={20} /></div>
                <div className="text-sm text-on-surface-variant">
                  <p className="font-medium text-on-surface mb-1">Quy định file Excel</p>
                  <p>Hệ thống chỉ quét và nhận dạng cột có tên tiêu đề là <strong className="text-primary">"Số CCCD"</strong>. Các cột khác sẽ bị bỏ qua. Kích thước file tối đa 5MB.</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-2">Hạng học</label>
            <Controller
              name="courseIds"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {coursesData?.data.map((course: any) => (
                    <label
                      key={course.courseId}
                      className={`flex items-center space-x-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                        field.value.includes(course.courseId) 
                          ? "border-primary bg-primary/5" 
                          : "border-outline/20 hover:bg-surface-variant/10"
                      }`}
                    >
                      <input
                        type="checkbox"
                        value={course.courseId}
                        checked={field.value.includes(course.courseId)}
                        onChange={(e) => {
                          const value = course.courseId;
                          const newValue = e.target.checked
                            ? [...field.value, value]
                            : field.value.filter((id) => id !== value);
                          field.onChange(newValue);
                        }}
                        className="w-4 h-4 text-primary rounded border-outline focus:ring-primary"
                      />
                      <span className="text-on-surface font-medium">{course.name}</span>
                    </label>
                  ))}
                </div>
              )}
            />
            {errors.courseIds && (
              <p className="text-error text-sm mt-1">{errors.courseIds.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-2">File Excel Upload</label>
            {!file ? (
              <div 
                className="border-2 border-dashed rounded-xl p-8 text-center transition-colors border-primary/50 bg-primary/5 hover:bg-primary/10 cursor-pointer"
                onClick={() => {
                  if (canUpload && fileInputRef.current) {
                    fileInputRef.current.click();
                  } else if (!canUpload) {
                    showToast("error", "Vui lòng chọn Loại tiến độ học và Hạng học trước khi tải file lên");
                  }
                }}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx, .xls"
                  className="hidden"
                />
                <FiUploadCloud className="mx-auto text-4xl mb-3 text-primary" />
                <p className="text-on-surface font-medium mb-1">
                  Nhấp để chọn file hoặc kéo thả file vào đây
                </p>
                <p className="text-sm text-on-surface-variant">Hỗ trợ file .xlsx, .xls (Tối đa 5MB)</p>
              </div>
            ) : (
              <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/20 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-surface rounded-xl text-primary">
                    <FiFile size={24} />
                  </div>
                  <div>
                    <p className="font-medium text-on-surface">{file.name}</p>
                    <p className="text-xs text-on-surface-variant">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeFile}
                  className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-xl transition-colors"
                >
                  <FiX size={20} />
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isProcessing || !file}
              className="bg-primary text-on-primary px-6 py-2 rounded-xl hover:bg-primary/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FiUploadCloud />
              <span>Xử lý dữ liệu Excel</span>
            </button>
          </div>
        </form>
      </div>

      {results && results.length > 0 && (
        <div className="bg-surface rounded-xl shadow-md border border-outline/20 overflow-hidden sticky bottom-4 z-40">
          <div className="bg-error/10 px-6 py-4 border-b border-error/20 flex justify-between items-center">
            <div className="flex items-center gap-2 text-error font-bold">
              <FiXCircle className="text-xl" />
              <h3 className="text-lg">Danh sách cập nhật thất bại</h3>
            </div>
            <button
              onClick={() => setResults(null)}
              className="text-on-surface-variant hover:text-on-surface p-1"
            >
              <FiX className="text-xl" />
            </button>
          </div>
          <div className="max-h-[400px] overflow-y-auto">
            <table className="w-full text-left">
              <thead className="bg-surface-variant/30 text-on-surface-variant sticky top-0">
                <tr>
                  <th className="px-6 py-3 font-medium">Học viên</th>
                  <th className="px-6 py-3 font-medium">Thông tin</th>
                  <th className="px-6 py-3 font-medium">Hạng học</th>
                  <th className="px-6 py-3 font-medium">Lý do lỗi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/10">
                {results.map((result, idx) => (
                  <tr key={idx} className="bg-error/5">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {result.avatarUrl ? (
                          <img
                            src={result.avatarUrl}
                            alt="avatar"
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center text-on-surface-variant font-bold">
                            {result.fullName ? result.fullName.charAt(0).toUpperCase() : '?'}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-on-surface">{result.fullName}</p>
                          <p className="text-sm text-on-surface-variant">{result.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-on-surface">CCCD:</span> {result.cccd}
                    </td>
                    <td className="px-6 py-4 font-medium">{result.courseName}</td>
                    <td className="px-6 py-4 text-error font-medium">{result.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
