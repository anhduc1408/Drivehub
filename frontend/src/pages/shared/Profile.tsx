import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User as UserIcon, Mail, Phone, MapPin, Calendar, Camera, Shield, Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Form } from '@/components/ui/Form';
import { useToast } from '@/hooks';
import { userService } from '@/services';
import { useAuthStore } from '@/store';
import { globalPhoneField } from '@/lib/validation';

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Họ và tên không được để trống'),
  phone: globalPhoneField,
  address: z.string().trim().min(1, 'Địa chỉ không được để trống'),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  dob: z.string().nullable(),
  gender: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user, accessToken, setAuth } = useAuthStore();
  const { success, error: toastError } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      address: user?.address || '',
      latitude: user?.latitude || null,
      longitude: user?.longitude || null,
      dob: user?.dob ? new Date(user.dob).toISOString().split('T')[0] : '',
      gender: user?.gender || '',
      avatarUrl: user?.avatarUrl || '',
    },
  });

  const addressValue = watch('address');
  const avatarUrlValue = watch('avatarUrl');

  // Real-time coordinate parsing from address text using regex
  useEffect(() => {
    if (!addressValue) return;
    const match = addressValue.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (match) {
      setValue('latitude', parseFloat(match[1]));
      setValue('longitude', parseFloat(match[2]));
    } else {
      // Default mock coordinates for Hanoi if it is a plain text address
      setValue('latitude', 21.011243);
      setValue('longitude', 105.795123);
    }
  }, [addressValue, setValue]);

  // Handle avatar upload click
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  // Handle file change and upload to Cloudinary
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    try {
      setIsUploading(true);
      const res = await userService.uploadAvatar(user.id, file);
      setValue('avatarUrl', res.url);
      success('Tải ảnh đại diện lên thành công', 'Ảnh mới sẽ được lưu khi bạn cập nhật hồ sơ.');
    } catch (err: any) {
      toastError('Tải ảnh đại diện thất bại', err?.message || 'Có lỗi xảy ra');
    } finally {
      setIsUploading(false);
    }
  };

  async function onSubmit(data: ProfileFormData) {
    if (!user) return;
    try {
      // Map form values to UpdateUserRequest interface
      const updateData = {
        fullName: data.fullName,
        phone: data.phone,
        address: data.address,
        latitude: data.latitude || undefined,
        longitude: data.longitude || undefined,
        dob: data.dob ? new Date(data.dob).toISOString() : undefined,
        gender: data.gender || undefined,
        avatarUrl: data.avatarUrl || undefined,
      };

      const updatedUser = await userService.updateUser(user.id, updateData);
      
      // Update global zustand auth state to reflect changes instantly on UI
      setAuth(updatedUser, accessToken || '');
      success('Cập nhật hồ sơ thành công', 'Thông tin tài khoản của bạn đã được lưu.');
    } catch (err: any) {
      toastError('Cập nhật hồ sơ thất bại', err?.message || 'Có lỗi xảy ra');
    }
  }

  const genderOptions = [
    { label: 'Nam', value: 'MALE' },
    { label: 'Nữ', value: 'FEMALE' },
    { label: 'Khác', value: 'OTHER' },
  ];

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8 animate-in fade-in duration-200">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-on-surface">Hồ sơ cá nhân</h1>
        <p className="text-sm text-on-surface-variant">Cập nhật và quản lý thông tin tài khoản của bạn</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Card: Avatar and Role */}
        <div className="rounded-2xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col items-center text-center">
          <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
            <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-primary/10 bg-neutral-100 transition-all group-hover:border-primary/30 flex items-center justify-center">
              {avatarUrlValue ? (
                <img src={avatarUrlValue} alt={user?.fullName || 'Avatar'} className="h-full w-full object-cover" />
              ) : (
                <UserIcon size={48} className="text-neutral-400" />
              )}
            </div>
            {/* Upload Overlay */}
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="text-white" size={20} />
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
              disabled={isUploading}
            />
          </div>

          <h2 className="mt-4 text-lg font-bold text-on-surface">
            {user?.fullName || 'Người dùng'}
          </h2>
          <p className="text-xs text-on-surface-variant font-medium mt-1 truncate max-w-full">
            {user?.email}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5 justify-center">
            {user?.roles.map((role) => (
              <span
                key={role.name}
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
              >
                <Shield size={12} />
                {role.description}
              </span>
            ))}
          </div>

          <div className="mt-6 w-full border-t border-outline-variant pt-4 text-left">
            <div className="flex items-center gap-2 text-xs text-on-surface-variant mb-3">
              <Mail size={14} />
              <span className="truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              <Phone size={14} />
              <span>{user?.phone}</span>
            </div>
          </div>
        </div>

        {/* Right Card: Personal Info Form */}
        <div className="lg:col-span-2 rounded-2xl border border-outline-variant bg-surface p-6 shadow-sm">
          <Form onSubmit={handleSubmit(onSubmit)} loading={isSubmitting}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                id="profile-fullName"
                label="Họ và tên"
                placeholder="Nhập họ và tên"
                error={errors.fullName?.message}
                leftElement={<UserIcon size={16} />}
                required
                {...register('fullName')}
              />

              <Input
                id="profile-email"
                label="Email"
                value={user?.email || ''}
                disabled
                leftElement={<Mail size={16} />}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <Input
                id="profile-phone"
                label="Số điện thoại"
                placeholder="0xxxxxxxxx"
                error={errors.phone?.message}
                leftElement={<Phone size={16} />}
                required
                {...register('phone')}
              />

              <Input
                id="profile-dob"
                label="Ngày sinh"
                type="date"
                error={errors.dob?.message}
                leftElement={<Calendar size={16} />}
                {...register('dob')}
              />

              <Select
                id="profile-gender"
                label="Giới tính"
                placeholder="Chọn giới tính"
                options={genderOptions}
                error={errors.gender?.message}
                {...register('gender')}
              />
            </div>

            <div className="pt-1">
              <Input
                id="profile-address"
                label="Địa chỉ"
                placeholder="Nhập địa chỉ của bạn"
                error={errors.address?.message}
                leftElement={<MapPin size={16} />}
                hint="Ví dụ: 80 Trần Duy Hưng, Hà Nội"
                required
                {...register('address')}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" loading={isSubmitting} size="lg">
                Cập nhật thông tin
              </Button>
            </div>
          </Form>
        </div>
      </div>
    </div>
  );
}
