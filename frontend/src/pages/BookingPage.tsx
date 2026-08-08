import React, { useState } from 'react';
import { useCreateBooking } from '@/hooks/useBookings';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const bookingSchema = z.object({
  instructorId: z.number().min(1, 'Vui lòng chọn giảng viên'),
  bookingDate: z.string().min(1, 'Vui lòng chọn ngày'),
  timeSlot: z.number().min(1).max(11),
});

type BookingForm = z.infer<typeof bookingSchema>;

export const BookingPage = () => {
  const { mutate: createBooking, isPending } = useCreateBooking();
  const [selectedSlot, setSelectedSlot] = useState<{ date: string; slot: number } | null>(null);

  const { handleSubmit, setValue } = useForm<BookingForm>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      instructorId: 2, // Example fixed instructor
    },
  });

  const onSubmit = (data: BookingForm) => {
    createBooking(data);
  };

  const handleSlotSelect = (date: string, slot: number) => {
    setSelectedSlot({ date, slot });
    setValue('bookingDate', date);
    setValue('timeSlot', slot);
  };

  return (
    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-stack-lg pb-32 pb-48">
      <header className="flex flex-col gap-stack-md mb-stack-xl">
        <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">Đăng ký lịch tập lái</h1>
        <p className="font-body-md text-on-surface-variant mt-base">Chọn khung giờ phù hợp để rèn luyện kỹ năng lái xe chuyên nghiệp.</p>
      </header>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-surface rounded-xl border border-surface-variant overflow-hidden shadow-md p-stack-lg">
        <h2 className="font-title-md mb-stack-md">Chọn Ca Học</h2>
        
        <div className="grid grid-cols-2 gap-stack-md mb-stack-lg">
          <button 
            type="button"
            className={`p-stack-md border rounded ${selectedSlot?.slot === 1 ? 'border-primary bg-primary-fixed' : 'border-outline-variant'}`}
            onClick={() => handleSlotSelect(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], 1)}
          >
            Ca 1 (7:00 - 8:00)
          </button>
          
          <button 
            type="button"
            className={`p-stack-md border rounded ${selectedSlot?.slot === 2 ? 'border-primary bg-primary-fixed' : 'border-outline-variant'}`}
            onClick={() => handleSlotSelect(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], 2)}
          >
            Ca 2 (8:00 - 9:00)
          </button>
        </div>

        <button 
          type="submit" 
          disabled={!selectedSlot || isPending}
          className="w-full py-3 bg-primary text-on-primary font-label-md rounded-xl hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? 'Đang xử lý...' : 'Xác nhận Đăng ký'}
        </button>
      </form>
    </div>
  );
};

export default BookingPage;
