import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { enrollmentService } from '../../services/enrollment.service';
import { PROFILE_STATUS_LABELS, EnrollmentResponse } from '../../types/enrollment';
import { Upload, Loader2, Camera, CalendarDays, Eye, Info, AlertCircle, Calendar, Edit3 } from 'lucide-react';

export default function LearnerProfile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedMedicalId, setSelectedMedicalId] = useState<number | null>(null);
  const [medicalDate, setMedicalDate] = useState<string>('');

  const { data: enrollments, isLoading, isError } = useQuery({
    queryKey: ['myEnrollments'],
    queryFn: enrollmentService.getMyEnrollment,
  });

  const updateMedicalMutation = useMutation({
    mutationFn: ({ id, date }: { id: number; date: string }) => enrollmentService.updateMedicalExamDate(id, date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myEnrollments'] });
      setSelectedMedicalId(null);
      setMedicalDate('');
    },
  });

  const handleUpdateMedical = () => {
    if (selectedMedicalId && medicalDate) {
      updateMedicalMutation.mutate({ id: selectedMedicalId, date: medicalDate });
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 min-h-screen animate-pulse">
        <div className="h-10 w-48 bg-gray-200 rounded mb-2"></div>
        <div className="h-6 w-72 bg-gray-200 rounded mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-gray-200 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 md:p-8 flex flex-col items-center justify-center min-h-[60vh]">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Đã xảy ra lỗi</h2>
        <p className="text-gray-600 mb-6">Không thể tải dữ liệu hồ sơ. Vui lòng thử lại sau.</p>
        <button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ['myEnrollments'] })}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full font-medium"
        >
          Tải lại trang
        </button>
      </div>
    );
  }

  const getProgress = (e: EnrollmentResponse) => {
    const isMoto = e.classType === 'A1' || e.classType === 'A';
    
    let totalImages = 3; // CCCD mặt trước, CCCD mặt sau, VNeID
    if (isMoto && e.requestTheoryExemption) {
      totalImages = 4; // Cần thêm GPLX
    }

    let uploadedImages = 0;
    if (e.hasCccdFront) uploadedImages++;
    if (e.hasCccdBack) uploadedImages++;
    if (e.hasVneid) uploadedImages++;
    if (isMoto && e.requestTheoryExemption && e.hasGplx) {
      uploadedImages++;
    }

    if (e.profileStatus !== 'DRAFTING' && e.profileStatus !== 'REJECTED') {
       uploadedImages = totalImages; 
    }

    const percentage = (uploadedImages / totalImages) * 100;
    
    return { current: uploadedImages, total: totalImages, percentage };
  };

  const getActionProps = (e: EnrollmentResponse) => {
    const isMoto = e.classType === 'A1' || e.classType === 'A';
    const status = e.profileStatus;

    if (status === 'DRAFTING') {
      return { label: 'Hoàn thiện hồ sơ', icon: Upload, colorClass: 'bg-gray-900 text-white hover:bg-gray-800', action: 'UPLOAD', disabled: false };
    }
    if (status === 'PENDING_SALE_REVIEW') {
      return { label: 'Đang xử lý...', icon: Loader2, colorClass: 'bg-blue-50 text-blue-700 cursor-not-allowed', action: 'NONE', disabled: true, spin: true };
    }
    if (status === 'REJECTED') {
      if (e.medicalStatus === 'MEDICAL_EXPIRED') {
        return { label: 'Cập nhật hồ sơ', icon: Edit3, colorClass: 'bg-red-600 text-white hover:bg-red-700', action: 'UPLOAD', disabled: false };
      }
      return { label: 'Chụp lại ảnh lỗi', icon: Camera, colorClass: 'bg-red-600 text-white hover:bg-red-700', action: 'UPLOAD', disabled: false };
    }
    if (status === 'APPROVED_IDENTITY' && isMoto && (e.medicalStatus === 'MEDICAL_MISSING' || e.medicalStatus === 'MEDICAL_EXPIRED' || !e.medicalStatus)) {
      return { label: 'Bổ sung Ngày khám', icon: CalendarDays, colorClass: 'bg-yellow-500 text-white hover:bg-yellow-600', action: 'MEDICAL', disabled: false };
    }
    if (status === 'APPROVED_IDENTITY') {
      return { label: 'Xem hồ sơ', icon: Eye, colorClass: 'bg-transparent border border-gray-900 text-gray-900 hover:bg-gray-50', action: 'VIEW', disabled: false };
    }
    
    return { label: 'Xem chi tiết', icon: Info, colorClass: 'bg-gray-900 text-white hover:bg-gray-800', action: 'VIEW', disabled: false };
  };

  const handleActionClick = (e: EnrollmentResponse) => {
    const props = getActionProps(e);
    if (props.disabled) return;

    if (props.action === 'UPLOAD' || props.action === 'VIEW') {
      navigate('/learner/enrollment', { state: { category: e.classType } });
    } else if (props.action === 'MEDICAL') {
      setSelectedMedicalId(e.enrollmentId || null);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-50 text-gray-900">
      <header className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
          Hồ sơ của tôi
        </h1>
        <p className="text-gray-600 text-base">
          Theo dõi tiến độ hoàn thiện hồ sơ và lịch học của bạn.
        </p>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {enrollments?.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500">
            Bạn chưa đăng ký khóa học nào.
          </div>
        )}
        
        {enrollments?.map(enrollment => {
          const progress = getProgress(enrollment);
          const action = getActionProps(enrollment);
          const badge = PROFILE_STATUS_LABELS[enrollment.profileStatus] || { label: enrollment.profileStatus, color: 'gray' };
          
          let badgeColorClass = 'bg-gray-100 text-gray-700';
          if (badge.color === 'yellow') badgeColorClass = 'bg-yellow-100 text-yellow-800';
          if (badge.color === 'green') badgeColorClass = 'bg-green-100 text-green-800';
          if (badge.color === 'blue') badgeColorClass = 'bg-blue-100 text-blue-800';
          if (badge.color === 'red') badgeColorClass = 'bg-red-100 text-red-800';

          const isMoto = enrollment.classType === 'A1' || enrollment.classType === 'A';
          const isRejected = enrollment.profileStatus === 'REJECTED';
          
          const Icon = action.icon;

          return (
            <article key={enrollment.enrollmentId} className={`bg-white rounded-xl border ${isRejected ? 'border-red-400' : 'border-gray-200'} p-5 flex flex-col gap-4 shadow-sm`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-1">
                    Khóa học lái xe {enrollment.classType} - {enrollment.courseName}
                  </h2>
                  <p className="text-sm font-medium text-gray-500 flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Ngày đăng ký: {enrollment.createdAt ? new Date(enrollment.createdAt).toLocaleDateString('vi-VN') : '---'}
                  </p>
                </div>
                <span className={`${badgeColorClass} text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap`}>
                  {badge.label}
                </span>
              </div>

              <div className="mb-2">
                <div className="flex justify-between text-sm font-medium text-gray-600 mb-1.5">
                  <span>Tiến độ tải ảnh ({isMoto ? 'Xe máy' : 'Ô tô'})</span>
                  <span>{progress.current}/{progress.total} Ảnh</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${enrollment.profileStatus === 'REJECTED' ? 'bg-red-500' : (enrollment.profileStatus === 'DRAFTING' ? 'bg-blue-400' : 'bg-blue-600')}`}
                    style={{ width: `${progress.percentage}%` }}
                  ></div>
                </div>
              </div>

              {enrollment.profileStatus === 'REJECTED' && (
                 <div className="mb-2 bg-red-50 rounded-lg p-3 border border-red-200">
                    <p className="text-sm font-medium text-red-800 flex items-start gap-1.5">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>Lý do từ chối: {enrollment.rejectionReason || (enrollment.imageQualityFlag === '@LOW_QUALITY' ? 'Ảnh chất lượng thấp hoặc bị mờ. Vui lòng chụp lại.' : 'Hồ sơ có sai sót, vui lòng cập nhật lại.')}</span>
                    </p>
                 </div>
              )}



              <div className="mt-auto pt-2">
                <button 
                  onClick={() => handleActionClick(enrollment)}
                  disabled={action.disabled}
                  className={`w-full font-medium text-sm py-2 px-4 rounded-lg transition-colors h-10 flex items-center justify-center gap-2 ${action.colorClass}`}
                >
                  <Icon className={`w-4 h-4 ${action.spin ? 'animate-spin' : ''}`} />
                  {action.label}
                </button>
              </div>
            </article>
          );
        })}
      </main>

      {/* Medical Modal */}
      {selectedMedicalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Bổ sung Ngày khám sức khỏe</h3>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Ngày khám (Ghi trên giấy KSK)</label>
              <input 
                type="date" 
                value={medicalDate}
                onChange={(e) => setMedicalDate(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setSelectedMedicalId(null)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
              >
                Hủy
              </button>
              <button 
                onClick={handleUpdateMedical}
                disabled={!medicalDate || updateMedicalMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {updateMedicalMutation.isPending ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
