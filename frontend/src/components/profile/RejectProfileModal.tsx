import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { X } from 'lucide-react';

const rejectSchema = z.object({
  primaryReason: z.string().min(1, 'Vui lòng chọn lý do chính'),
  details: z.string().optional()
});

type RejectFormValues = z.infer<typeof rejectSchema>;

interface RejectProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  isSubmitting?: boolean;
  mode?: 'reject' | 'cancel';
}

export function RejectProfileModal({ isOpen, onClose, onSubmit, isSubmitting, mode = 'reject' }: RejectProfileModalProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<RejectFormValues>({
    resolver: zodResolver(rejectSchema)
  });

  if (!isOpen) return null;

  const onFormSubmit = (data: RejectFormValues) => {
    const fullReason = `${data.primaryReason}${data.details ? ` - ${data.details}` : ''}`;
    onSubmit(fullReason);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-on-background/50 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md p-6 m-4 flex flex-col">
        <div className="flex justify-between items-start border-b border-gray-200 pb-4 mb-4">
          <h3 className="font-semibold text-lg text-gray-900">{mode === 'cancel' ? 'Hủy hồ sơ' : 'Từ chối hồ sơ'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:bg-gray-100 rounded-full p-1 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onFormSubmit)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Vui lòng chọn hoặc nhập lý do {mode === 'cancel' ? 'hủy' : 'từ chối'} để thông báo lại cho học viên cập nhật hồ sơ.
            </p>
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-900">Lý do chính</label>
              <select 
                {...register('primaryReason')}
                className="w-full bg-white border border-gray-300 rounded-lg h-10 px-3 text-sm text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-colors"
              >
                <option value="">Chọn lý do...</option>
                <option value="Ảnh CCCD/VNeID không đạt yêu cầu (mờ, nhòe, chói sáng)">Ảnh CCCD/VNeID không đạt yêu cầu (mờ, nhòe, chói sáng)</option>
                <option value="Thiếu thông tin giấy tờ hoặc sai lệch thông tin">Thiếu thông tin giấy tờ hoặc sai lệch thông tin</option>
                <option value="Lý do khác">Lý do khác...</option>
              </select>
              {errors.primaryReason && <p className="text-red-500 text-xs mt-1">{errors.primaryReason.message}</p>}
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-900">Ghi chú chi tiết (Tùy chọn)</label>
              <textarea 
                {...register('details')}
                className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none h-24 transition-colors" 
                placeholder="Nhập ghi chú chi tiết cho học viên..." 
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 mt-6">
            <button 
              type="button" 
              onClick={onClose} 
              className="h-10 px-4 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="h-10 px-6 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50"
            >
              Xác nhận {mode === 'cancel' ? 'Hủy' : 'Từ chối'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
