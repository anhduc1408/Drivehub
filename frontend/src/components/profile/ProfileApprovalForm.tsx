import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { XCircle, CheckCircle, Wand2 } from 'lucide-react';
import { PortraitUploader } from './PortraitUploader';
import { RejectProfileModal } from './RejectProfileModal';
import { useToastStore } from '@/store';
import { learnerProfileService } from '@/services';
import type { ProfileApproveRequest } from '@/types/learnerProfile';

const approvalSchema = z.object({
  fullName: z.string().min(1, "Họ và tên không được để trống"),
  dob: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Ngày sinh phải có định dạng dd/MM/yyyy"),
  cccdNumber: z.string().regex(/^\d{12}$/, "Số CCCD phải gồm 12 chữ số"),
  address: z.string().min(1, "Nơi thường trú không được để trống"),
  confirmDocuments: z.boolean().refine(val => val === true, {
    message: "Bạn phải xác nhận tính hợp lệ của giấy tờ"
  })
});

type ApprovalFormValues = z.infer<typeof approvalSchema>;

interface ProfileApprovalFormProps {
  profileId: number;
  initialImage?: string | null;
  initialData?: {
    fullName: string;
    dob: string;
    cccdNumber: string;
    address: string;
  };
  onApprove: (data: { tempImageUrl: string, fullName: string, dob: string, cccdNumber: string, address: string }) => void;
  onReject: (reason: string) => void;
  onCancel?: (reason: string) => void;
  isSubmitting?: boolean;
  profileStatus?: string;
  viewOnly?: boolean;
}

export function ProfileApprovalForm({ profileId, initialImage, initialData, onApprove, onReject, onCancel, isSubmitting, profileStatus, viewOnly }: ProfileApprovalFormProps) {
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [tempImage, setTempImage] = useState<File | null>(null);
  const [localPortraitImage, setLocalPortraitImage] = useState<string | null>(initialImage || null);
  const [isExtracting, setIsExtracting] = useState(false);

  const { register, handleSubmit, setValue, reset, formState: { errors, isValid } } = useForm<ApprovalFormValues>({
    resolver: zodResolver(approvalSchema),
    mode: 'onChange',
    defaultValues: {
      fullName: initialData?.fullName || '',
      dob: initialData?.dob || '',
      cccdNumber: initialData?.cccdNumber || '',
      address: initialData?.address || ''
    }
  });

  const extractionAttemptedRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (initialData) {
      // Only reset when profileId changes to avoid overwriting form data 
      // when parent re-renders
      reset({
        ...initialData,
        confirmDocuments: false
      });
      
      // Auto extract if CCCD is missing, but ONLY ONCE per profileId
      if (!initialData.cccdNumber && profileId && extractionAttemptedRef.current !== profileId) {
        extractionAttemptedRef.current = profileId;
        handleExtractVneid();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const { success, error: toastError } = useToastStore();

  const handleExtractVneid = async () => {
    setIsExtracting(true);
    try {
      const data = await learnerProfileService.extractVneidInfo(profileId);
      if (data) {
        if (data.fullName) setValue('fullName', data.fullName, { shouldValidate: true });
        if (data.dob) setValue('dob', data.dob, { shouldValidate: true });
        if (data.cccdNumber) setValue('cccdNumber', data.cccdNumber, { shouldValidate: true });
        if (data.address) setValue('address', data.address, { shouldValidate: true });
        success('Thành công', 'Đã trích xuất thông tin từ VNeID. Vui lòng kiểm tra lại.');
      }
    } catch (err) {
      toastError('Lỗi', 'Không thể trích xuất VNeID, vui lòng nhập thủ công.');
    } finally {
      setIsExtracting(false);
    }
  };

  const onSubmit = (data: ApprovalFormValues) => {
    if (!tempImage && !localPortraitImage) {
      alert("Vui lòng tải ảnh chân dung");
      return;
    }
    
    if (tempImage) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onApprove({
          tempImageUrl: reader.result as string,
          fullName: data.fullName,
          dob: data.dob,
          cccdNumber: data.cccdNumber,
          address: data.address
        });
      };
      reader.readAsDataURL(tempImage);
    } else {
      // If no new image but we have local portrait image
      onApprove({
        tempImageUrl: localPortraitImage as string,
        fullName: data.fullName,
        dob: data.dob,
        cccdNumber: data.cccdNumber,
        address: data.address
      });
    }
  };

  const handleImageSelected = async (file: File) => {
    setTempImage(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          await learnerProfileService.updatePortrait(profileId, base64);
          setLocalPortraitImage(base64);
          success('Thành công', 'Đã lưu ảnh chân dung thành công!');
        } catch (err) {
          console.error("Failed to auto-save portrait", err);
          toastError('Lỗi', 'Lỗi khi lưu ảnh chân dung, vui lòng thử lại.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex-1 bg-white rounded-xl border border-[#e0e0e0] p-6 shadow-sm flex flex-col">
      <div className="flex justify-between items-center border-b border-[#e0e0e0] pb-3 mb-6">
        <h2 className="font-title-lg text-[18px] font-semibold text-[#001d35]">
          Xử lý Hình ảnh & Yêu cầu
        </h2>
        {!viewOnly && (
          <button
            type="button"
            onClick={handleExtractVneid}
            disabled={isExtracting}
            className="flex items-center gap-2 px-4 py-2 bg-[#e8f0fe] text-[#1967d2] text-sm font-medium rounded-lg hover:bg-[#d2e3fc] transition-colors disabled:opacity-50"
          >
            <Wand2 size={16} />
            {isExtracting ? 'Đang đọc thông tin...' : 'Trích xuất VNeID'}
          </button>
        )}
      </div>
      
      <PortraitUploader 
        onImageSelected={handleImageSelected} 
        initialImage={localPortraitImage}
      />

      <form className="space-y-4 mb-auto mt-6" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
            <input
              type="text"
              {...register('fullName')}
              disabled={viewOnly}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1967d2] outline-none ${errors.fullName ? 'border-red-500' : 'border-gray-300'} ${viewOnly ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              placeholder="VD: NGUYEN VAN A"
            />
            {errors.fullName && <p className="text-[#d32f2f] text-xs mt-1">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày sinh</label>
            <input
              type="text"
              {...register('dob')}
              disabled={viewOnly}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1967d2] outline-none ${errors.dob ? 'border-red-500' : 'border-gray-300'} ${viewOnly ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              placeholder="ngày/tháng/năm"
            />
            {errors.dob && <p className="text-[#d32f2f] text-xs mt-1">{errors.dob.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số CCCD</label>
            <input
              type="text"
              {...register('cccdNumber')}
              disabled={viewOnly}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1967d2] outline-none ${errors.cccdNumber ? 'border-red-500' : 'border-gray-300'} ${viewOnly ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              placeholder="12 chữ số"
            />
            {errors.cccdNumber && <p className="text-[#d32f2f] text-xs mt-1">{errors.cccdNumber.message}</p>}
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Nơi thường trú</label>
            <input
              type="text"
              {...register('address')}
              disabled={viewOnly}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1967d2] outline-none ${errors.address ? 'border-red-500' : 'border-gray-300'} ${viewOnly ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              placeholder="Địa chỉ thường trú"
            />
            {errors.address && <p className="text-[#d32f2f] text-xs mt-1">{errors.address.message}</p>}
          </div>
        </div>

        <label className="flex items-start gap-3 p-4 border border-[#e0e0e0] rounded-lg hover:bg-gray-50 transition-colors cursor-pointer mt-4">
          <input 
            type="checkbox" 
            {...register('confirmDocuments')}
            disabled={viewOnly}
            className={`mt-1 w-4 h-4 text-[#1967d2] bg-white border-gray-300 rounded focus:ring-[#1967d2] focus:ring-2 ${viewOnly ? 'cursor-not-allowed opacity-50' : ''}`} 
          />
          <div>
            <span className="font-label-md text-[14px] font-medium text-[#001d35] block">Xác nhận tính hợp lệ của giấy tờ</span>
            <span className="font-body-md text-[13px] text-[#6b7280]">Ảnh chụp rõ nét, không có dấu hiệu chỉnh sửa giả mạo, thông tin khớp với form đăng ký.</span>
          </div>
        </label>
        {errors.confirmDocuments && <p className="text-[#d32f2f] text-xs">{errors.confirmDocuments.message}</p>}

        <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-[#e0e0e0]">
          {profileStatus === 'APPROVED_IDENTITY' ? (
            <button 
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="h-10 px-6 bg-white border border-red-500 text-red-600 text-[14px] font-medium rounded-full hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <XCircle className="w-[18px] h-[18px]" />
              Hủy hồ sơ
            </button>
          ) : !viewOnly && (
            <>
              <button 
                type="button"
                onClick={() => setRejectModalOpen(true)}
                className="h-10 px-6 bg-white border border-[#6b7280] text-[#4a4a4a] text-[14px] font-medium rounded-full hover:bg-gray-50 transition-colors flex items-center gap-2"
              >
                <XCircle className="w-[18px] h-[18px]" />
                Từ chối hồ sơ
              </button>
              <button 
                type="submit"
                disabled={!isValid || (!tempImage && !localPortraitImage) || isSubmitting}
                className="h-10 px-8 bg-[#1967d2] text-white text-[14px] font-medium rounded-full hover:bg-[#1967d2]/90 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle className="w-[18px] h-[18px]" />
                Phê duyệt
              </button>
            </>
          )}
        </div>
      </form>

      <RejectProfileModal 
        isOpen={rejectModalOpen} 
        onClose={() => setRejectModalOpen(false)} 
        onSubmit={(reason) => {
          setRejectModalOpen(false);
          onReject(reason);
        }}
        isSubmitting={isSubmitting}
      />

      <RejectProfileModal 
        isOpen={cancelModalOpen} 
        onClose={() => setCancelModalOpen(false)} 
        onSubmit={(reason) => {
          setCancelModalOpen(false);
          if (onCancel) onCancel(reason);
        }}
        isSubmitting={isSubmitting}
        mode="cancel"
      />
    </div>
  );
}
