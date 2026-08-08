// c:\Code\DoAn\frontend\src\pages\manager\LearningLocationManagement.tsx
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  MapPin,
  Plus,
  Search,
  Edit,
  Trash2,
  Globe,
  UserCheck,
  UserMinus,
  BookOpen,
  Users,
  Map,
  X
} from 'lucide-react';
import {
  Table,
  Badge,
  Button,
  Input,
  Select,
  Modal,
  Pagination,
  ConfirmDialog,
  LoadingSpinner
} from '@/components/ui';
import { useToast, usePagination, useConfirm } from '@/hooks';
import {
  useGetLearningLocations,
  useCreateLearningLocation,
  useUpdateLearningLocation,
  useDeleteLearningLocation,
  useGetAssignedInstructors,
  useGetAllAssignments,
  useAssignInstructor,
  useUnassignInstructor
} from '@/hooks/useLearningLocations';
import { userService } from '@/services/user.service';
import { courseService } from '@/services/course.service';
import { learningLocationService } from '@/services/learningLocation.service';
import { getErrorMessage } from '@/lib/utils';
import type { LearningLocation, User, Course } from '@/types';

// Zod schemas
const locationSchema = z.object({
  areaName: z.string().min(1, 'Khu vực không được để trống').max(100, 'Tên khu vực không quá 100 ký tự'),
  yardName: z.string().min(1, 'Tên sân không được để trống').max(100, 'Tên sân không quá 100 ký tự'),
  address: z.string().max(255, 'Địa chỉ không quá 255 ký tự').optional().or(z.literal('')),
  googleMapUrl: z
    .string()
    .regex(
      /^((https?:\/\/)?(www\.)?(google\.com\/maps|maps\.app\.goo\.gl)\/.*|-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?)$/,
      'Đường dẫn hoặc tọa độ Google Maps không hợp lệ'
    )
    .or(z.literal(''))
    .optional(),
  morningStart: z.string(),
  morningEnd: z.string(),
  afternoonStart: z.string(),
  afternoonEnd: z.string()
}).refine((data) => {
  const ms = parseInt(data.morningStart.split(':')[0]);
  const me = parseInt(data.morningEnd.split(':')[0]);
  return ms < me;
}, {
  message: 'Giờ bắt đầu ca sáng phải trước giờ kết thúc',
  path: ['morningEnd']
}).refine((data) => {
  const as = parseInt(data.afternoonStart.split(':')[0]);
  const ae = parseInt(data.afternoonEnd.split(':')[0]);
  return as < ae;
}, {
  message: 'Giờ bắt đầu ca chiều phải trước giờ kết thúc',
  path: ['afternoonEnd']
});

type LocationFormData = z.infer<typeof locationSchema>;

export default function LearningLocationManagement() {
  const { success, error: toastError } = useToast();
  const { page, size, onPageChange, onSizeChange } = usePagination();
  const { confirm, confirmProps } = useConfirm();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modals state
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LearningLocation | null>(null);

  // Local instructor assignments (only used for create location modal)
  interface LocalAssignment {
    instructorId: number;
    courseId: number;
    instructorName: string;
    instructorEmail: string;
    courseName: string;
  }
  const [localAssignments, setLocalAssignments] = useState<LocalAssignment[]>([]);

  // Instructors and Courses data for assignment
  const [allInstructors, setAllInstructors] = useState<User[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [selectedInstructorId, setSelectedInstructorId] = useState<string>('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      onPageChange(0); // Reset to first page
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, onPageChange]);

  // Load available instructors and courses when assignment modal opens
  useEffect(() => {
    const loadAssignData = async () => {
      try {
        const [instRes, courseRes] = await Promise.all([
          userService.getInstructors(),
          courseService.getCourses({ page: 1, size: 100, status: 'PUBLISHED' })
        ]);
        setAllInstructors(instRes || []);
        setAllCourses(courseRes.data || []);
      } catch (err) {
        console.error('Lỗi khi tải dữ liệu cấu hình gán:', err);
      }
    };
    loadAssignData();
  }, []);

  // API Queries & Mutations
  const { data: listData, isLoading } = useGetLearningLocations(page + 1, size, debouncedSearch);
  const { mutate: createLocation, isPending: isCreating } = useCreateLearningLocation();
  const { mutate: updateLocation, isPending: isUpdating } = useUpdateLearningLocation();
  const { mutate: deleteLocation } = useDeleteLearningLocation();

  const { data: assignedInstructorsRes, refetch: refetchAssigned } = useGetAssignedInstructors(
    selectedLocation?.learningLocationId || 0
  );
  const { mutate: assignInstructor, isPending: isAssigning } = useAssignInstructor();
  const { mutate: unassignInstructor } = useUnassignInstructor();

  const assignedInstructors = assignedInstructorsRes?.result || [];
  const { data: allAssignmentsRes, refetch: refetchAllAssignments } = useGetAllAssignments();
  const allAssignments = allAssignmentsRes?.result || [];

  // Form setup
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors }
  } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      areaName: '',
      yardName: '',
      address: '',
      googleMapUrl: '',
      morningStart: '07:00',
      morningEnd: '12:00',
      afternoonStart: '13:00',
      afternoonEnd: '18:00'
    }
  });

  const mapUrl = watch('googleMapUrl');

  const getEmbedUrl = () => {
    try {
      if (typeof mapUrl === 'string' && mapUrl.trim()) {
        let url = mapUrl.trim();

        // Check if raw coordinates format (lat,lng)
        if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(url)) {
          return `https://www.google.com/maps/?q=${url.replace(/\s+/g, '')}&z=15&output=embed`;
        }

        // Check if it's an iframe tag
        if (url.includes('<iframe')) {
          const match = url.match(/src="([^"]+)"/);
          if (match && match[1]) {
            url = match[1];
          }
        }

        // If already an embed URL, return it
        if (url.includes('output=embed') || url.includes('/embed')) {
          return url;
        }

        // Extract place name from place URL
        if (url.includes('/maps/place/')) {
          const parts = url.split('/maps/place/');
          if (parts[1]) {
            const placePart = parts[1].split('/')[0];
            const decoded = decodeURIComponent(placePart.replace(/\+/g, ' '));
            return `https://www.google.com/maps/?q=${encodeURIComponent(decoded)}&output=embed`;
          }
        }

        // Extract coordinates @lat,lng
        const coordMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (coordMatch && coordMatch[1] && coordMatch[2]) {
          return `https://www.google.com/maps/?q=${coordMatch[1]},${coordMatch[2]}&z=15&output=embed`;
        }

        // Standard google maps URL fallback
        if (url.includes('google.com/maps') || url.includes('google.com.vn/maps')) {
          return url.includes('?') ? `${url}&output=embed` : `${url}/?output=embed`;
        }

        return url;
      }
    } catch (e) {
      console.error('Error parsing Google Maps URL:', e);
    }
    return null;
  };

  const embedUrl = getEmbedUrl();

  const handleOpenCreateModal = () => {
    setSelectedLocation(null);
    setLocalAssignments([]);
    setSelectedInstructorId('');
    setSelectedCourseId('');
    reset({
      areaName: '',
      yardName: '',
      address: '',
      googleMapUrl: '',
      morningStart: '07:00',
      morningEnd: '12:00',
      afternoonStart: '13:00',
      afternoonEnd: '18:00'
    });
    setIsLocationModalOpen(true);
  };

  const parseShift = (shiftStr?: string, defaultStart = '07:00', defaultEnd = '12:00') => {
    if (!shiftStr) return { start: defaultStart, end: defaultEnd };
    const parts = shiftStr.split('-');
    if (parts.length === 2) {
      return { start: parts[0].trim(), end: parts[1].trim() };
    }
    return { start: defaultStart, end: defaultEnd };
  };

  const handleOpenEditModal = (loc: LearningLocation) => {
    setSelectedLocation(loc);
    setSelectedInstructorId('');
    setSelectedCourseId('');
    const morning = parseShift(loc.morningShift, '07:00', '12:00');
    const afternoon = parseShift(loc.afternoonShift, '13:00', '18:00');
    reset({
      areaName: loc.areaName,
      yardName: loc.yardName,
      address: loc.address || '',
      googleMapUrl: loc.googleMapUrl || '',
      morningStart: morning.start,
      morningEnd: morning.end,
      afternoonStart: afternoon.start,
      afternoonEnd: afternoon.end
    });
    setIsLocationModalOpen(true);
  };

  const onSubmitLocation = (data: LocationFormData) => {
    const payload = {
      areaName: data.areaName,
      yardName: data.yardName,
      address: data.address,
      googleMapUrl: data.googleMapUrl,
      morningShift: `${data.morningStart} - ${data.morningEnd}`,
      afternoonShift: `${data.afternoonStart} - ${data.afternoonEnd}`
    };

    if (selectedLocation) {
      updateLocation(
        { id: selectedLocation.learningLocationId, data: payload as any },
        {
          onSuccess: () => {
            setIsLocationModalOpen(false);
          }
        }
      );
    } else {
      createLocation(payload as any, {
        onSuccess: async (response) => {
          const createdLoc = response.result;
          if (createdLoc && localAssignments.length > 0) {
            try {
              await Promise.all(
                localAssignments.map((assign) =>
                  learningLocationService.assignInstructor(createdLoc.learningLocationId, {
                    instructorId: assign.instructorId,
                    courseId: assign.courseId
                  })
                )
              );
              success('Tạo địa điểm học và gán giảng viên thành công');
            } catch (err: any) {
              console.error('Lỗi khi gán giảng viên:', err);
              toastError(err?.response?.data?.message || 'Tạo địa điểm học thành công nhưng có lỗi khi gán giảng viên');
            }
          }
          setIsLocationModalOpen(false);
        }
      });
    }
  };

  const handleDeleteConfirm = (loc: LearningLocation) => {
    confirm({
      title: 'Xóa địa điểm học',
      message: `Bạn có chắc chắn muốn xóa địa điểm "${loc.yardName}" không? Các giảng viên phụ trách tại đây sẽ bị gỡ bỏ.`,
      variant: 'danger',
      confirmLabel: 'Xóa',
      cancelLabel: 'Hủy',
      onConfirm: () => {
        deleteLocation(loc.learningLocationId);
      }
    });
  };

  const handleAssignInstructorSubmit = () => {
    if (!selectedLocation) return;
    if (!selectedInstructorId || !selectedCourseId) {
      toastError('Thiếu thông tin', 'Vui lòng chọn đầy đủ giảng viên và hạng bằng.');
      return;
    }

    const instructorIdNum = Number(selectedInstructorId);
    const courseIdNum = Number(selectedCourseId);

    // Check if already assigned to this location
    const alreadyAssigned = assignedInstructors.some(inst => inst.instructorId === instructorIdNum);
    if (alreadyAssigned) {
      toastError('Trùng lặp', 'Giảng viên này đã được phân công tại địa điểm này.');
      return;
    }

    // Check if assigned to another location in database
    const existingAssignment = allAssignments.find(
      (assign) => assign.instructorId === instructorIdNum
    );

    if (existingAssignment && existingAssignment.learningLocationId !== selectedLocation.learningLocationId) {
      confirm({
        title: 'Chuyển giảng viên',
        message: `Giảng viên "${existingAssignment.instructorName}" đang dạy tại sân "${existingAssignment.learningLocationName}". Bạn có chắc chắn muốn chuyển giảng viên sang sân này không? Hành động này sẽ gỡ giảng viên khỏi sân cũ.`,
        variant: 'warning',
        confirmLabel: 'Đồng ý',
        cancelLabel: 'Hủy',
        onConfirm: () => {
          assignInstructor(
            {
              locationId: selectedLocation.learningLocationId,
              data: {
                instructorId: instructorIdNum,
                courseId: courseIdNum
              }
            },
            {
              onSuccess: () => {
                setSelectedInstructorId('');
                setSelectedCourseId('');
              }
            }
          );
        }
      });
      return;
    }

    assignInstructor(
      {
        locationId: selectedLocation.learningLocationId,
        data: {
          instructorId: instructorIdNum,
          courseId: courseIdNum
        }
      },
      {
        onSuccess: () => {
          setSelectedInstructorId('');
          setSelectedCourseId('');
        }
      }
    );
  };

  const handleAddLocalAssignment = () => {
    if (!selectedInstructorId || !selectedCourseId) {
      toastError('Thiếu thông tin', 'Vui lòng chọn đầy đủ giảng viên và hạng bằng.');
      return;
    }

    const instructorIdNum = Number(selectedInstructorId);
    const courseIdNum = Number(selectedCourseId);

    if (localAssignments.some((a) => a.instructorId === instructorIdNum)) {
      toastError('Trùng lặp', 'Giảng viên này đã có trong danh sách phân công.');
      return;
    }

    // Check if assigned to another location in database
    const existingAssignment = allAssignments.find(
      (assign) => assign.instructorId === instructorIdNum
    );

    if (existingAssignment) {
      confirm({
        title: 'Chuyển giảng viên',
        message: `Giảng viên "${existingAssignment.instructorName}" đang dạy tại sân "${existingAssignment.learningLocationName}". Bạn có chắc chắn muốn chuyển giảng viên sang sân này không? Hành động này sẽ gỡ giảng viên khỏi sân cũ sau khi bạn nhấn "Xác nhận" tạo sân tập.`,
        variant: 'warning',
        confirmLabel: 'Đồng ý',
        cancelLabel: 'Hủy',
        onConfirm: () => {
          const instructor = allInstructors.find((i) => (i.userId || i.id) === instructorIdNum);
          const course = allCourses.find((c) => c.courseId === courseIdNum);

          if (instructor && course) {
            setLocalAssignments([
              ...localAssignments,
              {
                instructorId: instructorIdNum,
                courseId: courseIdNum,
                instructorName: instructor.fullName || '',
                instructorEmail: instructor.email || '',
                courseName: course.name
              }
            ]);
            setSelectedInstructorId('');
            setSelectedCourseId('');
          }
        }
      });
      return;
    }

    const instructor = allInstructors.find((i) => (i.userId || i.id) === instructorIdNum);
    const course = allCourses.find((c) => c.courseId === courseIdNum);

    if (instructor && course) {
      setLocalAssignments([
        ...localAssignments,
        {
          instructorId: instructorIdNum,
          courseId: courseIdNum,
          instructorName: instructor.fullName || '',
          instructorEmail: instructor.email || '',
          courseName: course.name
        }
      ]);
      setSelectedInstructorId('');
      setSelectedCourseId('');
    }
  };

  const handleRemoveLocalAssignment = (instructorId: number) => {
    setLocalAssignments(localAssignments.filter((a) => a.instructorId !== instructorId));
  };

  const handleUnassignInstructor = (instructorId: number, name: string) => {
    if (!selectedLocation) return;
    confirm({
      title: 'Gỡ giảng viên',
      message: `Bạn có chắc chắn muốn gỡ giảng viên "${name}" khỏi địa điểm này không?`,
      variant: 'warning',
      confirmLabel: 'Gỡ gán',
      cancelLabel: 'Hủy',
      onConfirm: () => {
        unassignInstructor(
          {
            locationId: selectedLocation.learningLocationId,
            instructorId
          },
          {
            onSuccess: () => {
              refetchAssigned();
            }
          }
        );
      }
    });
  };

  const columns = [
    {
      key: 'yardName',
      header: 'Tên sân học / Khu vực',
      render: (_: any, row: any) => {
        const loc = row as LearningLocation;
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MapPin size={20} />
            </div>
            <div>
              <div className="font-bold text-neutral-800">{loc.yardName}</div>
              <div className="text-xs text-neutral-500 font-medium">{loc.areaName}</div>
            </div>
          </div>
        );
      }
    },
    {
      key: 'address',
      header: 'Địa chỉ',
      render: (_: any, row: any) => {
        const loc = row as LearningLocation;
        return <span className="text-sm font-medium text-neutral-700">{loc.address || 'Chưa cập nhật'}</span>;
      }
    },
    {
      key: 'shifts',
      header: 'Khung giờ dạy',
      render: (_: any, row: any) => {
        const loc = row as LearningLocation;
        return (
          <div className="text-xs space-y-1 font-medium">
            <div className="flex items-center gap-1.5 text-sky-700">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
              <span>Sáng: {loc.morningShift || '07:00 - 12:00'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-on-primary-container">
              <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
              <span>Chiều: {loc.afternoonShift || '13:00 - 18:00'}</span>
            </div>
          </div>
        );
      }
    },
    {
      key: 'googleMapUrl',
      header: 'Bản đồ',
      render: (_: any, row: any) => {
        const loc = row as LearningLocation;
        let mapLink = loc.googleMapUrl;
        if (mapLink && /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(mapLink.trim())) {
          mapLink = `https://www.google.com/maps?q=${mapLink.trim().replace(/\s+/g, '')}`;
        }
        return mapLink ? (
          <a
            href={mapLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            <Globe size={14} />
            <span>Xem bản đồ</span>
          </a>
        ) : (
          <span className="text-xs text-neutral-400">Không có link</span>
        );
      }
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (_: any, row: any) => {
        const loc = row as LearningLocation;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              onClick={() => handleOpenEditModal(loc)}
              leftIcon={<Edit size={14} />}
              className="text-primary hover:bg-primary/5 border-primary/20 hover:border-primary"
            >
              Sửa
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => handleDeleteConfirm(loc)}
              leftIcon={<Trash2 size={14} />}
              className="text-error border-error/20 hover:bg-error/5 hover:border-error"
            >
              Xóa
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">

        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant pb-5">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">Cấu hình Địa điểm học</h1>
            <p className="text-base text-on-surface-variant mt-1">Quản lý các sân tập thực hành lái xe và phân công giảng viên giảng dạy.</p>
          </div>
          <Button
            onClick={handleOpenCreateModal}
            leftIcon={<Plus size={18} />}
            size="lg"
            className="shadow-md hover:shadow transition-all"
          >
            Thêm sân tập mới
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3 bg-surface p-4 rounded-xl border border-outline-variant shadow-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm địa điểm học theo tên sân, khu vực hoặc địa chỉ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded-xl text-sm bg-neutral-50/50 hover:bg-neutral-50 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
        </div>

        {/* Locations Table */}
        <div className="bg-surface border border-outline-variant rounded-2xl shadow-md overflow-hidden flex flex-col">
          <div className="flex-1 overflow-x-auto">
            <Table
              columns={columns}
              data={listData?.result?.data as unknown as Record<string, unknown>[]}
              loading={isLoading}
              emptyMessage="Chưa cấu hình địa điểm học tập nào."
              rowKey="learningLocationId"
            />
          </div>

          {/* Pagination */}
          {listData?.result?.totalPages && listData.result.totalPages > 1 ? (
            <div className="p-4 border-t border-outline-variant bg-surface-variant/10">
              <Pagination
                page={page}
                totalPages={listData.result.totalPages}
                totalElements={listData.result.totalElements}
                size={size}
                onPageChange={onPageChange}
                onSizeChange={onSizeChange}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* LOCATION CREATE/EDIT MODAL */}
      <Modal
        open={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        title={selectedLocation ? 'Cập nhật địa điểm học' : 'Thêm địa điểm học mới'}
        size="7xl"
      >
        <form onSubmit={handleSubmit(onSubmitLocation)} className="space-y-6 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column: Location Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-neutral-800 border-b border-outline-variant pb-2">
                Thông tin địa điểm học
              </h3>
              <Input
                label="Khu vực"
                placeholder="VD: Cầu Giấy, Thanh Trì, Long Biên..."
                {...register('areaName')}
                error={errors.areaName?.message}
                required
              />
              <Input
                label="Tên sân tập"
                placeholder="VD: Sân tập lái xe Nam Trung Yên"
                {...register('yardName')}
                error={errors.yardName?.message}
                required
              />
              <Input
                label="Địa chỉ chi tiết"
                placeholder="VD: Số 86, Mạc Thái Tông, Cầu Giấy, Hà Nội"
                {...register('address')}
                error={errors.address?.message}
              />
              <Input
                label="Đường dẫn Google Maps"
                placeholder="https://maps.app.goo.gl/... hoặc https://google.com/maps/..."
                {...register('googleMapUrl', {
                  onChange: (e) => {
                    const val = e.target.value;
                    if (val && val.includes('<iframe')) {
                      const match = val.match(/src="([^"]+)"/);
                      if (match && match[1]) {
                        setValue('googleMapUrl', match[1]);
                        const srcUrl = match[1];
                        if (srcUrl.includes('google.com/maps') && !srcUrl.includes('output=embed') && !srcUrl.includes('/embed')) {
                          learningLocationService.resolveMapUrl(srcUrl)
                            .then(res => {
                              if (res.result) setValue('googleMapUrl', res.result);
                            })
                            .catch(err => console.error(err));
                        }
                      }
                    } else if (val && /https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\/[a-zA-Z0-9_-]+/.test(val)) {
                      learningLocationService.resolveMapUrl(val)
                        .then(res => {
                          if (res.result) setValue('googleMapUrl', res.result);
                        })
                        .catch(err => console.error(err));
                    }
                  },
                  onBlur: (e) => {
                    const val = e.target.value.trim();
                    if (val && (val.includes('maps.app.goo.gl') || val.includes('goo.gl/maps') || (val.includes('google.com/maps') && !val.includes('output=embed') && !val.includes('/embed')))) {
                      learningLocationService.resolveMapUrl(val)
                        .then(res => {
                          if (res.result) setValue('googleMapUrl', res.result);
                        })
                        .catch(err => console.error(err));
                    }
                  }
                })}
                error={errors.googleMapUrl?.message}
                leftElement={<Globe size={16} className="text-neutral-400" />}
              />
              {embedUrl && (
                <div className="mt-2 rounded-lg overflow-hidden border border-outline-variant shadow-inner h-[220px] relative bg-neutral-100">
                  <iframe
                    title="Google Maps Preview"
                    src={embedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={false}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 border-t border-outline-variant pt-4 mt-2">
                <div className="col-span-2 text-sm font-bold text-neutral-800 flex items-center gap-2">
                  <span>Cấu hình khung giờ dạy</span>
                  <span className="text-xs font-normal text-neutral-500">(Mỗi ca mặc định 1 tiếng)</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5 uppercase">Ca Sáng bắt đầu</label>
                  <Select
                    options={[
                      { label: '06:00', value: '06:00' },
                      { label: '07:00', value: '07:00' },
                      { label: '08:00', value: '08:00' },
                      { label: '09:00', value: '09:00' },
                      { label: '10:00', value: '10:00' },
                      { label: '11:00', value: '11:00' },
                    ]}
                    {...register('morningStart')}
                    error={errors.morningStart?.message}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5 uppercase">Ca Sáng kết thúc</label>
                  <Select
                    options={[
                      { label: '07:00', value: '07:00' },
                      { label: '08:00', value: '08:00' },
                      { label: '09:00', value: '09:00' },
                      { label: '10:00', value: '10:00' },
                      { label: '11:00', value: '11:00' },
                      { label: '12:00', value: '12:00' },
                    ]}
                    {...register('morningEnd')}
                    error={errors.morningEnd?.message}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5 uppercase">Ca Chiều bắt đầu</label>
                  <Select
                    options={[
                      { label: '13:00', value: '13:00' },
                      { label: '14:00', value: '14:00' },
                      { label: '15:00', value: '15:00' },
                      { label: '16:00', value: '16:00' },
                      { label: '17:00', value: '17:00' },
                    ]}
                    {...register('afternoonStart')}
                    error={errors.afternoonStart?.message}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5 uppercase">Ca Chiều kết thúc</label>
                  <Select
                    options={[
                      { label: '14:00', value: '14:00' },
                      { label: '15:00', value: '15:00' },
                      { label: '16:00', value: '16:00' },
                      { label: '17:00', value: '17:00' },
                      { label: '18:00', value: '18:00' },
                    ]}
                    {...register('afternoonEnd')}
                    error={errors.afternoonEnd?.message}
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Instructor Assignment */}
            <div className="space-y-4 border-t lg:border-t-0 lg:border-l border-outline-variant pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-between">
              <div className="space-y-4 w-full">
                <h3 className="text-sm font-bold text-neutral-800 border-b border-outline-variant pb-2">
                  Giảng viên phụ trách
                </h3>

                {/* Form to Assign */}
                <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-neutral-600 mb-1.5 uppercase">Chọn Giảng viên</label>
                    <Select
                      options={[
                        { label: 'Chọn giảng viên...', value: '' },
                        ...allInstructors.map((inst) => ({
                          label: `${inst.fullName} (${inst.email})`,
                          value: String(inst.userId || inst.id)
                        }))
                      ]}
                      value={selectedInstructorId}
                      onChange={(e) => setSelectedInstructorId(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-600 mb-1.5 uppercase">Chọn Hạng đào tạo</label>
                    <Select
                      options={[
                        { label: 'Chọn hạng bằng...', value: '' },
                        ...allCourses.map((c) => ({
                          label: c.name,
                          value: String(c.courseId)
                        }))
                      ]}
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={selectedLocation ? handleAssignInstructorSubmit : handleAddLocalAssignment}
                    leftIcon={<UserCheck size={16} />}
                    loading={isAssigning}
                    className="w-full mt-2"
                  >
                    Gán giảng viên
                  </Button>
                </div>

                {/* List of Assigned Instructors */}
                <div className="space-y-3 flex-1 flex flex-col min-h-[200px]">
                  <h4 className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                    <Users size={14} className="text-primary" />
                    <span>Danh sách giảng viên phân công</span>
                  </h4>

                  <div className="flex-1 overflow-y-auto max-h-[280px] border border-neutral-200 rounded-xl divide-y divide-neutral-100 bg-white min-h-[150px]">
                    {selectedLocation ? (
                      assignedInstructors.length === 0 ? (
                        <div className="p-6 text-center text-xs text-neutral-400 font-medium h-full flex items-center justify-center">
                          Chưa có giảng viên nào được phân công.
                        </div>
                      ) : (
                        assignedInstructors.map((inst) => (
                          <div key={inst.instructorProfileId} className="flex justify-between items-center p-3 hover:bg-neutral-50/50">
                            <div className="space-y-0.5">
                              <div className="text-sm font-semibold text-neutral-800">{inst.instructorName}</div>
                              <div className="text-[11px] text-neutral-500">{inst.instructorEmail}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="success"
                                label={inst.courseName || 'Hạng xe'}
                                className="bg-success-50 border-success-200 text-success-700 text-[10px] py-0.5 px-1.5"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                onClick={() => handleUnassignInstructor(inst.instructorId, inst.instructorName)}
                                leftIcon={<UserMinus size={10} />}
                                className="text-error border-error-200 hover:bg-error-50 hover:text-error-700 py-0.5 px-1.5 text-[10px]"
                              >
                                Gỡ
                              </Button>
                            </div>
                          </div>
                        ))
                      )
                    ) : (
                      localAssignments.length === 0 ? (
                        <div className="p-6 text-center text-xs text-neutral-400 font-medium h-full flex items-center justify-center">
                          Chưa có giảng viên nào được thêm.
                        </div>
                      ) : (
                        localAssignments.map((inst) => (
                          <div key={inst.instructorId} className="flex justify-between items-center p-3 hover:bg-neutral-50/50">
                            <div className="space-y-0.5">
                              <div className="text-sm font-semibold text-neutral-800">{inst.instructorName}</div>
                              <div className="text-[11px] text-neutral-500">{inst.instructorEmail}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="success"
                                label={inst.courseName}
                                className="bg-success-50 border-success-200 text-success-700 text-[10px] py-0.5 px-1.5"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                onClick={() => handleRemoveLocalAssignment(inst.instructorId)}
                                leftIcon={<UserMinus size={10} />}
                                className="text-error border-error-200 hover:bg-error-50 hover:text-error-700 py-0.5 px-1.5 text-[10px]"
                              >
                                Gỡ
                              </Button>
                            </div>
                          </div>
                        ))
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 justify-end border-t border-outline-variant pt-4 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsLocationModalOpen(false)}
              disabled={isCreating || isUpdating}
            >
              Hủy
            </Button>
            <Button type="submit" loading={isCreating || isUpdating}>
              Xác nhận
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
