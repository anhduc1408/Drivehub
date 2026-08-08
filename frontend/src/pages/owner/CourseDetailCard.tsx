import React from 'react';
import type { Course } from '@/types/course';
import { Image as ImageIcon } from 'lucide-react';

interface CourseDetailCardProps {
  course: Course;
  originalCourse?: Course | null;
  title: string;
  className?: string;
}

const DiffField = ({ label, oldValue, newValue, format, isHtml = false }: any) => {
  const isChanged = oldValue !== newValue && oldValue !== undefined;
  
  if (isHtml) {
    return (
      <div>
        <label className="text-xs font-semibold text-on-surface-variant uppercase">{label}</label>
        {isChanged && (
          <div className="text-xs font-medium text-orange-600 mb-2">Đã thay đổi nội dung</div>
        )}
        <div 
          className={`mt-1 text-sm text-gray-700 bg-surface p-4 rounded border prose max-w-none ${isChanged ? 'border-orange-300 bg-orange-50/30' : 'border-gray-200'}`} 
          dangerouslySetInnerHTML={{ __html: newValue || '<i>Chưa có nội dung chi tiết.</i>' }} 
        />
      </div>
    );
  }

  const displayOld = format ? format(oldValue) : oldValue;
  const displayNew = format ? format(newValue) : newValue;

  return (
    <div>
      <label className="text-xs font-semibold text-on-surface-variant uppercase">{label}</label>
      <div className="mt-1">
        {isChanged ? (
          <div className="flex flex-col gap-1">
            <span className="text-sm text-disabled line-through bg-background px-1 py-0.5 rounded w-fit">{displayOld || <i>(Trống)</i>}</span>
            <span className="text-sm font-medium text-green-700 bg-green-50 px-1 py-0.5 rounded border border-green-200 w-fit">{displayNew || <i>(Trống)</i>}</span>
          </div>
        ) : (
          <span className="text-sm text-on-surface font-medium block mt-1">{displayNew || <i>(Trống)</i>}</span>
        )}
      </div>
    </div>
  );
};

export const CourseDetailCard = ({ course, originalCourse, title, className = '' }: CourseDetailCardProps) => {
  const isUpdate = !!originalCourse;
  
  const formatCurrency = (val: any) => val ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val) : '';

  return (
    <div className={`rounded-xl border p-5 relative overflow-hidden bg-surface border-gray-200 shadow-md ${className}`}>
      <h3 className="text-lg font-semibold border-b pb-2 mb-4 border-gray-200 text-on-surface flex justify-between items-center">
        {title}
        {isUpdate && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded font-medium">Đang so sánh thay đổi</span>}
      </h3>
      
      {course.deactivationReason && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md">
          <h4 className="text-sm font-semibold text-red-800 mb-1">Lý do yêu cầu ngừng hoạt động:</h4>
          <p className="text-sm text-red-700 whitespace-pre-wrap">{course.deactivationReason}</p>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-8 mb-4">
        <div className="w-full md:w-5/12 lg:w-1/3 shrink-0">
          <label className="text-xs font-semibold text-on-surface-variant uppercase mb-2 block">Hình ảnh</label>
          <div className="flex flex-col gap-4">
            {isUpdate && originalCourse.image !== course.image && (
              <div className="w-full aspect-video bg-background rounded border border-gray-200 overflow-hidden relative opacity-60">
                <div className="absolute inset-0 flex items-center justify-center bg-black/10 text-white font-bold text-sm z-10 pointer-events-none">ẢNH CŨ</div>
                {originalCourse.image ? (
                  <img src={originalCourse.image} alt="Cũ" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-disabled"><ImageIcon size={32} /></div>
                )}
              </div>
            )}
            <div className={`w-full aspect-video bg-surface rounded border overflow-hidden relative ${isUpdate && originalCourse.image !== course.image ? 'border-green-400 ring-2 ring-green-100' : 'border-gray-200'}`}>
               {isUpdate && originalCourse.image !== course.image && <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full z-10 shadow-md font-medium">MỚI</div>}
              {course.image ? (
                <img src={course.image} alt={course.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-disabled"><ImageIcon size={32} /></div>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex-1 space-y-5">
          <DiffField label="Tên khóa học" oldValue={originalCourse?.name} newValue={course.name} />
          
          <div className="grid grid-cols-2 gap-4">
            <DiffField label="Học phí" oldValue={originalCourse?.totalCost} newValue={course.totalCost} format={formatCurrency} />
            <DiffField label="Thời lượng" oldValue={originalCourse?.duration} newValue={course.duration} />
          </div>
          
          <DiffField label="Mô tả ngắn" oldValue={originalCourse?.description} newValue={course.description} />
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <DiffField label="Nội dung chi tiết" oldValue={originalCourse?.content} newValue={course.content} isHtml={true} />
      </div>

      {(course.feeBatches && course.feeBatches.length > 0) || (originalCourse?.feeBatches && originalCourse.feeBatches.length > 0) ? (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <label className="text-xs font-semibold text-on-surface-variant uppercase mb-2 block">Cấu hình thanh toán</label>
          {isUpdate && (
             <p className="text-xs text-orange-600 mb-2 font-medium">Lưu ý: Bảng thanh toán hiện tại đang hiển thị cấu hình mới nhất từ bản nháp.</p>
          )}
          <div className="bg-surface rounded border border-gray-200 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-background border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 font-medium text-on-surface-variant">Tên đợt</th>
                  <th className="px-4 py-2 font-medium text-on-surface-variant text-right">Học phí</th>
                  <th className="px-4 py-2 font-medium text-on-surface-variant text-right">Thời hạn (ngày sau ĐK)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {course.feeBatches?.map((batch, index) => (
                  <tr key={index}>
                    <td className="px-4 py-2 text-on-surface">{batch.name}</td>
                    <td className="px-4 py-2 text-right font-medium text-primary">
                      {formatCurrency(batch.cost)}
                    </td>
                    <td className="px-4 py-2 text-right text-on-surface-variant">{batch.duration === 0 ? 'Lúc đăng ký' : `${batch.duration} ngày`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="mt-6 pt-4 border-t border-gray-200">
        <label className="text-xs font-semibold text-on-surface-variant uppercase">Ghi chú yêu cầu (Dành cho Quản trị)</label>
        <p className="text-sm text-on-surface mt-1 bg-surface p-3 rounded border border-gray-200 italic">
          {course.note || 'Không có ghi chú.'}
        </p>
      </div>
    </div>
  );
};
