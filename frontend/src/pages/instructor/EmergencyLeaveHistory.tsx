import React, { useState } from 'react';
import {
  AlertTriangle, Calendar, Clock, User, FileImage,
  CheckCircle, XCircle, ChevronDown, ChevronUp, ExternalLink,
  ClipboardList, SearchX, Loader2
} from 'lucide-react';
import { useGetEmergencyLeaveHistory } from '@/hooks/useBookings';
import { EmergencyLeaveRecord } from '@/services/booking.service';

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  return `${weekdays[date.getDay()]}, ${d}/${m}/${y}`;
}

function formatDateTime(dt: string) {
  if (!dt) return '';
  const d = new Date(dt);
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function RecordCard({ record }: { record: EmergencyLeaveRecord }) {
  const [expanded, setExpanded] = useState(false);
  const hasLearner = record.affectedLearnerCount > 0;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Header row */}
      <div className="flex items-start gap-4 p-5">
        {/* Icon */}
        <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5 text-rose-600" />
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {/* Date */}
            <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              <Calendar className="w-4 h-4 text-gray-400" />
              {formatDate(record.leaveDate)}
            </div>
            {/* Slot */}
            <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
              <Clock className="w-3.5 h-3.5" />
              {record.timeSlotLabel}
            </div>
            {/* Affected badge */}
            {hasLearner ? (
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                <XCircle className="w-3 h-3" />
                Hủy ca của {record.affectedLearnerName || 'học viên'}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
                <CheckCircle className="w-3 h-3" />
                Ca trống
              </span>
            )}
          </div>

          {/* Reason preview */}
          <p className={`text-sm text-gray-600 leading-relaxed ${!expanded ? 'line-clamp-2' : ''}`}>
            {record.reason}
          </p>
        </div>

        {/* Expand button */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0 mt-0.5"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-4 space-y-3">
          {/* Learner info */}
          {hasLearner && (
            <div className="flex items-center gap-2 text-sm">
              <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <span className="text-gray-500">Học viên bị ảnh hưởng:</span>
              <span className="font-semibold text-gray-800">{record.affectedLearnerName}</span>
            </div>
          )}

          {/* Full reason */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Lý do đầy đủ</p>
            <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {record.reason}
            </div>
          </div>

          {/* Evidence */}
          {record.evidenceUrl && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">File minh chứng</p>
              <a
                href={record.evidenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-blue-600 hover:bg-blue-50 hover:border-blue-300 transition-colors font-medium"
              >
                <FileImage className="w-4 h-4" />
                Xem ảnh minh chứng
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {/* Inline image preview */}
              <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 max-w-xs">
                <img
                  src={record.evidenceUrl}
                  alt="Minh chứng"
                  className="w-full object-cover max-h-48"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
            </div>
          )}

          {/* Created time */}
          <p className="text-xs text-gray-400 pt-1">
            Đã nộp lúc: {formatDateTime(record.createdAt)}
          </p>
        </div>
      )}
    </div>
  );
}

export default function EmergencyLeaveHistory() {
  const { data: records = [], isLoading, isError } = useGetEmergencyLeaveHistory();
  const [searchText, setSearchText] = useState('');

  const filtered = records.filter((r) =>
    r.reason.toLowerCase().includes(searchText.toLowerCase()) ||
    r.leaveDate.includes(searchText) ||
    (r.affectedLearnerName ?? '').toLowerCase().includes(searchText.toLowerCase())
  );

  const totalAffected = records.filter(r => r.affectedLearnerCount > 0).length;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-rose-600" />
          Lịch sử nghỉ khẩn cấp
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Danh sách các đơn báo bận khẩn cấp bạn đã nộp
        </p>
      </div>

      {/* Stats */}
      {records.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{records.length}</p>
            <p className="text-xs text-gray-500 mt-1">Tổng đơn</p>
          </div>
          <div className="bg-white border border-amber-200 rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{totalAffected}</p>
            <p className="text-xs text-gray-500 mt-1">Có học viên bị ảnh hưởng</p>
          </div>
          <div className="bg-white border border-blue-200 rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{records.length - totalAffected}</p>
            <p className="text-xs text-gray-500 mt-1">Ca trống</p>
          </div>
        </div>
      )}

      {/* Search */}
      {records.length > 0 && (
        <div className="relative">
          <input
            type="text"
            placeholder="Tìm kiếm theo lý do, ngày, tên học viên..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 transition-all bg-white"
          />
          <svg className="absolute left-3 top-3 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center py-20 text-gray-400">
          <Loader2 className="w-8 h-8 animate-spin mb-3" />
          <p className="text-sm">Đang tải lịch sử...</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center py-20 text-red-400">
          <XCircle className="w-10 h-10 mb-3" />
          <p className="font-semibold">Không thể tải dữ liệu</p>
          <p className="text-sm text-gray-400 mt-1">Vui lòng thử lại sau</p>
        </div>
      ) : records.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-gray-300">
          <SearchX className="w-14 h-14 mb-4" />
          <p className="text-lg font-semibold text-gray-400">Chưa có đơn nghỉ khẩn cấp nào</p>
          <p className="text-sm text-gray-400 mt-1">
            Các đơn báo bận khẩn cấp sẽ xuất hiện ở đây sau khi bạn nộp
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-gray-300">
          <SearchX className="w-10 h-10 mb-3" />
          <p className="text-gray-400 font-medium">Không tìm thấy kết quả</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((record) => (
            <RecordCard key={record.id} record={record} />
          ))}
        </div>
      )}
    </div>
  );
}
