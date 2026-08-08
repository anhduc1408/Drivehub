import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiX, FiCheckCircle, FiXCircle } from "react-icons/fi";
import {
  manualProgressSchema,
  ManualProgressFormValues,
} from "../../../schemas/learningProgress.schema";
import {
  useActiveLearningProgressSettings,
  useUpdateManualProgress,
} from "../../../hooks/useLearningProgress";
import { useCourses } from "../../../hooks/useCourse";
import { LearnerProgressResultResponse } from "../../../types";
import { useToastStore } from "../../../store";

export default function UpdateProgressManual() {
  const { data: settings } = useActiveLearningProgressSettings();
  const { data: coursesData } = useCourses({ size: 100 });
  const updateMutation = useUpdateManualProgress();
  const { success, error } = useToastStore();

  const [cccdInput, setCccdInput] = useState("");
  const [cccdList, setCccdList] = useState<string[]>([]);
  const [results, setResults] = useState<LearnerProgressResultResponse[] | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ManualProgressFormValues>({
    resolver: zodResolver(manualProgressSchema),
    defaultValues: {
      courseIds: [],
    },
  });

  const handleAddCccd = () => {
    const trimmed = cccdInput.trim();
    
    if (!trimmed) {
      error("Lỗi", "Vui lòng nhập số CCCD");
      return;
    }

    const cccdRegex = /^\d{12}$/;
    if (!cccdRegex.test(trimmed)) {
      error("Lỗi", "Số CCCD phải bao gồm đúng 12 chữ số");
      return;
    }

    if (cccdList.includes(trimmed)) {
      error("Lỗi", "Số CCCD này đã được thêm");
      return;
    }

    setCccdList([...cccdList, trimmed]);
    setCccdInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddCccd();
    }
  };

  const removeCccd = (cccd: string) => {
    setCccdList(cccdList.filter((c) => c !== cccd));
  };

  const onSubmit = (data: ManualProgressFormValues) => {
    if (cccdList.length === 0) {
      error("Lỗi", "Vui lòng nhập ít nhất một số CCCD");
      return;
    }

    updateMutation.mutate(
      {
        progressSettingId: data.progressSettingId,
        courseIds: data.courseIds,
        cccdList: cccdList,
      },
      {
        onSuccess: (res) => {
          if (res.result && res.result.length > 0) {
            setResults(res.result);
            error("Lỗi", "Có lỗi xảy ra khi cập nhật tiến độ!");
          } else {
            success("Thành công", "Cập nhật tiến độ thành công cho tất cả!");
            setResults(null);
            setCccdList([]);
          }
        },
        onError: (err: any) => {
          error("Lỗi", err.response?.data?.message || "Cập nhật thất bại");
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface p-6 rounded-xl shadow-md border border-outline/20">
        <h2 className="text-xl font-bold text-on-surface mb-6">Cập nhật tiến độ thủ công</h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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

          <div>
            <label className="block text-sm font-medium text-on-surface mb-2">Số CCCD</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={cccdInput}
                onChange={(e) => setCccdInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập số CCCD và nhấn Enter..."
                className="flex-1 px-4 py-2 bg-surface-variant/50 border border-outline/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                onClick={handleAddCccd}
                className="bg-secondary text-on-secondary px-4 py-2 rounded-xl hover:bg-secondary/90 transition-colors"
              >
                Thêm
              </button>
            </div>
            
            {cccdList.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {cccdList.map((cccd) => (
                  <span
                    key={cccd}
                    className="inline-flex items-center gap-1 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium"
                  >
                    {cccd}
                    <button
                      type="button"
                      onClick={() => removeCccd(cccd)}
                      className="hover:text-primary/70 focus:outline-none"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
              </div>
            )}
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
                      className="flex items-center space-x-3 p-3 border border-outline/20 rounded-xl cursor-pointer hover:bg-surface-variant/10 transition-colors"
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

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={updateMutation.isPending || cccdList.length === 0}
              className="bg-primary text-on-primary px-6 py-2 rounded-xl hover:bg-primary/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updateMutation.isPending ? "Đang xử lý..." : "Cập nhật tiến độ"}
            </button>
          </div>
        </form>
      </div>

      {results && results.length > 0 && (
        <div className="bg-surface rounded-xl shadow-md border border-outline/20 overflow-hidden sticky bottom-4">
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
