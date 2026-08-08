import { useEffect, useState, useCallback, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table } from '@/components/ui/Table';
import { Pagination } from '@/components/ui/Pagination';
import { Badge } from '@/components/ui/Badge';
import { useToast, usePagination } from '@/hooks';
import { notificationService } from '@/services';
import type {
  NotificationCampaign,
  RoleLookupResponse,
  CourseLookupResponse,
  BatchLookupResponse,
  UserLookupResponse,
} from '@/types';
import { getErrorMessage, formatDate } from '@/lib/utils';
import { Send, Clock, Search, X, User } from 'lucide-react';

const schema = z.object({
  title: z.string().min(1, 'Tiêu đề không được để trống').max(255, 'Tối đa 255 ký tự'),
  content: z.string().min(1, 'Nội dung không được để trống').max(2000, 'Tối đa 2000 ký tự'),
  channel: z.enum(['IN_APP', 'EMAIL', 'BOTH']),
  targetType: z.enum(['ALL', 'ROLE', 'BATCH', 'COURSE', 'INDIVIDUAL']),
  targetValue: z.string().optional(),
}).refine(data => {
  if (data.targetType !== 'ALL' && (!data.targetValue || data.targetValue.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: 'Giá trị đích không được để trống đối với loại đối tượng này',
  path: ['targetValue'],
});

type FormValues = z.infer<typeof schema>;

export default function SendNotification() {
  const { success, error: toastError } = useToast();
  const [loading, setLoading] = useState(false);
  const { page, size, onPageChange, onSizeChange } = usePagination();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      channel: 'IN_APP',
      targetType: 'ALL',
      targetValue: '',
      title: '',
      content: '',
    },
  });

  const contentValue = watch('content');
  const targetType = watch('targetType');

  // ─── Lookup state ────────────────────────────────────────────
  const [roles, setRoles] = useState<RoleLookupResponse[]>([]);
  const [courses, setCourses] = useState<CourseLookupResponse[]>([]);
  const [batches, setBatches] = useState<BatchLookupResponse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);

  // User search state
  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<UserLookupResponse[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserLookupResponse | null>(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const userSearchRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset targetValue when targetType changes
  useEffect(() => {
    setValue('targetValue', '');
    setSelectedUser(null);
    setUserSearch('');
    setUserResults([]);
    setSelectedCourseId(null);
  }, [targetType, setValue]);

  // Load roles when targetType = ROLE
  useEffect(() => {
    if (targetType === 'ROLE' && roles.length === 0) {
      notificationService.getRoles()
        .then(setRoles)
        .catch(() => toastError('Lỗi', 'Không thể tải danh sách role'));
    }
  }, [targetType]);

  // Load courses when targetType = COURSE or BATCH
  useEffect(() => {
    if ((targetType === 'COURSE' || targetType === 'BATCH') && courses.length === 0) {
      notificationService.getCourses()
        .then(setCourses)
        .catch(() => toastError('Lỗi', 'Không thể tải danh sách khóa học'));
    }
  }, [targetType]);

  // Load batches when course selected (BATCH mode)
  useEffect(() => {
    if (targetType === 'BATCH' && selectedCourseId) {
      notificationService.getBatches(selectedCourseId)
        .then(setBatches)
        .catch(() => toastError('Lỗi', 'Không thể tải danh sách batch'));
    } else {
      setBatches([]);
    }
  }, [targetType, selectedCourseId]);

  // User search with debounce
  const handleUserSearch = useCallback((value: string) => {
    setUserSearch(value);
    setSelectedUser(null);
    setValue('targetValue', '');

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.trim().length < 2) {
      setUserResults([]);
      setShowUserDropdown(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setSearchingUsers(true);
        const results = await notificationService.searchUsers(value.trim());
        setUserResults(results);
        setShowUserDropdown(true);
      } catch {
        setUserResults([]);
      } finally {
        setSearchingUsers(false);
      }
    }, 300);
  }, [setValue]);

  // Select user from dropdown
  const handleSelectUser = (user: UserLookupResponse) => {
    setSelectedUser(user);
    setUserSearch(user.email);
    setValue('targetValue', user.email);
    setShowUserDropdown(false);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userSearchRef.current && !userSearchRef.current.contains(e.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Campaigns list
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    try {
      setLoadingCampaigns(true);
      const res = await notificationService.getCampaigns({ page: page + 1, size });
      setCampaigns(res.data);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      toastError('Lỗi tải danh sách', getErrorMessage(err));
    } finally {
      setLoadingCampaigns(false);
    }
  }, [page, size, toastError]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const onSubmit = async (data: FormValues) => {
    try {
      setLoading(true);
      await notificationService.send(data);
      success('Gửi thành công', 'Thông báo đã được gửi tới người nhận.');
      reset();
      setSelectedUser(null);
      setUserSearch('');
      setSelectedCourseId(null);
      fetchCampaigns();
    } catch (err) {
      toastError('Gửi thất bại', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Gửi thông báo thủ công</h1>
          <p className="text-on-surface-variant mt-1">Tạo và gửi thông báo trực tiếp tới người dùng hệ thống</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form bên trái */}
        <div className="lg:col-span-1 bg-surface p-6 rounded-2xl shadow-md border border-outline-variant">
          <h2 className="text-lg font-semibold text-on-surface mb-4">Tạo thông báo</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

            <Select
              label="Kênh thông báo"
              options={[
                { label: 'Thông báo trên hệ thống', value: 'IN_APP' },
              ]}
              {...register('channel')}
              error={errors.channel?.message}
            />

            <Select
              label="Đối tượng nhận"
              options={[
                { label: 'Tất cả học viên & nhân sự', value: 'ALL' },
                { label: 'Theo nhóm quyền (Role)', value: 'ROLE' },
                { label: 'Theo lớp học cụ thể (Batch)', value: 'BATCH' },
                { label: 'Theo khóa học - tất cả lớp (Course)', value: 'COURSE' },
                { label: 'Người dùng cụ thể (Email)', value: 'INDIVIDUAL' },
              ]}
              {...register('targetType')}
              error={errors.targetType?.message}
            />

            {/* ─── ROLE: dropdown từ DB ─── */}
            {targetType === 'ROLE' && (
              <Select
                label="Nhóm quyền (Role)"
                placeholder="Chọn nhóm quyền"
                options={roles.map(r => ({
                  label: r.description ? `${r.description} (${r.name})` : r.name,
                  value: r.name,
                }))}
                {...register('targetValue')}
                error={errors.targetValue?.message}
              />
            )}

            {/* ─── COURSE: gửi cho TẤT CẢ học viên của khóa ─── */}
            {targetType === 'COURSE' && (
              <div className="space-y-1">
                <Select
                  label="Khóa học"
                  placeholder="Chọn khóa học"
                  options={courses.map(c => ({
                    label: c.name,
                    value: c.name,
                  }))}
                  {...register('targetValue')}
                  error={errors.targetValue?.message}
                />
                <p className="text-xs text-on-surface-variant">
                  Gửi cho <strong>tất cả</strong> học viên đang học khóa này (mọi lớp học)
                </p>
              </div>
            )}

            {/* ─── BATCH: chọn course → chọn 1 lớp học cụ thể ─── */}
            {targetType === 'BATCH' && (
              <>
                <Select
                  label="Khóa học"
                  placeholder="Chọn khóa học trước"
                  options={courses.map(c => ({
                    label: c.name,
                    value: String(c.courseId),
                  }))}
                  value={selectedCourseId ? String(selectedCourseId) : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCourseId(val ? Number(val) : null);
                    setValue('targetValue', '');
                  }}
                />
                {selectedCourseId && (
                  <div className="space-y-1">
                    <Select
                      label="Lớp học (Batch)"
                      placeholder={batches.length === 0 ? 'Không có lớp học nào' : 'Chọn lớp học'}
                      options={batches.map(b => ({
                        label: b.name,
                        value: String(b.batchId),
                      }))}
                      {...register('targetValue')}
                      error={errors.targetValue?.message}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Gửi cho học viên trong <strong>1 lớp học cụ thể</strong>
                    </p>
                  </div>
                )}
              </>
            )}

            {/* ─── INDIVIDUAL: search user từ DB ─── */}
            {targetType === 'INDIVIDUAL' && (
              <div ref={userSearchRef} className="relative">
                <label className="block text-sm font-medium text-on-surface mb-1">
                  Email người dùng
                </label>

                {selectedUser ? (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl border border-primary bg-primary-50/30">
                    <User size={16} className="text-primary-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{selectedUser.email}</p>
                      {selectedUser.fullName && (
                        <p className="text-xs text-on-surface-variant truncate">{selectedUser.fullName}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(null);
                        setUserSearch('');
                        setValue('targetValue', '');
                      }}
                      className="p-1 rounded-full hover:bg-primary-100 transition-colors"
                    >
                      <X size={14} className="text-on-surface-variant" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => handleUserSearch(e.target.value)}
                      onFocus={() => userResults.length > 0 && setShowUserDropdown(true)}
                      placeholder="Gõ email hoặc tên để tìm kiếm..."
                      className={`w-full rounded-xl border bg-surface pl-10 pr-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                        errors.targetValue ? 'border-error-500 focus:border-error-500' : 'border-outline-variant'
                      }`}
                    />
                    {searchingUsers && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                )}

                {/* Dropdown kết quả tìm kiếm */}
                {showUserDropdown && userResults.length > 0 && !selectedUser && (
                  <div className="absolute z-20 mt-1 w-full bg-surface border border-outline-variant rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {userResults.map((user) => (
                      <button
                        key={user.userId}
                        type="button"
                        onClick={() => handleSelectUser(user)}
                        className="w-full px-3 py-2.5 text-left hover:bg-surface-variant/50 transition-colors flex items-center gap-3 border-b border-outline-variant/30 last:border-b-0"
                      >
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center shrink-0">
                          <User size={14} className="text-primary-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-on-surface truncate">{user.email}</p>
                          {user.fullName && (
                            <p className="text-xs text-on-surface-variant truncate">{user.fullName}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {showUserDropdown && userResults.length === 0 && userSearch.trim().length >= 2 && !searchingUsers && (
                  <div className="absolute z-20 mt-1 w-full bg-surface border border-outline-variant rounded-xl shadow-lg p-4 text-center">
                    <p className="text-sm text-on-surface-variant">Không tìm thấy người dùng nào</p>
                  </div>
                )}

                {errors.targetValue && (
                  <p className="text-xs text-error-500 mt-1">{errors.targetValue.message}</p>
                )}

                {/* Hidden input for react-hook-form */}
                <input type="hidden" {...register('targetValue')} />
              </div>
            )}

            <Input
              label="Tiêu đề"
              placeholder="Nhập tiêu đề thông báo"
              {...register('title')}
              error={errors.title?.message}
            />

            <div className="space-y-1">
              <label className="block text-sm font-medium text-on-surface">
                Nội dung <span className="text-error-500">*</span>
              </label>
              <textarea
                className={`w-full rounded-xl border bg-surface px-4 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[120px] resize-y ${errors.content ? 'border-error-500 focus-visible:ring-error-500/20' : 'border-outline-variant focus-visible:ring-primary/20 focus-visible:border-primary'
                  }`}
                placeholder="Nhập nội dung thông báo..."
                {...register('content')}
              />
              <div className="flex justify-between text-xs mt-1">
                <span className="text-error-500">{errors.content?.message}</span>
                <span className={`${(contentValue?.length ?? 0) > 2000 ? 'text-error-500 font-medium' : 'text-on-surface-variant'}`}>
                  {contentValue?.length ?? 0}/2000
                </span>
              </div>
            </div>

            <Button type="submit" fullWidth loading={loading} leftIcon={<Send size={18} />}>
              Gửi thông báo
            </Button>
          </form>
        </div>

        {/* Lịch sử bên phải */}
        <div className="lg:col-span-2 bg-surface p-6 rounded-2xl shadow-md border border-outline-variant flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={20} className="text-primary-600" />
            <h2 className="text-lg font-semibold text-on-surface">Lịch sử đã gửi</h2>
          </div>
          <div className="flex-1 overflow-auto">
            <Table
              data={campaigns as unknown as Record<string, unknown>[]}
              loading={loadingCampaigns}
              emptyMessage="Chưa có thông báo nào được gửi."
              rowKey="id"
              columns={[
                { key: 'title', header: 'Tiêu đề', accessor: 'title', width: '30%' },
                {
                  key: 'targetType',
                  header: 'Đối tượng',
                  render: (_, row) => {
                    const r = row as unknown as NotificationCampaign;
                    return (
                      <div>
                        <span className="font-medium text-sm block">{r.targetType}</span>
                        {r.targetValue && <span className="text-xs text-on-surface-variant">({r.targetValue})</span>}
                      </div>
                    );
                  },
                },
                {
                  key: 'channel',
                  header: 'Kênh',
                  render: (_, row) => {
                    const r = row as unknown as NotificationCampaign;
                    return <Badge variant={r.channel === 'BOTH' ? 'primary' : 'secondary'} label={r.channel} />;
                  },
                },
                {
                  key: 'createdAt',
                  header: 'Thời gian',
                  render: (_, row) => {
                    const r = row as unknown as NotificationCampaign;
                    return <span className="text-sm">{formatDate(r.createdAt)}</span>;
                  },
                },
              ]}
            />
          </div>

          <div className="mt-4 pt-4 border-t border-outline-variant">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              size={size}
              onPageChange={onPageChange}
              onSizeChange={onSizeChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
