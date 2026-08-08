import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePublicBlogs } from '@/hooks/useBlog';
import { Button, Badge, Pagination, LoadingSpinner, EmptyState } from '@/components/ui';
import { Search, Calendar, User, Eye, ArrowRight, BookOpen } from 'lucide-react';
import { format } from 'date-fns';

const CATEGORIES = ['Tin tức', 'Mẹo lái xe', 'Đào tạo', 'Sự kiện', 'Thông báo'];

export default function BlogList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const queryParams = {
    page,
    size: 9,
    search: search || undefined,
    category: selectedCategory || undefined
  };

  const { data: blogsRes, isLoading } = usePublicBlogs(queryParams);

  const handleCardClick = (id: number) => {
    navigate(`/blogs/${id}`);
  };

  // Helper to strip HTML tags for card description snippets
  const stripHtml = (html: string) => {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '');
  };

  return (
    <div className="bg-neutral-50 min-h-screen">
      {/* Premium Hero Banner */}
      <div className="relative bg-neutral-900 text-white overflow-hidden py-16 px-6 md:px-12 flex flex-col items-center text-center justify-center">
        {/* Background Decorative Gradients */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-900/40 via-neutral-900 to-neutral-900 z-0" />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl z-0" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-primary/25 border border-blue-400/35 text-blue-300 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wide">
            <BookOpen size={12} />
            Cổng thông tin & Chia sẻ
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Kinh nghiệm & Tin tức DriveHub</h1>
          <p className="text-neutral-300 text-sm md:text-base leading-relaxed">
            Nơi tổng hợp các thông tin đào tạo lái xe mới nhất, hướng dẫn học luật, mẹo thi sa hình đạt điểm tối đa và tin tức hoạt động từ trung tâm.
          </p>
        </div>
      </div>

      {/* Filter and Content Container */}
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Search and Category Filter Controls */}
        <div className="flex flex-col gap-5 bg-surface border border-neutral-200 rounded-2xl p-5 shadow-md">
          {/* Search Bar */}
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-2.5 text-neutral-400" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm bài viết..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-xl text-sm bg-neutral-50/50 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-surface transition-colors"
            />
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-neutral-400 uppercase mr-2 tracking-wide">Chủ đề:</span>
            <button
              onClick={() => { setSelectedCategory(''); setPage(1); }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                selectedCategory === ''
                  ? 'bg-primary border-blue-600 text-white shadow-md'
                  : 'bg-surface border-neutral-200 text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              Tất cả
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => { setSelectedCategory(cat); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  selectedCategory === cat
                    ? 'bg-primary border-blue-600 text-white shadow-md'
                    : 'bg-surface border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Content list */}
        {isLoading ? (
          <div className="py-24 flex items-center justify-center">
            <LoadingSpinner size="lg" center />
          </div>
        ) : !blogsRes || blogsRes.data.length === 0 ? (
          <div className="py-16 bg-surface border rounded-2xl">
            <EmptyState message="Không tìm thấy bài viết nào phù hợp" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Blogs Responsive Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {blogsRes.data.map((blog) => (
                <div
                  key={blog.blogId}
                  onClick={() => handleCardClick(blog.blogId)}
                  className="group cursor-pointer bg-surface rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-1 flex flex-col h-[420px]"
                >
                  {/* Thumbnail */}
                  <div className="relative w-full h-48 bg-neutral-100 overflow-hidden shrink-0">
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
                    <div className="absolute top-3 left-3">
                      <span className="bg-primary text-white text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-md">
                        {blog.category}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div className="space-y-2.5">
                      <h3 className="font-bold text-neutral-900 group-hover:text-primary text-base md:text-lg line-clamp-2 leading-snug transition-colors">
                        {blog.title}
                      </h3>
                      <p className="text-neutral-500 text-xs md:text-sm line-clamp-3 leading-relaxed">
                        {stripHtml(blog.content)}
                      </p>
                    </div>

                    {/* Metadata Footer */}
                    <div className="border-t border-neutral-100 pt-4 mt-4 flex items-center justify-between text-[11px] md:text-xs text-neutral-400 font-medium shrink-0">
                      <span className="flex items-center gap-1">
                        <User size={13} />
                        {blog.authorName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={13} />
                        {format(new Date(blog.createdAt), 'dd/MM/yyyy')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye size={13} />
                        {blog.viewCount} lượt xem
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {blogsRes.totalPages > 1 && (
              <div className="flex justify-center pt-4">
                <Pagination
                  page={page - 1}
                  totalPages={blogsRes.totalPages}
                  totalElements={blogsRes.totalElements}
                  size={9}
                  onPageChange={(p) => setPage(p + 1)}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
