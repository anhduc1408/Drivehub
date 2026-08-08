import { useState } from "react";
import ManageSettings from "../../components/manager/learning-progress/ManageSettings";
import UpdateProgressManual from "../../components/manager/learning-progress/UpdateProgressManual";
import UpdateProgressBulk from "../../components/manager/learning-progress/UpdateProgressBulk";

export default function TrainingProgress() {
  const [activeTab, setActiveTab] = useState<"settings" | "manual" | "bulk">("settings");

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-on-surface mb-2">Quản lý Tiến độ học tập</h1>
        <p className="text-on-surface-variant">Cấu hình loại tiến độ và cập nhật tiến trình học cho học viên.</p>
      </div>

      <div className="flex space-x-1 border-b border-outline/20 mb-6">
        <button
          onClick={() => setActiveTab("settings")}
          className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
            activeTab === "settings"
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/10"
          }`}
        >
          Cấu hình Tiến trình
        </button>
        <button
          onClick={() => setActiveTab("manual")}
          className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
            activeTab === "manual"
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/10"
          }`}
        >
          Cập nhật Thủ công (CCCD)
        </button>
        <button
          onClick={() => setActiveTab("bulk")}
          className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
            activeTab === "bulk"
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/10"
          }`}
        >
          Nhập từ file Excel
        </button>
      </div>

      <div className="min-h-[500px]">
        {activeTab === "settings" && <ManageSettings />}
        {activeTab === "manual" && <UpdateProgressManual />}
        {activeTab === "bulk" && <UpdateProgressBulk />}
      </div>
    </div>
  );
}
