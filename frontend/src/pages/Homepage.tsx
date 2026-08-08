import { Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { ROUTES } from '@/constants';
import { Button, LoadingSpinner } from '@/components/ui';
import { ArrowRight, Clock, CheckCircle2, Calendar, User, Eye, BookOpen, Sparkles, Phone, Mail, FileText } from 'lucide-react';
import PublicHeader from '@/components/public/PublicHeader';
import PublicFooter from '@/components/public/PublicFooter';
import { usePublicBlogs } from '@/hooks/useBlog';
import { useCreatePublicLead, useActiveCourses } from '@/hooks/useLead';
import { useToast } from '@/hooks';
import { format } from 'date-fns';

interface ConsultationFormInput {
  name: string;
  phone: string;
  email?: string;
  courseId: string;
  timeToCall?: string;
  note?: string;
}

export default function Homepage() {
  const { data: blogsRes } = usePublicBlogs({ page: 1, size: 3 });
  const { success: toastSuccess, error: toastError, warning: toastWarning } = useToast();
  const createLeadMutation = useCreatePublicLead();
  const { data: courses } = useActiveCourses();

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

  const stripHtml = (html: string) => {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '');
  };

  const blogs = blogsRes?.data ?? [];

  return (
    <div className="bg-background text-on-background font-body-md min-h-screen flex flex-col antialiased">
      <PublicHeader />

      <main className="flex-grow pt-20">
        {/* HeroBanner */}
        <section className="relative min-h-[600px] flex items-center px-4 md:px-8 py-16 md:py-24 overflow-hidden">
          <div className="absolute inset-0 z-0 bg-neutral-900">
            <img alt="Car driving on wet road" className="w-full h-full object-cover opacity-40 mix-blend-overlay" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC6_TcATIvtXYTAvZUdkaWTnRTTuscJea5GoUa6mfyoNYuHZguTKJX2HVbRF51HMDze0h9CgJmr6mVyePIgsuyQIr1m3jmXjwS6kXJyAZ6eaBFNMzVVTuVDOahdPXycCtk5OQ5msw47ASFnZn5TOHaCdHaO-5FzUPZJqS7Qs-pWrt3H70E_BOQOB9onGZoQohqFb4wpXTTVpOXZKO-e8O0lSLoLOgwcnoyOIoG8X1_-bLRUod1ReaMdkVcAVOyTot8rCchZw7pQdtFq" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-primary/40"></div>
          </div>
          <div className="relative z-10 w-full max-w-7xl mx-auto text-white">
            <div className="max-w-2xl">
              <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
                Làm Chủ Tay Lái - Vững Bước Tương Lai
              </h1>
              <p className="text-lg text-primary-100 mb-8">
                Đào tạo lái xe chuyên nghiệp với quy trình chuẩn mực. Cam kết chất lượng, an toàn và tự tin sau tay lái.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button size="lg" className="bg-surface text-primary-900 hover:bg-neutral-100 border-0 shadow-lg" rightIcon={<ArrowRight size={20} />}>
                  Đăng ký ngay
                </Button>
                <Button size="lg" variant="outline" className="bg-transparent border-2 border-white/20 text-white hover:bg-surface/10">
                  Tìm hiểu thêm
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* AboutCenterInfo */}
        <section className="py-16 md:py-24 px-4 md:px-8 bg-surface">
          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold text-on-background mb-4">
                  Về Trần Long DriveHub
                </h2>
                <p className="text-base text-on-surface-variant mb-6">
                  Sứ mệnh của chúng tôi là trang bị cho học viên không chỉ kỹ năng lái xe an toàn mà còn là sự tự tin và kiến thức pháp luật vững vàng. Với cơ sở vật chất hiện đại và đội ngũ giảng viên tận tâm, Trần Long DriveHub tự hào là trung tâm đào tạo lái xe hàng đầu.
                </p>
                <div className="grid grid-cols-2 gap-6 mt-8">
                  <div className="bg-surface p-6 rounded-xl shadow-md border border-outline-variant">
                    <div className="text-primary-600 text-4xl font-bold mb-2">10k+</div>
                    <div className="text-sm font-medium text-on-surface-variant">Học viên tốt nghiệp</div>
                  </div>
                  <div className="bg-surface p-6 rounded-xl shadow-md border border-outline-variant">
                    <div className="text-primary-600 text-4xl font-bold mb-2">98%</div>
                    <div className="text-sm font-medium text-on-surface-variant">Tỷ lệ đỗ ngay</div>
                  </div>
                </div>
              </div>
              <div className="relative h-[400px] rounded-xl overflow-hidden shadow-lg">
                <img alt="Driving instructor" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuA_XhxBHGHJTiJN9oHXj0VD7p2U-5a8o09DzpOw1h7D0xAo-WcsWh31Pw_DAmgt4jO5gIkZoh-P2FlqmGpF6wOgdg26zzkVApZsTaxAXM8WWXkNoTXNNRGm6oF3BEqY2WfushapeBlZutghZ1-ryJ_U7YZ7n5sxO-li_drZmrvDx6__kB1WnkMih3quWyNSavXlOJJMRleElRDbtGfliuDmC12xD_NEk1VHnb0WL8AbO6KjbJQgvH6Z7_3Qswd2SkEkqt9ADi95BodM" />
              </div>
            </div>
          </div>
        </section>

        {/* CourseShowcase */}
        <section className="py-16 md:py-24 px-4 md:px-8 bg-surface-variant">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-on-background mb-4">Các Khóa Học Nổi Bật</h2>
              <p className="text-base text-on-surface-variant max-w-2xl mx-auto">Chọn lộ trình phù hợp với mục tiêu của bạn. Mọi khóa học đều bao gồm thực hành sa hình và đường trường.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {/* Card 1 */}
              <div className="bg-surface rounded-xl border border-outline-variant p-8 shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary-50 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:bg-primary-100 transition-colors"></div>
                <div className="mb-6 relative z-10">
                  <span className="inline-block bg-primary-100 text-primary-800 text-xs font-bold px-3 py-1 rounded-full mb-4">Số Tự Động</span>
                  <h3 className="text-2xl font-bold text-on-surface">Hạng B1</h3>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-primary-600">12.5M</span>
                    <span className="text-sm font-medium text-on-surface-variant">VNĐ</span>
                  </div>
                </div>
                <div className="flex-grow space-y-4 mb-8">
                  <div className="flex items-start gap-3">
                    <Clock className="text-primary-600 mt-0.5" size={20} />
                    <span className="text-sm text-on-surface-variant">Thời gian: 3 tháng</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-primary-600 mt-0.5" size={20} />
                    <span className="text-sm text-on-surface-variant">Học 1 kèm 1 thực hành</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-primary-600 mt-0.5" size={20} />
                    <span className="text-sm text-on-surface-variant">Xe đời mới Vios, Accent</span>
                  </div>
                </div>
                <Button fullWidth className="mt-auto">Đăng ký B1</Button>
              </div>

              {/* Card 2 */}
              <div className="bg-primary-950 rounded-xl border border-primary-900 p-8 shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col relative overflow-hidden transform scale-105 z-10">
                <div className="absolute top-0 right-0 w-32 h-32 bg-surface/5 rounded-bl-full -mr-4 -mt-4"></div>
                <div className="absolute top-4 right-4 bg-warning-500 text-white text-[10px] font-bold px-2 py-1 rounded-sm uppercase tracking-wider shadow-md">Phổ biến nhất</div>
                <div className="mb-6 relative z-10 text-white">
                  <span className="inline-block bg-surface/20 text-white text-xs font-bold px-3 py-1 rounded-full mb-4">Số Sàn</span>
                  <h3 className="text-2xl font-bold text-white">Hạng B2</h3>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-white">14.0M</span>
                    <span className="text-sm font-medium text-primary-200">VNĐ</span>
                  </div>
                </div>
                <div className="flex-grow space-y-4 mb-8 text-primary-100">
                  <div className="flex items-start gap-3">
                    <Clock className="text-primary-300 mt-0.5" size={20} />
                    <span className="text-sm">Thời gian: 3.5 tháng</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-primary-300 mt-0.5" size={20} />
                    <span className="text-sm">Thực hành đường trường 800km</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-primary-300 mt-0.5" size={20} />
                    <span className="text-sm">Hỗ trợ đưa đón điểm thi</span>
                  </div>
                </div>
                <Button fullWidth className="bg-surface text-primary-900 hover:bg-neutral-100 mt-auto border-0">
                  Đăng ký B2
                </Button>
              </div>

              {/* Card 3 */}
              <div className="bg-surface rounded-xl border border-outline-variant p-8 shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col relative overflow-hidden group">
                <div className="mb-6 relative z-10">
                  <span className="inline-block bg-primary-100 text-primary-800 text-xs font-bold px-3 py-1 rounded-full mb-4">Xe Tải</span>
                  <h3 className="text-2xl font-bold text-on-surface">Hạng C</h3>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-primary-600">16.5M</span>
                    <span className="text-sm font-medium text-on-surface-variant">VNĐ</span>
                  </div>
                </div>
                <div className="flex-grow space-y-4 mb-8">
                  <div className="flex items-start gap-3">
                    <Clock className="text-primary-600 mt-0.5" size={20} />
                    <span className="text-sm text-on-surface-variant">Thời gian: 6 tháng</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-primary-600 mt-0.5" size={20} />
                    <span className="text-sm text-on-surface-variant">Dành cho người lái xe kinh doanh</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-primary-600 mt-0.5" size={20} />
                    <span className="text-sm text-on-surface-variant">Thực hành trên xe Isuzu, Hino</span>
                  </div>
                </div>
                <Button fullWidth className="mt-auto">Đăng ký C</Button>
              </div>
            </div>
          </div>
        </section>

        {/* BlogShowcase */}
        {blogs.length > 0 && (
          <section className="py-16 md:py-24 px-4 md:px-8 bg-surface">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-on-background mb-4">Tin tức & Góc chia sẻ</h2>
                <p className="text-base text-on-surface-variant max-w-2xl mx-auto">
                  Cập nhật các tin tức hoạt động, kinh nghiệm học và mẹo thi bằng lái xe mới nhất tại Trần Long DriveHub.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-8">
                {blogs.map((blog) => (
                  <article
                    key={blog.blogId}
                    className="bg-white rounded-xl border border-outline-variant p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col h-[420px] group cursor-pointer"
                  >
                    {/* Thumbnail */}
                    <div className="relative h-44 -mx-6 -mt-6 mb-6 bg-neutral-100 overflow-hidden shrink-0 rounded-t-xl">
                      {blog.thumbnail ? (
                        <img
                          src={blog.thumbnail}
                          alt={blog.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-400">
                          <BookOpen size={48} className="stroke-[1.2]" />
                        </div>
                      )}
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-gray-700 px-2.5 py-0.5 rounded text-xs font-semibold flex items-center gap-1 shadow-sm border border-gray-200">
                        <Eye size={11} className="text-gray-400" />
                        {blog.viewCount} lượt xem
                      </div>
                    </div>

                    {/* Category */}
                    <div className="mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 border border-blue-100">
                        {blog.category}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-bold text-on-surface group-hover:text-primary-600 line-clamp-2 leading-snug transition-colors mb-2">
                      {blog.title}
                    </h3>

                    {/* Description */}
                    <p className="text-sm text-on-surface-variant line-clamp-2 mb-6 flex-grow leading-relaxed">
                      {stripHtml(blog.content)}
                    </p>

                    {/* Footer / CTA */}
                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-outline-variant/50 mt-auto">
                      <div className="min-w-0 text-xs text-on-surface-variant font-medium">
                        <p className="font-semibold text-on-surface truncate">{blog.authorName}</p>
                        <p className="mt-0.5">{format(new Date(blog.createdAt), 'dd/MM/yyyy')}</p>
                      </div>
                      <Link
                        to={`/blogs/${blog.blogId}`}
                        className="shrink-0 px-3 py-1.5 border border-outline text-on-surface text-sm font-medium rounded-md hover:bg-neutral-50 transition-colors"
                      >
                        Xem chi tiết
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {/* View all CTA */}
              <div className="text-center mt-12">
                <Link to={ROUTES.BLOG_LIST}>
                  <Button variant="outline" rightIcon={<ArrowRight size={16} />}>
                    Xem tất cả bài viết
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        )}
        {/* Dynamic Eye-catching Consultation Request Form */}
        <section className="py-16 md:py-24 px-4 md:px-8 bg-surface-variant/40 border-t border-outline-variant">
          <div className="max-w-4xl mx-auto bg-white border border-neutral-200 shadow-xl rounded-3xl p-6 md:p-10 space-y-6 relative overflow-hidden">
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
                          className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 bg-neutral-50/50 text-neutral-800 border-neutral-300 focus:ring-blue-200 focus:border-blue-500`}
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
                          className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 bg-neutral-50/50 text-neutral-800 border-neutral-300 focus:ring-blue-200 focus:border-blue-500`}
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
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 bg-white text-neutral-800 font-medium border-neutral-300 focus:ring-blue-200 focus:border-blue-500`}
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
        </div>
      </section>
      </main>

      <PublicFooter />
    </div>
  );
}
