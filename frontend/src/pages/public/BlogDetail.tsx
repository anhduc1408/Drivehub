import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { usePublicBlog } from '@/hooks/useBlog';
import { useCreatePublicLead, useActiveCourses } from '@/hooks/useLead';
import { useToast } from '@/hooks';
import { Button, PageLoading, ErrorState, LoadingSpinner } from '@/components/ui';
import { Calendar, User, Eye, ArrowLeft, Share2, Sparkles, Phone, Mail, FileText, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';

interface ConsultationFormInput {
  name: string;
  phone: string;
  email?: string;
  courseId: string;
  timeToCall?: string;
  note?: string;
}

export default function BlogDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const blogId = Number(id);
  const { success: toastSuccess, error: toastError, warning: toastWarning } = useToast();

  const { data: blog, isLoading, error } = usePublicBlog(blogId);
  const { data: courses } = useActiveCourses();
  const createLeadMutation = useCreatePublicLead();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ConsultationFormInput>({
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      courseId: '',
      timeToCall: '',
      note: ''
    }
  });

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: blog?.title,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toastSuccess('Thành công', 'Đã sao chép liên kết bài viết vào bộ nhớ tạm!');
    }
  };

  const onSubmitForm = async (data: ConsultationFormInput) => {
    try {
      await createLeadMutation.mutateAsync({
        name: data.name,
        phone: data.phone,
        email: data.email || undefined,
        courseId: Number(data.courseId),
        timeToCall: data.timeToCall || undefined,
        note: data.note || undefined
      });
      toastSuccess(
        'Gửi thành công',
        'Yêu cầu tư vấn của bạn đã được tiếp nhận! Chúng tôi sẽ liên hệ trong thời gian sớm nhất.'
      );
      reset();
    } catch (err: any) {
      const responseData = err?.response?.data;
      if (responseData?.code === 1124) {
        toastWarning('Bạn đã gửi yêu cầu', responseData.message);
      } else {
        toastError('Thất bại', responseData?.message || 'Có lỗi xảy ra khi gửi yêu cầu tư vấn.');
      }
    }
  };

  if (isLoading) {
    return <PageLoading />;
  }

  if (error || !blog) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24">
        <ErrorState
          title="Không tìm thấy bài viết"
          message="Bài viết không tồn tại hoặc đã bị ẩn khỏi trang tin công khai."
        />
        <div className="flex justify-center mt-6">
          <Button onClick={() => navigate('/blogs')} className="flex items-center gap-2">
            <ArrowLeft size={16} />
            <span>Quay lại danh sách</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-neutral-50 min-h-screen py-10 px-6 md:px-12">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between border-b border-neutral-200 pb-4 shrink-0">
          <div className="flex items-center gap-2 text-xs md:text-sm text-neutral-500 font-medium">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <span>/</span>
            <Link to="/blogs" className="hover:text-primary transition-colors">Tin tức</Link>
            <span>/</span>
            <span className="text-neutral-900 font-semibold truncate max-w-[150px] md:max-w-xs">{blog.title}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/blogs')}
            className="flex items-center gap-2 text-neutral-600 border-neutral-300 hover:bg-neutral-100"
          >
            <ArrowLeft size={14} />
            <span>Quay lại</span>
          </Button>
        </div>

        {/* Article Container */}
        <article className="bg-surface border border-neutral-200 rounded-3xl p-6 md:p-10 shadow-md space-y-6">
          {/* Header */}
          <div className="space-y-4">
            <span className="inline-flex items-center bg-blue-50 text-blue-700 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wide">
              {blog.category}
            </span>
            <h1 className="text-2xl md:text-4xl font-extrabold text-neutral-900 leading-snug tracking-tight">
              {blog.title}
            </h1>

            {/* Meta tags */}
            <div className="flex flex-wrap items-center gap-4 text-xs md:text-sm text-neutral-400 border-y border-neutral-100 py-3.5 mt-4 shrink-0">
              <span className="flex items-center gap-1.5 font-medium text-neutral-700">
                <User size={15} className="text-neutral-400" />
                Đăng bởi: <strong>{blog.authorName}</strong>
              </span>
              <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full hidden md:inline" />
              <span className="flex items-center gap-1.5">
                <Calendar size={15} />
                Ngày đăng: {format(new Date(blog.createdAt), 'dd/MM/yyyy HH:mm')}
              </span>
              <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full hidden md:inline" />
              <span className="flex items-center gap-1.5">
                <Eye size={15} />
                {blog.viewCount} lượt xem
              </span>

              <button
                onClick={handleShare}
                className="ml-auto flex items-center gap-1 text-primary hover:text-blue-800 font-semibold cursor-pointer text-xs md:text-sm"
                title="Chia sẻ bài viết"
              >
                <Share2 size={15} />
                <span>Chia sẻ</span>
              </button>
            </div>
          </div>

          {/* Featured/Cover Image */}
          {blog.thumbnail && (
            <div className="w-full max-h-[420px] rounded-2xl overflow-hidden border border-neutral-200 shadow-inner bg-neutral-100">
              <img src={blog.thumbnail} alt={blog.title} className="w-full h-full object-cover" />
            </div>
          )}

          {/* Sanitized HTML Content Body */}
          <div
            className="prose md:prose-lg max-w-none text-neutral-800 leading-relaxed font-normal pt-4"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />
        </article>

        {/* Dynamic Eye-catching Consultation Request Form */}
        <section className="bg-white border border-neutral-200 shadow-xl rounded-3xl p-6 md:p-10 space-y-6 relative overflow-hidden">
          {/* Top Decorative bar */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" />

          <div className="space-y-2">
            <h2 className="text-xl md:text-2xl font-extrabold text-neutral-900 flex items-center gap-2">
              <Sparkles size={22} className="text-amber-500 animate-spin" style={{ animationDuration: '4s' }} />
              <span>Đăng ký nhận tư vấn khóa học lái xe</span>
            </h2>
            <p className="text-sm text-neutral-500 max-w-2xl leading-relaxed">
              Bạn đang tìm kiếm khóa học lái xe phù hợp? Để lại thông tin liên lạc ngay dưới đây, đội ngũ tư vấn viên của DriveHub sẽ hỗ trợ giải đáp mọi thắc mắc và đề xuất lịch học tốt nhất cho bạn.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Họ tên */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-3.5 text-neutral-400" />
                  <Controller
                    name="name"
                    control={control}
                    rules={{ required: 'Họ tên không được để trống' }}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        placeholder="Nhập họ và tên của bạn..."
                        className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 bg-neutral-50/50 text-neutral-800 ${
                          errors.name ? 'border-rose-500 focus:ring-rose-200' : 'border-neutral-300 focus:ring-blue-200 focus:border-blue-500'
                        }`}
                      />
                    )}
                  />
                </div>
                {errors.name && <p className="text-xs font-semibold text-rose-500 mt-1">{errors.name.message}</p>}
              </div>

              {/* Số điện thoại */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">
                  Số điện thoại <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3.5 text-neutral-400" />
                  <Controller
                    name="phone"
                    control={control}
                    rules={{
                      required: 'Số điện thoại không được để trống',
                      pattern: { value: /^[0-9+ ]+$/, message: 'Số điện thoại chỉ được chứa số' }
                    }}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="tel"
                        placeholder="Nhập số điện thoại..."
                        className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 bg-neutral-50/50 text-neutral-800 ${
                          errors.phone ? 'border-rose-500 focus:ring-rose-200' : 'border-neutral-300 focus:ring-blue-200 focus:border-blue-500'
                        }`}
                      />
                    )}
                  />
                </div>
                {errors.phone && <p className="text-xs font-semibold text-rose-500 mt-1">{errors.phone.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Khóa học */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">
                  Khóa học quan tâm <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="courseId"
                  control={control}
                  rules={{ required: 'Vui lòng chọn khóa học bạn quan tâm' }}
                  render={({ field }) => (
                    <select
                      {...field}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 bg-white text-neutral-800 font-medium ${
                        errors.courseId ? 'border-rose-500 focus:ring-rose-200' : 'border-neutral-300 focus:ring-blue-200 focus:border-blue-500'
                      }`}
                    >
                      <option value="">-- Chọn khóa học --</option>
                      {courses?.map((c) => (
                        <option key={c.courseId} value={c.courseId}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                />
                {errors.courseId && <p className="text-xs font-semibold text-rose-500 mt-1">{errors.courseId.message}</p>}
              </div>

              {/* Ngày hẹn gọi lại */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">
                  Thời gian hẹn liên hệ (Ngày/Giờ)
                </label>
                <div className="relative">
                  <Calendar size={16} className="absolute left-3 top-3.5 text-neutral-400" />
                  <Controller
                    name="timeToCall"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        placeholder="Ví dụ: Chiều thứ 2, hoặc 15/06/2026..."
                        className="w-full pl-10 pr-4 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 bg-neutral-50/50 text-neutral-800"
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">
                  Địa chỉ Email
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-3.5 text-neutral-400" />
                  <Controller
                    name="email"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="email"
                        placeholder="Nhập địa chỉ email (không bắt buộc)..."
                        className="w-full pl-10 pr-4 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 bg-neutral-50/50 text-neutral-800"
                      />
                    )}
                  />
                </div>
              </div>

              {/* Chú thích thêm */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">
                  Lời nhắn hoặc câu hỏi cần giải đáp thêm
                </label>
                <div className="relative">
                  <FileText size={16} className="absolute left-3 top-3 text-neutral-400" />
                  <Controller
                    name="note"
                    control={control}
                    render={({ field }) => (
                      <textarea
                        {...field}
                        rows={3}
                        placeholder="Nhập bất kỳ câu hỏi nào bạn đang thắc mắc tại đây..."
                        className="w-full pl-10 pr-4 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 text-neutral-800"
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={createLeadMutation.isPending}
                className="bg-blue-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-blue-700 shadow-md transition-all flex items-center gap-2"
              >
                {createLeadMutation.isPending ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Đang gửi yêu cầu...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Gửi yêu cầu tư vấn</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
