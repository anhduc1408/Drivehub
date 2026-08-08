import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Input, Modal, DatePicker } from '../../components/ui';
import { HelpCircle, Upload, CheckCircle, AlertTriangle, ArrowLeft, User, Car, PenTool, Info, Camera, Send, Lock, Bike, FileCheck } from 'lucide-react';
import { useToast } from '@/hooks';
import { useEnrollmentContext } from '@/hooks/useEnrollment';
import { useQueryClient } from '@tanstack/react-query';
import { PROFILE_STATUS_LABELS, type RegistrationSummary } from '@/types/enrollment';

interface EnrollmentForm {
  courseId: number;
  classType: string;
  medicalExamDate?: string;
  requestTheoryExemption: boolean;
  vneidImgEnc: string;
  cccdFrontEnc: string;
  cccdBackEnc: string;
  gplxImgEnc: string;
  signatureImgEnc: string;
}

const CATEGORY_LABEL: Record<string, string> = {
  A1: 'Hạng A1 (Xe máy < 175cc)',
  A: 'Hạng A (Xe máy PKL)',
  B: 'Hạng B (Ô tô)',
};

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  A1: <Bike size={16} />,
  A: <Bike size={16} />,
  B: <Car size={16} />,
};

// ─── Màu trạng thái hồ sơ ────────────────────────────────────────────────────
const statusColorMap: Record<string, string> = {
  gray: 'bg-background border-gray-400 text-on-surface-variant',
  yellow: 'bg-yellow-50 border-yellow-400 text-yellow-800',
  green: 'bg-green-50 border-green-400 text-green-800',
  blue: 'bg-blue-50 border-blue-400 text-blue-800',
  red: 'bg-red-50 border-red-400 text-red-800',
};
const statusIconMap: Record<string, string> = { gray: '📝', yellow: '⏳', green: '✅', blue: '🎓', red: '❌' };

// ─── Badge trạng thái nhỏ cho tab ────────────────────────────────────────────
function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return <span className="text-xs text-disabled">Chưa làm</span>;
  const info = PROFILE_STATUS_LABELS[status];
  if (!info) return null;
  const colors: Record<string, string> = {
    gray: 'bg-background text-on-surface-variant',
    yellow: 'bg-yellow-100 text-yellow-700',
    green: 'bg-green-100 text-green-700',
    blue: 'bg-blue-100 text-blue-700',
    red: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${colors[info.color] ?? colors.gray}`}>
      {info.label}
    </span>
  );
}

export default function Enrollment() {
  const { data: enrollmentContext, isLoading: isLoadingEnrollment } = useEnrollmentContext();
  const [hasInitialized, setHasInitialized] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const preSelectedCategory = location.state?.category;

  // ── Tab selector state ──────────────────────────────────────────────────────
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const rawRegistrations: RegistrationSummary[] = enrollmentContext?.registrations ?? [];
  const registrations = preSelectedCategory 
    ? rawRegistrations.filter(r => r.category === preSelectedCategory) 
    : rawRegistrations;
  const hasMultiple = registrations.length > 1;

  // Chọn dữ liệu tương ứng với tab đang active
  const activeReg = registrations.find(r => r.category === selectedCategory) ?? null;
  const existingEnrollment = activeReg
    ? activeReg.existingEnrollment
    : (enrollmentContext?.existingEnrollment ?? null);
  const prefillData = enrollmentContext?.prefillData ?? null;

  const [form, setForm] = useState<EnrollmentForm>({
    courseId: 1,
    classType: 'A1',
    medicalExamDate: '',
    requestTheoryExemption: false,
    vneidImgEnc: '',
    cccdFrontEnc: '',
    cccdBackEnc: '',
    gplxImgEnc: '',
    signatureImgEnc: ''
  });

  const toast = useToast();
  const queryClient = useQueryClient();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [guideType, setGuideType] = useState('');
  const [processingField, setProcessingField] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [isCommitted, setIsCommitted] = useState(false);
  const [signatureValid, setSignatureValid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Xác định trạng thái khóa form
  const profileStatus = existingEnrollment?.profileStatus;
  const isReadOnly = profileStatus === 'PENDING_SALE_REVIEW' || profileStatus === 'APPROVED_IDENTITY';
  const isDraft = profileStatus === 'DRAFTING';
  const hasExisting = !!existingEnrollment;
  const isCccdInherited = !hasExisting && !!prefillData?.hasCccdFront;

  // Initialize: set tab mặc định theo targetClassType từ backend
  useEffect(() => {
    if (enrollmentContext && !hasInitialized) {
      const targetClassType = preSelectedCategory ?? enrollmentContext.targetClassType ?? registrations[0]?.category ?? 'A1';
      setSelectedCategory(targetClassType);
      setHasInitialized(true);
    }
  }, [enrollmentContext, hasInitialized, registrations, preSelectedCategory]);

  // Re-init form khi chuyển tab
  useEffect(() => {
    if (!hasInitialized || !selectedCategory) return;

    const reg = registrations.find(r => r.category === selectedCategory);
    const existing = reg?.existingEnrollment ?? null;
    const courseId = reg?.courseId ?? enrollmentContext?.targetCourseId ?? 1;

    // Xác định dữ liệu prefill cho phần chung (CCCD)
    // Giờ dùng chung luôn cho mọi tab, nếu chưa có thì kế thừa
    const cccdSource = existing ?? prefillData;

    setHasSigned(false);
    setSignatureValid(false);
    setIsCommitted(false);
    clearCanvas();

    setForm(prev => {
      const vneid = existing?.hasVneid ? '***' : (prev?.vneidImgEnc || (cccdSource?.hasVneid ? '***' : ''));
      const cccdFront = existing?.hasCccdFront ? '***' : (prev?.cccdFrontEnc || (cccdSource?.hasCccdFront ? '***' : ''));
      const cccdBack = existing?.hasCccdBack ? '***' : (prev?.cccdBackEnc || (cccdSource?.hasCccdBack ? '***' : ''));
      const gplx = existing?.hasGplx ? '***' : (prev?.gplxImgEnc || (cccdSource?.hasGplx ? '***' : ''));
      const signature = existing?.hasSignature ? '***' : (prev?.signatureImgEnc || (cccdSource?.hasSignature ? '***' : ''));

      if (signature) {
        setHasSigned(true);
      }

      return {
        courseId,
        classType: selectedCategory,
        medicalExamDate: existing?.medicalExamDate ?? '',
        requestTheoryExemption: existing?.requestTheoryExemption ?? false,
        vneidImgEnc: vneid,
        cccdFrontEnc: cccdFront,
        cccdBackEnc: cccdBack,
        gplxImgEnc: gplx,
        signatureImgEnc: signature,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, hasInitialized]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm(prev => {
      const updates: any = { [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value };
      if (name === 'classType' && value !== 'A1' && value !== 'A') {
        updates.requestTheoryExemption = false;
        updates.gplxImgEnc = '';
      }
      return { ...prev, ...updates };
    });
  };

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1600;
          if (width > height) { if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; } }
          else { if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; } }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.9));
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: keyof EnrollmentForm) => {
    const file = e.target.files?.[0];
    if (file) {
      if (processingField !== null) {
        toast.warning('Vui lòng chờ', 'Đang xử lý ảnh trước, vui lòng chờ hoàn tất rồi tải ảnh tiếp theo.');
        e.target.value = '';
        return;
      }
      setProcessingField(field as string);
      toast.info('Đang xử lý', 'Đang nén và kiểm tra chất lượng ảnh...');
      const base64Image = await resizeImage(file);
      let imageType = 'CCCD';
      if (field === 'cccdBackEnc') imageType = 'CCCD_BACK';
      else if (field === 'vneidImgEnc') imageType = 'VNEID';
      else if (field === 'gplxImgEnc') imageType = 'GPLX';
      try {
        const token = localStorage.getItem('drivehub_access_token');
        const headers: HeadersInit = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await fetch('/api/v1/enrollments/validate-image', {
          method: 'POST', headers,
          body: JSON.stringify({ base64Image, imageType })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.data?.isValid) {
            setForm(prev => ({ ...prev, [field]: base64Image }));
            toast.success('Hợp lệ', 'Chất lượng ảnh đạt yêu cầu. Đang lưu tự động...');
            await submitForm(true, { [field]: base64Image });
          } else {
            toast.error('Ảnh bị từ chối', data.data?.message || 'Ảnh không hợp lệ.');
            if (data.data?.isSoftBypass) {
              setForm(prev => ({ ...prev, [field]: base64Image }));
              toast.warning('Lưu ý', 'Hệ thống đã cho phép bỏ qua cảnh báo sau nhiều lần thử. Đang lưu tự động...');
              await submitForm(true, { [field]: base64Image });
            }
          }
        } else { toast.error('Lỗi', 'Lỗi kết nối máy chủ OpenCV.'); }
      } catch { toast.error('Lỗi', 'Không thể xác thực ảnh lúc này.'); }
      finally { setProcessingField(null); }
    }
    e.target.value = '';
  };

  const openGuide = (type: string) => { setGuideType(type); setShowGuideModal(true); };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => { setIsDrawing(true); setHasSigned(true); draw(e); };
  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) { const ctx = canvas.getContext('2d'); if (ctx) ctx.beginPath(); }
  };
  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
        ctx.lineTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
        ctx.stroke(); ctx.beginPath();
        ctx.moveTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
      }
    }
  };
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasSigned(false); setSignatureValid(false);
    }
  };
  const handleStopDrawing = () => { stopDrawing(); setSignatureValid(checkSignatureDensity()); };
  const checkSignatureDensity = (): boolean => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let blackPixels = 0;
    for (let i = 0; i < imgData.length; i += 4) { if (imgData[i + 3] > 0) blackPixels++; }
    return (blackPixels / (canvas.width * canvas.height)) > 0.02;
  };

  const submitForm = async (asDraft: boolean, overrideData?: Partial<EnrollmentForm>) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      let signatureData = overrideData?.signatureImgEnc ?? form.signatureImgEnc;
      if (canvasRef.current) {
        if (checkSignatureDensity()) {
          signatureData = canvasRef.current.toDataURL('image/png');
        } else if (!asDraft) {
          toast.error('Lỗi', 'Vui lòng ký tên hợp lệ (chữ ký quá nhỏ hoặc trống).');
          return;
        }
      }
      const payload = { ...form, ...overrideData, signatureImgEnc: signatureData, isDraft: asDraft };
      
      // Remove "***" placeholders so backend doesn't try to process them
      if (payload.vneidImgEnc === '***') payload.vneidImgEnc = '';
      if (payload.cccdFrontEnc === '***') payload.cccdFrontEnc = '';
      if (payload.cccdBackEnc === '***') payload.cccdBackEnc = '';
      if (payload.gplxImgEnc === '***') payload.gplxImgEnc = '';
      if (payload.signatureImgEnc === '***') payload.signatureImgEnc = '';

      const token = localStorage.getItem('drivehub_access_token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/v1/enrollments/submit', { method: 'POST', headers, body: JSON.stringify(payload) });
      if (res.status === 202) {
        toast.warning('Lưu ý', 'Hồ sơ đã lưu, nhưng ảnh có chất lượng thấp. Đang chờ admin duyệt thủ công.');
        queryClient.invalidateQueries({ queryKey: ['enrollmentContext'] });
        queryClient.invalidateQueries({ queryKey: ['myEnrollments'] });
      } else if (res.ok) {
        toast.success('Thành công', asDraft ? 'Đã lưu nháp thành công!' : 'Nộp hồ sơ thành công. Hệ thống đang chuyển đến bộ phận xét duyệt.');
        queryClient.invalidateQueries({ queryKey: ['enrollmentContext'] });
        queryClient.invalidateQueries({ queryKey: ['myEnrollments'] });
      } else {
        const data = await res.json();
        toast.error('Lỗi', data.message || 'Có lỗi xảy ra');
      }
    } catch { toast.error('Lỗi', 'Không thể kết nối đến server'); }
    finally { setIsSubmitting(false); }
  };

  const isMotorbike = form.classType === 'A1' || form.classType === 'A';

  const isFormValid = React.useMemo(() => {
    if (isCccdInherited) {
      // CCCD đã kế thừa, chỉ cần chữ ký + cam kết
    } else {
      if (!form.cccdFrontEnc || !form.cccdBackEnc) return false;
    }
    if (isMotorbike) {
      if (!form.medicalExamDate) return false;
      if (form.requestTheoryExemption && !form.gplxImgEnc) return false;
    }
    if (!signatureValid) return false;
    if (!isCommitted) return false;
    return true;
  }, [form, isMotorbike, signatureValid, isCommitted, isCccdInherited]);

  React.useEffect(() => {
    (window as any).debugEnrollmentState = { form, isFormValid, signatureValid, isCommitted };
  }, [form, isFormValid, signatureValid, isCommitted]);

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (isLoadingEnrollment) {
    return (
      <div className="-m-4 sm:-m-6 min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-on-surface-variant text-body-md font-body-md">Đang tải hồ sơ...</p>
        </div>
      </div>
    );
  }

  // ── Chưa mua khóa học ───────────────────────────────────────────────────────
  if (!enrollmentContext?.targetCourseId && registrations.length === 0) {
    return (
      <div className="-m-4 sm:-m-6 min-h-screen bg-background p-6 flex flex-col items-center justify-center text-center">
        <div className="bg-surface p-8 rounded-xl shadow-md max-w-md border border-surface-variant">
          <div className="w-16 h-16 bg-primary-50 text-primary-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock size={32} />
          </div>
          <h2 className="text-xl font-bold text-on-surface mb-2">Chưa có khóa học nào</h2>
          <p className="text-on-surface-variant mb-6">Bạn cần đăng ký và thanh toán ít nhất một khóa học trước khi nộp hồ sơ.</p>
          <Button variant="primary" onClick={() => window.location.href = '/courses'}>
            Xem danh sách khóa học
          </Button>
        </div>
      </div>
    );
  }

  const statusInfo = profileStatus ? PROFILE_STATUS_LABELS[profileStatus] : null;

  return (
    <div className="-m-4 sm:-m-6 min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-surface border-b border-surface-variant px-6 py-4 flex items-center justify-between sticky -top-4 sm:-top-6 z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-on-surface-variant hover:text-on-surface">
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-title-md font-title-md text-on-surface">Nộp hồ sơ đăng ký khóa học</h1>
          {isReadOnly && <span className="flex items-center gap-1 text-xs bg-background text-on-surface-variant px-2 py-1 rounded-full"><Lock size={12} /> Chỉ xem</span>}
        </div>
        <button onClick={() => openGuide('Hồ Sơ')} className="flex items-center gap-2 text-primary hover:bg-blue-50 bg-surface border border-blue-200 px-4 py-2 rounded-lg font-medium text-body-md font-body-md transition-colors">
          <HelpCircle size={16} />
          Xem ảnh mẫu
        </button>
      </div>



      {/* Banner trạng thái */}
      {hasExisting && statusInfo && (
        <div className={`mx-6 mt-4 p-4 rounded-xl border-l-4 flex items-start gap-3 ${statusColorMap[statusInfo.color] ?? statusColorMap.gray}`}>
          <span className="text-xl">{statusIconMap[statusInfo.color] ?? '📄'}</span>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-semibold text-body-md font-body-md">Hồ sơ hiện tại: {statusInfo.label}</span>
              {isDraft && <span className="text-xs bg-gray-200 text-on-surface-variant px-2 py-0.5 rounded-full">Có thể chỉnh sửa</span>}
            </div>
            <p className="text-xs opacity-80">
              {isDraft
                ? 'Bản nháp của bạn đã được tải. Chỉnh sửa và nộp khi sẵn sàng.'
                : profileStatus === 'PENDING_SALE_REVIEW'
                  ? 'Hồ sơ đang được nhân viên xem xét. Bạn không thể chỉnh sửa lúc này.'
                  : profileStatus === 'REJECTED'
                    ? 'Hồ sơ có sai sót. Vui lòng cập nhật lại thông tin/hình ảnh và nộp lại.'
                    : 'Hồ sơ đã được xử lý. Thông tin bên dưới chỉ để xem.'}
            </p>
            {profileStatus === 'REJECTED' && existingEnrollment?.rejectionReason && (
              <div className="mt-2 p-2 bg-red-100 rounded text-sm text-red-800">
                <span className="font-semibold">Lý do từ chối:</span> {existingEnrollment.rejectionReason}
              </div>
            )}
            {existingEnrollment?.createdAt && (
              <p className="text-xs opacity-60 mt-0.5">Nộp lúc: {new Date(existingEnrollment.createdAt).toLocaleString('vi-VN')}</p>
            )}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">

            {/* Thông tin chung */}
            <div className="bg-surface p-6 rounded-xl border border-surface-variant shadow-md">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <User className="text-on-surface" size={24} />
                  <h2 className="text-title-md font-title-md text-on-surface">Thông tin chung</h2>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-label-md font-label-md text-on-surface-variant uppercase mb-3">Ảnh CCCD/CMND & VNeID</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <NewImageUploadField label="Tải lên mặt trước" subLabel="Hỗ trợ JPG, PNG" field="cccdFrontEnc" value={form.cccdFrontEnc} onChange={handleImageUpload} isLoading={processingField === 'cccdFrontEnc'} disabled={isReadOnly} />
                    <NewImageUploadField label="Tải lên mặt sau" subLabel="Hỗ trợ JPG, PNG" field="cccdBackEnc" value={form.cccdBackEnc} onChange={handleImageUpload} isLoading={processingField === 'cccdBackEnc'} disabled={isReadOnly} />
                    <NewImageUploadField label="Ảnh VNeID" subLabel="Tùy chọn" field="vneidImgEnc" value={form.vneidImgEnc} onChange={handleImageUpload} isLoading={processingField === 'vneidImgEnc'} disabled={isReadOnly} />
                  </div>
                </div>
              </div>
            </div>

            {/* Thông tin khóa học */}
            <div className="bg-surface p-6 rounded-xl border border-surface-variant shadow-md">
              <div className="flex items-center gap-2 mb-6">
                <Car className="text-on-surface" size={24} />
                <h2 className="text-title-md font-title-md text-on-surface">Thông tin khóa học</h2>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-label-md font-label-md text-on-surface-variant uppercase mb-2">Loại khóa học</label>
                  <input
                    type="text"
                    value={CATEGORY_LABEL[form.classType] ?? form.classType}
                    disabled
                    className="h-[40px] px-sm border border-surface-variant rounded bg-surface-container text-on-surface-variant cursor-not-allowed w-full"
                  />
                </div>

                {isMotorbike && (
                  <div>
                    <label className="block text-label-md font-label-md text-on-surface-variant uppercase mb-2">Ngày Khám Sức Khỏe</label>
                    <DatePicker
                      value={form.medicalExamDate}
                      onChange={(date) => setForm(prev => ({ ...prev, medicalExamDate: date }))}
                    />
                  </div>
                )}

                {isMotorbike && (
                  <>
                    <label className="flex items-center space-x-3 cursor-pointer mt-4">
                      <input type="checkbox" name="requestTheoryExemption" checked={form.requestTheoryExemption} onChange={handleInputChange} disabled={isReadOnly}
                        className="w-4 h-4 text-primary border-strong rounded focus:ring-blue-500 disabled:cursor-not-allowed" />
                      <span className={`text-body-md font-body-md ${isReadOnly ? 'text-disabled' : 'text-on-surface-variant'}`}>Miễn thi lý thuyết (Đã có GPLX ô tô)</span>
                    </label>
                    {form.requestTheoryExemption && (
                      <div className="mt-4">
                        <label className="block text-label-md font-label-md text-on-surface-variant uppercase mb-3">Ảnh GPLX</label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <NewImageUploadField label="Ảnh GPLX" subLabel="Hỗ trợ JPG, PNG" field="gplxImgEnc" value={form.gplxImgEnc} onChange={handleImageUpload} isLoading={processingField === 'gplxImgEnc'} disabled={isReadOnly} />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-1 space-y-6">

            {/* Chữ ký điện tử */}
            <div className="bg-surface p-6 rounded-xl border border-surface-variant shadow-md">
              <div className="flex items-center gap-2 mb-6">
                <PenTool className="text-on-surface" size={24} />
                <h2 className="text-title-md font-title-md text-on-surface">Chữ ký điện tử</h2>
              </div>

              {isReadOnly ? (
                <div className="relative border border-surface-variant rounded-xl overflow-hidden bg-background mb-4 h-48 flex items-center justify-center">
                  <p className="text-body-md font-body-md text-disabled">Chữ ký đã được lưu (không thể chỉnh sửa)</p>
                </div>
              ) : (
                <div className="relative border border-surface-variant rounded-xl overflow-hidden bg-surface mb-4">
                  <canvas ref={canvasRef} className="w-full h-48 cursor-crosshair touch-none" width={400} height={200}
                    onMouseDown={startDrawing} onMouseUp={handleStopDrawing} onMouseOut={handleStopDrawing} onMouseMove={draw} />
                  <button onClick={clearCanvas} className="absolute bottom-2 right-2 px-3 py-1 bg-background text-on-surface-variant text-xs font-medium rounded hover:bg-gray-200 transition-colors">Xóa</button>
                </div>
              )}
              {!isReadOnly && hasSigned && !signatureValid && (
                <p className="text-xs text-amber-600 mb-2 flex items-center gap-1"><span>⚠</span> Chữ ký quá nhỏ, vui lòng ký to hơn hoặc rõ hơn.</p>
              )}
              {signatureValid && (
                <p className="text-xs text-green-600 mb-2 flex items-center gap-1"><span>✓</span> Chữ ký hợp lệ.</p>
              )}
              <p className="text-xs text-on-surface-variant leading-relaxed">Vui lòng ký tên của bạn vào khung trên. Chữ ký này sẽ được dùng trên hồ sơ gốc.</p>
            </div>

            <div className="flex items-start space-x-2 bg-surface p-4 rounded-xl border border-surface-variant shadow-md mt-4">
              <input type="checkbox" id="liability" checked={isCommitted} onChange={(e) => setIsCommitted(e.target.checked)}
                className="rounded mt-1 text-primary border-strong focus:ring-blue-500" />
              <label htmlFor="liability" className="text-body-md font-body-md text-on-surface-variant cursor-pointer">
                Tôi cam kết thông tin cung cấp là chính xác và chịu trách nhiệm trước pháp luật.
              </label>
            </div>

            {/* Lưu ý khi nộp */}
            <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-primary text-white p-1 rounded-full"><Info size={16} /></div>
                <h2 className="text-body-md font-body-md font-bold text-blue-900">Lưu ý khi nộp</h2>
              </div>
              <ul className="text-xs text-on-surface-variant space-y-2 list-disc pl-5">
                <li>Hình ảnh phải rõ nét, không bị chói sáng.</li>
                <li>Hệ thống OpenCV sẽ tự động kiểm tra CCCD.</li>
                <li>Kiểm tra kỹ thông tin trước khi nộp.</li>
                {isCccdInherited && <li className="text-green-700 font-medium">Thông tin CCCD được kế thừa từ hồ sơ {prefillData?.classType}.</li>}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      {!isReadOnly && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-surface-variant p-4 flex justify-end z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <div className="max-w-7xl mx-auto w-full flex justify-end gap-3 px-6">
            <Button variant="outline" onClick={() => submitForm(true)} disabled={isSubmitting}>
              {isSubmitting ? 'Đang lưu...' : 'Lưu Nháp'}
            </Button>
            <Button variant="primary" onClick={() => submitForm(false)} leftIcon={isSubmitting ? undefined : <Send size={16} />} disabled={!isFormValid || isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" />
                  Đang nộp...
                </span>
              ) : 'Ký & Nộp Hồ Sơ'}
            </Button>
          </div>
        </div>
      )}

      <Modal open={showGuideModal} onClose={() => setShowGuideModal(false)} title={`Hướng dẫn chụp ảnh ${guideType}`}>
        <div className="space-y-4">
          <p>Để hệ thống tự động duyệt nhanh nhất, vui lòng lưu ý:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Ảnh phải rõ nét, không bị mờ (chống rung tay).</li>
            <li>Không bị lóa sáng bởi đèn flash (Mật độ điểm sáng &lt; 10%).</li>
            <li>Ảnh chụp vuông góc, đầy đủ 4 góc của giấy tờ.</li>
            {guideType === 'VNeID' && <li>Đối với ảnh VNeID chụp màn hình, tỷ lệ khung hình phải đảm bảo &gt;= 1.5.</li>}
          </ul>
          <div className="flex justify-end pt-4">
            <Button variant="primary" onClick={() => setShowGuideModal(false)}>Đã Hiểu</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


// Helper Component
function NewImageUploadField({
  label, subLabel, field, value, onChange, isLoading = false, disabled = false
}: {
  label: string; subLabel: string; field: any; value: string;
  onChange: any; isLoading?: boolean; disabled?: boolean;
}) {
  const [fetchedImage, setFetchedImage] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    if (value === '***' && !fetchedImage) {
      const fetchImage = async () => {
        try {
          const token = localStorage.getItem('drivehub_access_token');
          const res = await fetch(`/api/v1/enrollments/images/${field}`, {
             headers: { 'Authorization': `Bearer ${token}` }
          });
          if (!res.ok) {
             console.error(`API fail for ${field}. Status: ${res.status}`);
             return;
          }
          const data = await res.json();
          if (data && (data.data || data.result)) {
             setFetchedImage(data.data || data.result);
          } else {
             console.error('API returned ok but no image data', data);
          }
        } catch (e: any) {
          console.error('Failed to fetch image:', e);
        }
      };
      fetchImage();
    }
  }, [value, field, fetchedImage]);

  const displayValue = value === '***' ? fetchedImage || '***' : value;

  return (
    <>
      <div className={`border border-dashed rounded-xl p-6 flex flex-col items-center justify-center relative transition-colors h-full ${isLoading ? 'border-blue-300 bg-blue-50/50' : disabled ? 'border-surface-variant bg-background opacity-60' : 'border-strong bg-background/50 hover:bg-background'
        }`}>
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
            <p className="text-xs font-medium text-primary text-center">Đang xử lý ảnh...</p>
          </div>
        ) : displayValue ? (
          <div className="relative w-full h-32 mb-2 border border-surface-variant rounded overflow-hidden group">
            {displayValue === '***' ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-green-50/50 text-green-700">
                <CheckCircle size={32} className="mb-2 opacity-80" />
                <span className="text-sm font-medium">Đã lưu an toàn</span>
              </div>
            ) : (
              <>
                <img src={displayValue} alt="Preview" className="w-full h-full object-contain bg-black/5" />
                <div className="absolute inset-0 bg-black/5 flex items-center justify-center">
                  <CheckCircle className="text-green-500 bg-surface rounded-full" size={24} />
                </div>
              </>
            )}
            {!disabled && (
              <div className="absolute bottom-2 right-2 flex gap-2">
                {displayValue !== '***' && (
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setIsPreviewOpen(true); }}
                    className="text-xs text-white bg-blue-600/80 px-2 py-1 rounded cursor-pointer hover:bg-blue-600"
                  >
                    Xem ảnh
                  </button>
                )}
                <label className="text-xs text-white bg-black/60 px-2 py-1 rounded cursor-pointer hover:bg-black/80">
                  Thay đổi
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => { setFetchedImage(null); onChange(e, field); }} />
                </label>
              </div>
            )}
          </div>
        ) : (
          <label className={`flex flex-col items-center text-on-surface-variant w-full h-full justify-center min-h-[128px] ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
            <div className="bg-surface p-2 rounded-xl shadow-md border border-surface-variant mb-3">
              <Camera size={24} className="text-on-surface-variant" />
            </div>
            <span className="text-body-md font-body-md font-semibold mb-1 text-center">{label}</span>
            <span className="text-xs text-on-surface-variant text-center">{subLabel}</span>
            {!disabled && <input type="file" className="hidden" accept="image/*" onChange={(e) => onChange(e, field)} />}
          </label>
        )}
      </div>

      {isPreviewOpen && displayValue && displayValue !== '***' && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIsPreviewOpen(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh] w-full h-full flex items-center justify-center">
            <img 
              src={displayValue} 
              alt="Preview Full" 
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <button 
              className="absolute top-4 right-4 text-white bg-black/50 hover:bg-black/80 rounded-full w-10 h-10 flex items-center justify-center text-xl pb-1"
              onClick={() => setIsPreviewOpen(false)}
            >
              x
            </button>
          </div>
        </div>
      )}
    </>
  );
}
