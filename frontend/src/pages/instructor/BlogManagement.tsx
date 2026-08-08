import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store';
import { ROUTES } from '@/constants';
import {
  useBlogs,
  useCreateBlog,
  useUpdateBlog,
  useDeleteBlog,
  useReviewBlog
} from '@/hooks/useBlog';
import { useToast, useConfirm } from '@/hooks';
import {
  Table,
  Button,
  Modal,
  Badge,
  Pagination,
  LoadingSpinner,
  EmptyState,
  ConfirmDialog
} from '@/components/ui';
import { WysiwygEditor } from '@/components/ui/WysiwygEditor';
import type { Blog, BlogRequest } from '@/types/blog';
import type { TableColumn } from '@/types';
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  FileText,
  AlertTriangle,
  Calendar,
  User
} from 'lucide-react';
import { format } from 'date-fns';

const CATEGORIES = ['Tin tức', 'Mẹo lái xe', 'Đào tạo', 'Sự kiện', 'Thông báo'];

interface BlogFormInput {
  title: string;
  category: string;
  content: string;
  thumbnail: string;
  publishNow: boolean;
}

export default function BlogManagement() {
  const { user: currentUser, currentActiveRole } = useAuthStore();
  const { success: toastSuccess, error: toastError } = useToast();
  const { confirmProps, confirm } = useConfirm();

  // Tab State
  const [activeTab, setActiveTab] = useState<'all' | 'mine' | 'pending'>('all');

  // Search & Filters State
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals & Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [viewingBlog, setViewingBlog] = useState<Blog | null>(null);
  const [reviewingBlog, setReviewingBlog] = useState<Blog | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  const isOwnerOrManager = currentActiveRole === 'OWNER' || currentActiveRole === 'MANAGER';

  // React Hook Form
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isSubmitting }
  } = useForm<BlogFormInput>({
    defaultValues: {
      title: '',
      category: '',
      content: '',
      thumbnail: '',
      publishNow: false
    }
  });

  // Query parameters
  const queryParams = {
    page,
    size: 10,
    search: search || undefined,
    category: categoryFilter || undefined,
    status: activeTab === 'pending' ? 'PENDING' : (statusFilter || undefined),
    mineOnly: activeTab === 'mine' ? true : undefined
  };

  const { data: blogsRes, isLoading: isBlogsLoading } = useBlogs(queryParams);

  // Mutations
  const createBlogMutation = useCreateBlog();
  const updateBlogMutation = useUpdateBlog();
  const deleteBlogMutation = useDeleteBlog();
  const reviewBlogMutation = useReviewBlog();

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const totalElements = blogsRes?.totalElements ?? 0;

  // Open Form for Create
  const handleCreateOpen = () => {
    setEditingBlog(null);
    setSelectedFile(null);
    setImagePreview('');
    reset({
      title: '',
      category: '',
      content: '',
      thumbnail: '',
      publishNow: false
    });
    setIsFormOpen(true);
  };

  // Open Form for Edit
  const handleEditOpen = (blog: Blog) => {
    if (!isOwnerOrManager && blog.createdBy !== currentUser?.email) {
      toastError('Từ chối truy cập', 'Bạn chỉ có quyền chỉnh sửa bài viết do chính mình tạo ra');
      return;
    }

    setEditingBlog(blog);
    setSelectedFile(null);
    setImagePreview(blog.thumbnail || '');
    reset({
      title: blog.title,
      category: blog.category,
      content: blog.content,
      thumbnail: blog.thumbnail || '',
      publishNow: blog.status === 'VISIBLE'
    });
    setIsFormOpen(true);
  };

  // Image Selection Handlers
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toastError('Lỗi ảnh bìa', 'File ảnh bìa không hợp lệ hoặc vượt quá 5MB');
      e.target.value = '';
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toastError('Lỗi ảnh bìa', 'File ảnh bìa không hợp lệ hoặc vượt quá 5MB');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Submit Blog Handler
  const onSubmitForm = async (formData: BlogFormInput, statusType: 'DRAFT' | 'PENDING' | 'VISIBLE') => {
    if (statusType !== 'DRAFT') {
      if (!formData.title?.trim() || !formData.category || !formData.content?.trim() || formData.content === '<br>') {
        toastError('Lỗi nhập liệu', 'Vui lòng nhập đầy đủ Tiêu đề, Danh mục và Nội dung bài viết');
        return;
      }
    } else {
      if (!formData.title?.trim()) {
        toastError('Lỗi nhập liệu', 'Vui lòng nhập tiêu đề để lưu bản nháp');
        return;
      }
    }

    const payload: BlogRequest = {
      title: formData.title,
      content: formData.content,
      category: formData.category,
      status: statusType,
      publishNow: isOwnerOrManager ? formData.publishNow : undefined
    };

    try {
      if (editingBlog) {
        await updateBlogMutation.mutateAsync({
          id: editingBlog.blogId,
          data: payload,
          imageFile: selectedFile || undefined
        });

        if (isOwnerOrManager && formData.publishNow) {
          toastSuccess('Thành công', 'Cập nhật bài viết thành công!');
        } else {
          toastSuccess('Thành công', 'Cập nhật thành công! Bài viết đã được chuyển sang trạng thái chờ duyệt');
        }
      } else {
        await createBlogMutation.mutateAsync({
          data: payload,
          imageFile: selectedFile || undefined
        });

        if (statusType === 'DRAFT') {
          toastSuccess('Thành công', 'Lưu bản nháp thành công!');
        } else {
          toastSuccess('Thành công', 'Gửi bài viết thành công! Vui lòng chờ phê duyệt');
        }
      }
      setIsFormOpen(false);
    } catch (err: any) {
      toastError('Lỗi thao tác', err?.response?.data?.message || 'Không thể lưu bài viết');
    }
  };

  // Delete Blog Handler
  const handleDeleteBlog = (blog: Blog) => {
    if (!isOwnerOrManager && blog.createdBy !== currentUser?.email) {
      toastError('Từ chối truy cập', 'Bạn chỉ có quyền xóa bài viết do chính mình tạo ra');
      return;
    }

    confirm({
      title: 'Xóa bài viết',
      message: `Bạn có chắc chắn muốn xóa bài viết "${blog.title}"? Thao tác này không thể hoàn tác.`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteBlogMutation.mutateAsync(blog.blogId);
          toastSuccess('Thành công', 'Xóa bài viết thành công');
        } catch (err: any) {
          toastError('Lỗi thao tác', err?.response?.data?.message || 'Không thể xóa bài viết');
        }
      }
    });
  };

  // Review Handler
  const handleReviewBlogSubmit = async (blogId: number, status: 'VISIBLE' | 'HIDDEN') => {
    try {
      await reviewBlogMutation.mutateAsync({ id: blogId, status });
      toastSuccess('Thành công', status === 'VISIBLE' ? 'Duyệt bài viết thành công' : 'Đã ẩn bài viết');
      setReviewingBlog(null);
    } catch (err: any) {
      toastError('Lỗi thao tác', err?.response?.data?.message || 'Thao tác phê duyệt thất bại');
    }
  };

  // Table Columns
  const columns: TableColumn<Blog>[] = [
    {
      key: 'thumbnail',
      header: 'Ảnh bìa',
      width: '80px',
      render: (val, row) => (
        <div className="w-16 h-10 rounded overflow-hidden bg-neutral-100 flex items-center justify-center border border-neutral-200">
          {row.thumbnail ? (
            <img src={row.thumbnail} alt={row.title} className="w-full h-full object-cover" />
          ) : (
            <FileText size={16} className="text-neutral-400" />
          )}
        </div>
      )
    },
    {
      key: 'title',
      header: 'Tiêu đề & Danh mục',
      render: (val, row) => (
        <div>
          <div className="font-semibold text-neutral-900 line-clamp-1">{row.title}</div>
          <span className="inline-flex items-center text-xs text-neutral-500 bg-neutral-100 rounded px-1.5 py-0.5 mt-0.5 font-medium">
            {row.category || 'Chưa chọn'}
          </span>
        </div>
      )
    },
    {
      key: 'authorName',
      header: 'Tác giả',
      width: '180px',
      render: (val, row) => (
        <div>
          <div className="font-medium text-neutral-800 flex items-center gap-1.5">
            <User size={14} className="text-neutral-400" />
            {row.authorName}
          </div>
          <div className="text-xs text-neutral-400 font-mono truncate">{row.createdBy}</div>
        </div>
      )
    },
    {
      key: 'updatedAt',
      header: 'Cập nhật',
      width: '160px',
      render: (val, row) => (
        <div className="text-xs text-neutral-500">
          {row.updatedAt ? format(new Date(row.updatedAt), 'dd/MM/yyyy HH:mm') : '—'}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '130px',
      render: (val, row) => {
        let variant: 'secondary' | 'warning' | 'success' | 'error' = 'secondary';
        let label = 'Bản nháp';

        if (row.status === 'PENDING') {
          variant = 'warning';
          label = 'Chờ duyệt';
        } else if (row.status === 'VISIBLE') {
          variant = 'success';
          label = 'Hiển thị';
        } else if (row.status === 'HIDDEN') {
          variant = 'error';
          label = 'Đã ẩn';
        }

        return <Badge variant={variant} label={label} />;
      }
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '150px',
      align: 'center',
      render: (val, row) => {
        const isAuthor = row.createdBy === currentUser?.email;
        const canEdit = isOwnerOrManager || isAuthor;

        return (
          <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewingBlog(row)}
              title="Xem bài viết"
              className="p-1.5 h-auto text-neutral-600"
            >
              <Eye size={14} />
            </Button>
            {canEdit ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleEditOpen(row)}
                title="Chỉnh sửa"
                className="p-1.5 h-auto text-primary border-blue-200 hover:bg-blue-50"
              >
                <Edit2 size={14} />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled
                title="Không có quyền sửa"
                className="p-1.5 h-auto text-neutral-300 border-neutral-100 cursor-not-allowed"
              >
                <Edit2 size={14} />
              </Button>
            )}
            {isOwnerOrManager && row.status === 'PENDING' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReviewingBlog(row)}
                title="Duyệt bài"
                className="p-1.5 h-auto text-amber-600 border-amber-200 hover:bg-amber-50"
              >
                <CheckCircle2 size={14} />
              </Button>
            )}
            {canEdit ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDeleteBlog(row)}
                title="Xóa bài viết"
                className="p-1.5 h-auto text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                <Trash2 size={14} />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled
                title="Không có quyền xóa"
                className="p-1.5 h-auto text-neutral-300 border-neutral-100 cursor-not-allowed"
              >
                <Trash2 size={14} />
              </Button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Quản lý bài viết truyền thông</h1>
          <p className="text-sm text-neutral-500 mt-1">Soạn thảo, quản lý bản nháp, gửi phê duyệt các bài viết trên cổng thông tin.</p>
        </div>
        <Button onClick={handleCreateOpen} className="flex items-center gap-2 self-start md:self-auto bg-primary text-white">
          <Plus size={18} />
          <span>Tạo bài viết</span>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 bg-surface flex flex-col justify-center">
          <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">Tổng bài viết</span>
          <span className="text-2xl font-extrabold text-neutral-800 mt-1">{totalElements}</span>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 bg-surface flex flex-col justify-center">
          <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">Bạn tạo</span>
          <span className="text-2xl font-extrabold text-primary mt-1">
            {blogsRes?.data.filter(b => b.createdBy === currentUser?.email).length ?? 0}
          </span>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 bg-surface flex flex-col justify-center">
          <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">Đang chờ duyệt</span>
          <span className="text-2xl font-extrabold text-amber-600 mt-1">
            {blogsRes?.data.filter(b => b.status === 'PENDING').length ?? 0}
          </span>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 bg-surface flex flex-col justify-center">
          <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">Đã xuất bản</span>
          <span className="text-2xl font-extrabold text-green-600 mt-1">
            {blogsRes?.data.filter(b => b.status === 'VISIBLE').length ?? 0}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-neutral-200 flex gap-6">
        <button
          onClick={() => { setActiveTab('all'); setPage(1); }}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors relative ${
            activeTab === 'all'
              ? 'border-b-2 border-blue-600 text-primary'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          Tất cả bài viết
        </button>
        <button
          onClick={() => { setActiveTab('mine'); setPage(1); }}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors relative ${
            activeTab === 'mine'
              ? 'border-b-2 border-blue-600 text-primary'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          Bài viết của tôi
        </button>
        {isOwnerOrManager && (
          <button
            onClick={() => { setActiveTab('pending'); setPage(1); }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors relative ${
              activeTab === 'pending'
                ? 'border-b-2 border-blue-600 text-primary'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Chờ duyệt
            {blogsRes?.data.filter(b => b.status === 'PENDING').length ? (
              <span className="absolute -top-1.5 -right-2.5 bg-rose-500 text-[10px] text-white px-1 rounded-full font-bold">
                {blogsRes.data.filter(b => b.status === 'PENDING').length}
              </span>
            ) : null}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row items-center gap-3 bg-neutral-50 border border-neutral-200 rounded-xl p-3.5">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 text-neutral-400" size={16} />
          <input
            type="text"
            placeholder="Tìm kiếm tiêu đề hoặc nội dung..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2 border border-neutral-300 rounded-xl bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter size={16} className="text-neutral-400 shrink-0" />
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="w-full md:w-44 px-3 py-2 border border-neutral-300 rounded-xl bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Tất cả danh mục</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {activeTab !== 'pending' && (
          <div className="w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="w-full md:w-40 px-3 py-2 border border-neutral-300 rounded-xl bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="PENDING">Chờ duyệt</option>
              <option value="VISIBLE">Hiển thị</option>
              <option value="HIDDEN">Đã ẩn</option>
            </select>
          </div>
        )}
      </div>

      {/* Table List */}
      <div className="bg-surface rounded-xl shadow-md overflow-hidden border border-neutral-200">
        <Table<any>
          columns={columns}
          data={blogsRes?.data ?? []}
          loading={isBlogsLoading}
          emptyMessage="Không tìm thấy bài viết nào"
          rowKey="blogId"
        />
        {blogsRes && blogsRes.totalPages > 1 && (
          <div className="p-4 border-t border-neutral-200 flex justify-end">
            <Pagination
              page={page - 1}
              totalPages={blogsRes.totalPages}
              totalElements={blogsRes.totalElements}
              size={10}
              onPageChange={(p) => handlePageChange(p + 1)}
            />
          </div>
        )}
      </div>

      {/* Form Modal */}
      {isFormOpen && (
        <Modal
          open={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title={editingBlog ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
          size="7xl"
        >
          <form className="space-y-5">
            <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-2">
              <div>
                <label className="block text-sm font-semibold text-neutral-700 mb-1.5">Tiêu đề bài viết <span className="text-rose-500">*</span></label>
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => (
                    <input
                      {...field}
                      type="text"
                      placeholder="Nhập tiêu đề (tối đa 255 ký tự)..."
                      className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-neutral-700 mb-1.5">Danh mục <span className="text-rose-500">*</span></label>
                  <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl bg-surface focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Chọn danh mục...</option>
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-neutral-700 mb-1.5">Ảnh bìa bài viết</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="w-full text-sm text-neutral-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  <p className="text-xs text-neutral-400 mt-1">Định dạng JPG, PNG, WEBP. Tối đa 5MB.</p>
                </div>
              </div>

              {imagePreview && (
                <div className="relative w-40 h-24 rounded border overflow-hidden bg-neutral-50">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setSelectedFile(null); setImagePreview(''); setValue('thumbnail', ''); }}
                    className="absolute top-1 right-1 p-1 bg-neutral-900/60 rounded-full text-white hover:bg-neutral-900"
                  >
                    <XCircle size={14} />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-neutral-700 mb-1.5">Nội dung bài viết <span className="text-rose-500">*</span></label>
                <Controller
                  name="content"
                  control={control}
                  render={({ field }) => (
                    <WysiwygEditor
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Soạn thảo nội dung bài viết sử dụng các công cụ định dạng..."
                    />
                  )}
                />
              </div>

              {isOwnerOrManager && (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <Controller
                    name="publishNow"
                    control={control}
                    render={({ field }) => (
                      <input
                        id="publishNow"
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="w-4.5 h-4.5 text-primary focus:ring-blue-500 border-neutral-300 rounded"
                      />
                    )}
                  />
                  <label htmlFor="publishNow" className="text-sm font-semibold text-blue-800 cursor-pointer">
                    Cập nhật và Xuất bản ngay (Bypass review queue, bài viết sẽ hiển thị công khai ngay)
                  </label>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-100">
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)} disabled={isSubmitting}>
                Hủy bỏ
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSubmit((data) => onSubmitForm(data, 'DRAFT'))}
                disabled={isSubmitting}
                className="text-neutral-700 border-neutral-300"
              >
                Lưu nháp
              </Button>
              <Button
                type="button"
                onClick={handleSubmit((data) => onSubmitForm(data, isOwnerOrManager && watch('publishNow') ? 'VISIBLE' : 'PENDING'))}
                disabled={isSubmitting}
                className="bg-primary text-white flex items-center justify-center min-w-32"
              >
                {isSubmitting ? <LoadingSpinner size="sm" /> : editingBlog ? 'Cập nhật bài viết' : 'Lưu và Gửi duyệt'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Detail Modal */}
      {viewingBlog && (
        <Modal
          open={!!viewingBlog}
          onClose={() => setViewingBlog(null)}
          title="Xem chi tiết bài viết"
          size="lg"
        >
          <div className="space-y-6 max-h-[80vh] overflow-y-auto pr-2">
            <div className="space-y-2.5">
              <h2 className="text-2xl font-bold text-neutral-900 leading-snug">{viewingBlog.title}</h2>
              <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-500 border-b border-neutral-100 pb-3 font-medium">
                <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded text-xs">
                  {viewingBlog.category}
                </span>
                <span className="flex items-center gap-1">
                  <User size={14} className="text-neutral-400" />
                  Tác giả: <strong className="text-neutral-700">{viewingBlog.authorName}</strong> ({viewingBlog.createdBy})
                </span>
                <span className="flex items-center gap-1">
                  <Calendar size={14} className="text-neutral-400" />
                  Cập nhật: {format(new Date(viewingBlog.updatedAt), 'dd/MM/yyyy HH:mm')}
                </span>
              </div>
            </div>

            {viewingBlog.thumbnail && (
              <div className="w-full max-h-72 rounded-xl overflow-hidden border bg-neutral-50">
                <img src={viewingBlog.thumbnail} alt={viewingBlog.title} className="w-full h-full object-cover" />
              </div>
            )}

            <div
              className="prose max-w-none text-neutral-800 leading-relaxed font-normal"
              dangerouslySetInnerHTML={{ __html: viewingBlog.content }}
            />

            <div className="flex justify-end pt-4 border-t border-neutral-100">
              <Button onClick={() => setViewingBlog(null)}>Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Review Modal */}
      {reviewingBlog && (
        <Modal
          open={!!reviewingBlog}
          onClose={() => setReviewingBlog(null)}
          title="Phê duyệt bài viết"
          size="md"
        >
          <div className="space-y-4">
            <div className="flex gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
              <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} />
              <div className="text-sm text-amber-800 font-medium">
                Bài viết này đang chờ phê duyệt trước khi được xuất bản lên trang chủ công khai của trung tâm.
              </div>
            </div>

            <div className="border border-neutral-200 rounded-xl p-4 bg-surface space-y-1.5">
              <div className="text-xs font-semibold text-neutral-400 uppercase">Tên bài viết</div>
              <div className="font-bold text-neutral-900">{reviewingBlog.title}</div>
              <div className="text-xs text-neutral-500 mt-2">
                Tạo bởi: {reviewingBlog.authorName} ({reviewingBlog.createdBy})
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <Button variant="outline" onClick={() => setReviewingBlog(null)}>
                Hủy bỏ
              </Button>
              <Button
                onClick={() => handleReviewBlogSubmit(reviewingBlog.blogId, 'HIDDEN')}
                className="border-rose-200 text-rose-600 hover:bg-rose-50 border"
                variant="outline"
              >
                Không phê duyệt (Ẩn)
              </Button>
              <Button
                onClick={() => handleReviewBlogSubmit(reviewingBlog.blogId, 'VISIBLE')}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                Phê duyệt & Xuất bản
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
