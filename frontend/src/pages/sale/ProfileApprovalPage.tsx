import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { SecureImageViewer } from '@/components/profile/SecureImageViewer';
import { ProfileApprovalForm } from '@/components/profile/ProfileApprovalForm';
import { learnerProfileService } from '@/services';
import { profileManagementService } from '@/services/profileManagement.service';
import { useToast } from '@/hooks';
import { useAuthStore } from '@/store';
import type { LearnerProfileResponse } from '@/types';

export default function ProfileApprovalPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { currentActiveRole } = useAuthStore();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const viewOnly = location.state?.viewOnly || searchParams.get('viewOnly') === 'true';
  
  const [profile, setProfile] = useState<LearnerProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    
    const fetchProfile = async () => {
      try {
        const data = await learnerProfileService.getProfile(Number(id));
        setProfile(data);
      } catch (err: any) {
        error('Lỗi tải hồ sơ', err?.response?.data?.message || 'Không thể tải thông tin hồ sơ.');
        if (currentActiveRole === 'MANAGER' || currentActiveRole === 'OWNER') {
          navigate('/manager/profiles');
        } else {
          navigate('/sale/verification');
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchProfile();
  }, [id, navigate, error]);

  const handleApprove = async (data: { tempImageUrl: string, fullName: string, dob: string, cccdNumber: string, address: string }) => {
    if (!profile) return;
    setIsSubmitting(true);
    
    try {
      await learnerProfileService.approveProfile(profile.learnerProfileId, {
        version: profile.version,
        tempImageUrl: data.tempImageUrl,
        fullName: data.fullName,
        dob: data.dob,
        cccdNumber: data.cccdNumber,
        address: data.address
      });
      success('Thành công', 'Hồ sơ đã được phê duyệt hợp lệ.');
      if (currentActiveRole === 'MANAGER' || currentActiveRole === 'OWNER') {
        navigate('/manager/profiles');
      } else {
        navigate('/sale/verification');
      }
    } catch (err: any) {
      if (err?.response?.status === 409) {
        error('Xung đột', 'Hồ sơ đã bị thay đổi bởi người khác. Vui lòng tải lại trang.');
      } else if (err?.response?.status === 422) {
        error('Ảnh không hợp lệ', 'OpenCV từ chối: Nền không phải xanh dương hoặc không nhận diện được 1 khuôn mặt.');
      } else {
        error('Thất bại', err?.response?.data?.message || 'Không thể phê duyệt hồ sơ.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async (reason: string) => {
    if (!profile) return;
    setIsSubmitting(true);
    
    try {
      await learnerProfileService.rejectProfile(profile.learnerProfileId, {
        version: profile.version,
        rejectionReason: reason
      });
      success('Thành công', 'Đã từ chối hồ sơ và gửi thông báo cập nhật.');
      if (currentActiveRole === 'MANAGER' || currentActiveRole === 'OWNER') {
        navigate('/manager/profiles');
      } else {
        navigate('/sale/verification');
      }
    } catch (err: any) {
      error('Thất bại', err?.response?.data?.message || 'Không thể từ chối hồ sơ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async (reason: string) => {
    if (!profile) return;
    setIsSubmitting(true);
    
    try {
      await profileManagementService.cancelApproval(profile.learnerProfileId, {
        version: profile.version,
        rejectionReason: reason
      });
      success('Thành công', 'Đã hủy hồ sơ thành công.');
      navigate('/manager/profiles');
    } catch (err: any) {
      error('Thất bại', err?.response?.data?.message || 'Không thể hủy hồ sơ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="flex-1 overflow-y-auto bg-background p-margin-mobile md:p-margin-desktop">
      <div className="mb-6 flex justify-between items-end border-b border-gray-100 pb-4">
        <div>
          <h1 className="font-headline-lg text-[24px] font-bold text-[#001d35] mb-2">
            Phê duyệt hồ sơ: {profile.learnerName || 'Nguyễn Văn A'}
          </h1>
          <p className="font-body-md text-[14px] text-gray-500">Ngày nộp: {profile.submittedAt || '24/10/2023'}</p>
        </div>
        <div className="flex gap-2">
          <span className="bg-[#e8f0fe] text-[#1967d2] px-4 py-1.5 rounded-full text-[13px] font-medium border border-[#d2e3fc]">
            Hạng {profile.classType || 'B2'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full mt-6">
        <section className="flex flex-col gap-6 h-full">


          {/* Giấy tờ */}
          <div className="bg-white rounded-xl border border-[#e0e0e0] p-6 shadow-sm flex-1">
            <div className="flex justify-between items-center border-b border-[#e0e0e0] pb-3">
              <h2 className="font-title-lg text-[18px] font-semibold text-[#001d35]">Giấy tờ đính kèm</h2>
              {profile.medicalExamDate && (
                <span className="text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                  Ngày KSK: {profile.medicalExamDate}
                </span>
              )}
            </div>
            {profile.gplxImage ? (
              <div className="mt-4 flex flex-col gap-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <SecureImageViewer 
                    title="CCCD Mặt trước" 
                    src={profile.cccdFrontImage} 
                    alt="CCCD Mặt trước" 
                  />
                  <SecureImageViewer 
                    title="CCCD Mặt sau" 
                    src={profile.cccdBackImage} 
                    alt="CCCD Mặt sau" 
                  />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <SecureImageViewer 
                    title="VNeID" 
                    src={profile.vneidImage} 
                    alt="VNeID" 
                    orientation="vertical"
                  />
                  <SecureImageViewer 
                    title="GPLX Ô tô (Đã có)" 
                    src={profile.gplxImage} 
                    alt="GPLX Ô tô" 
                    orientation="vertical"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                <div className="flex flex-col gap-4">
                  <SecureImageViewer 
                    title="VNeID" 
                    src={profile.vneidImage} 
                    alt="VNeID" 
                    orientation="vertical"
                  />
                </div>
                <div className="flex flex-col gap-4">
                  <SecureImageViewer 
                    title="CCCD Mặt trước" 
                    src={profile.cccdFrontImage} 
                    alt="CCCD Mặt trước" 
                  />
                  <SecureImageViewer 
                    title="CCCD Mặt sau" 
                    src={profile.cccdBackImage} 
                    alt="CCCD Mặt sau" 
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-lg h-full">
          <ProfileApprovalForm 
            profileId={profile.learnerProfileId}
            initialImage={profile.portraitImage}
            initialData={{
              fullName: profile.learnerName || '',
              dob: profile.dob || '',
              cccdNumber: profile.cccdNumber || '',
              address: profile.address || ''
            }}
            onApprove={handleApprove}
            onReject={handleReject}
            onCancel={handleCancel}
            isSubmitting={isSubmitting}
            profileStatus={profile.profileStatus}
            viewOnly={viewOnly}
          />
        </section>
      </div>
    </div>
  );
}
