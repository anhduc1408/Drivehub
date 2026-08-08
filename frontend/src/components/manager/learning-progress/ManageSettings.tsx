import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiEdit2, FiEyeOff, FiPlus, FiSave, FiX } from "react-icons/fi";
import {
  progressSettingSchema,
  ProgressSettingFormValues,
} from "../../../schemas/learningProgress.schema";
import {
  useLearningProgressSettings,
  useCreateProgressSetting,
  useUpdateProgressSetting,
  useHideProgressSetting,
} from "../../../hooks/useLearningProgress";
import { ProgressSettingResponse } from "../../../types";

export default function ManageSettings() {
  const { data: settings, isLoading } = useLearningProgressSettings();
  const createMutation = useCreateProgressSetting();
  const updateMutation = useUpdateProgressSetting();
  const hideMutation = useHideProgressSetting();

  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProgressSettingFormValues>({
    resolver: zodResolver(progressSettingSchema),
  });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    formState: { errors: errorsEdit },
  } = useForm<ProgressSettingFormValues>({
    resolver: zodResolver(progressSettingSchema),
  });

  const onAddSetting = (data: ProgressSettingFormValues) => {
    createMutation.mutate(data, {
      onSuccess: () => {
        setIsCreating(false);
        reset();
      },
    });
  };

  const onUpdateSetting = (id: number, data: ProgressSettingFormValues) => {
    updateMutation.mutate(
      { id, data },
      {
        onSuccess: () => {
          setEditingId(null);
          resetEdit();
        },
      }
    );
  };

  const onHideSetting = (id: number) => {
    if (window.confirm("Bạn có chắc chắn muốn ẩn tiến trình này không?")) {
      hideMutation.mutate(id);
    }
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-on-surface">Cấu hình tiến độ học</h2>
        <button
          onClick={() => setIsCreating(true)}
          className="flex items-center space-x-2 bg-primary text-on-primary px-4 py-2 rounded-xl hover:bg-primary/90 transition-colors"
        >
          <FiPlus />
          <span>Tạo mới</span>
        </button>
      </div>

      {isCreating && (
        <form
          onSubmit={handleSubmit(onAddSetting)}
          className="bg-surface p-4 rounded-xl shadow-md border border-outline/20"
        >
          <div className="flex gap-4 items-start">
            <div className="flex-1">
              <input
                {...register("name")}
                placeholder="Nhập tên tiến trình mới..."
                className="w-full px-4 py-2 bg-surface-variant/50 border border-outline/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              {errors.name && (
                <p className="text-error text-sm mt-1">{errors.name.message}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="flex items-center space-x-2 bg-primary text-on-primary px-4 py-2 rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                <FiSave />
                <span>Lưu</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  reset();
                }}
                className="flex items-center space-x-2 bg-surface-variant text-on-surface-variant px-4 py-2 rounded-xl hover:bg-surface-variant/80 transition-colors"
              >
                <FiX />
                <span>Hủy</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-surface rounded-xl shadow-md border border-outline/20 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-surface-variant/30 text-on-surface-variant">
            <tr>
              <th className="px-6 py-4 font-medium">ID</th>
              <th className="px-6 py-4 font-medium">Tên tiến trình</th>
              <th className="px-6 py-4 font-medium">Trạng thái</th>
              <th className="px-6 py-4 font-medium text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline/10">
            {settings?.map((setting: ProgressSettingResponse) => (
              <tr
                key={setting.progressSettingId}
                className={`transition-colors hover:bg-surface-variant/10 ${
                  !setting.isActive ? "opacity-50 grayscale bg-surface-variant/5" : ""
                }`}
              >
                <td className="px-6 py-4">{setting.progressSettingId}</td>
                <td className="px-6 py-4">
                  {editingId === setting.progressSettingId ? (
                    <form
                      onSubmit={handleEditSubmit((data) =>
                        onUpdateSetting(setting.progressSettingId, data)
                      )}
                      className="flex flex-col gap-1"
                    >
                      <input
                        {...registerEdit("name")}
                        className="w-full px-3 py-1 bg-surface-variant/50 border border-outline/50 rounded focus:outline-none focus:ring-2 focus:ring-primary/50"
                        autoFocus
                      />
                      {errorsEdit.name && (
                        <p className="text-error text-xs">{errorsEdit.name.message}</p>
                      )}
                      <button type="submit" className="hidden" />
                    </form>
                  ) : (
                    <span className="text-on-surface">{setting.name}</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      setting.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {setting.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-2">
                    {editingId === setting.progressSettingId ? (
                      <>
                        <button
                          onClick={handleEditSubmit((data) =>
                            onUpdateSetting(setting.progressSettingId, data)
                          )}
                          className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors"
                          title="Lưu"
                        >
                          <FiSave />
                        </button>
                        <button
                          onClick={() => {
                            setEditingId(null);
                            resetEdit();
                          }}
                          className="p-2 text-on-surface-variant hover:bg-surface-variant/20 rounded-xl transition-colors"
                          title="Hủy"
                        >
                          <FiX />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(setting.progressSettingId);
                            resetEdit({ name: setting.name });
                          }}
                          className="p-2 text-secondary hover:bg-secondary/10 rounded-xl transition-colors"
                          title="Sửa"
                          disabled={!setting.isActive}
                        >
                          <FiEdit2 />
                        </button>
                        {setting.isActive && (
                          <button
                            onClick={() => onHideSetting(setting.progressSettingId)}
                            className="p-2 text-error hover:bg-error/10 rounded-xl transition-colors"
                            title="Ẩn"
                          >
                            <FiEyeOff />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {settings?.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                  Chưa có cấu hình tiến trình nào
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
