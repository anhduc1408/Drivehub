// c:\Code\DoAn\frontend\src\pages\learner\TheoryStudy.tsx
import { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  AlertTriangle,
  Compass,
  Settings,
  Car,
  Heart,
  ClipboardList,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  BookOpenCheck,
  RotateCcw,
  Sparkles,
  Bike,
} from 'lucide-react';
import { useQuestionsByType, useMotorbikeQuestionIds } from '@/hooks/useTheory';
import type { Question, QuestionType } from '@/types/theory';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface AnswerState {
  selectedAnswer: string;
  isCorrect: boolean;
}

type Mode = 'practice' | 'study';

const CATEGORIES = [
  {
    type: 'all' as QuestionType,
    label: 'Tất cả câu hỏi',
    description: 'Tổng hợp toàn bộ 600 câu hỏi ôn tập luật giao thông đường bộ.',
    icon: <ClipboardList size={22} />,
    color: 'from-slate-500 to-slate-600',
    bgColor: 'bg-background',
    textColor: 'text-slate-700',
    borderColor: 'border-default',
    activeRing: 'ring-slate-500',
  },
  {
    type: 'diem-liet' as QuestionType,
    label: 'Câu hỏi điểm liệt',
    description: 'Bắt buộc phải trả lời đúng. Trả lời sai sẽ trượt lý thuyết ngay.',
    icon: <AlertTriangle size={22} />,
    color: 'from-rose-500 to-red-600',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-700',
    borderColor: 'border-rose-200',
    activeRing: 'ring-rose-500',
  },
  {
    type: 'khai-niem' as QuestionType,
    label: 'Khái niệm & Quy tắc',
    description: 'Các luật cơ bản, định nghĩa và quy tắc giao thông đường bộ.',
    icon: <BookOpen size={22} />,
    color: 'from-blue-500 to-indigo-600',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
    activeRing: 'ring-blue-500',
  },
  {
    type: 'tinh-huong' as QuestionType,
    label: 'Sa hình & Tình huống',
    description: 'Quy tắc nhường đường và thứ tự ưu tiên xe tại giao lộ.',
    icon: <Car size={22} />,
    color: 'from-emerald-500 to-green-600',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200',
    activeRing: 'ring-emerald-500',
  },
  {
    type: 'bien-bao' as QuestionType,
    label: 'Hệ thống biển báo',
    description: 'Nhận diện biển báo cấm, nguy hiểm, chỉ dẫn, hiệu lệnh...',
    icon: <Compass size={22} />,
    color: 'from-purple-500 to-violet-600',
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-200',
    activeRing: 'ring-purple-500',
  },
  {
    type: 'ky-thuat' as QuestionType,
    label: 'Kỹ thuật lái xe',
    description: 'Cách vận hành xe an toàn, tư thế ngồi lái, xử lý tình huống nguy cấp.',
    icon: <Settings size={22} />,
    color: 'from-amber-500 to-orange-600',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-200',
    activeRing: 'ring-amber-500',
  },
  {
    type: 'cau-tao' as QuestionType,
    label: 'Cấu tạo & Sửa chữa',
    description: 'Tìm hiểu cấu tạo cơ bản của xe ô tô và phương pháp sửa chữa hư hỏng thông thường.',
    icon: <Settings size={22} />,
    color: 'from-teal-500 to-cyan-600',
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-700',
    borderColor: 'border-teal-200',
    activeRing: 'ring-teal-500',
  },
  {
    type: 'van-hoa' as QuestionType,
    label: 'Văn hóa & Đạo đức',
    description: 'Đạo đức người lái xe, văn hóa ứng xử lịch sự khi tham gia giao thông.',
    icon: <Heart size={22} />,
    color: 'from-pink-500 to-rose-600',
    bgColor: 'bg-pink-50',
    textColor: 'text-pink-700',
    borderColor: 'border-pink-200',
    activeRing: 'ring-pink-500',
  },
];

export default function TheoryStudy() {
  const toast = useToast();
  const { confirm, confirmProps } = useConfirm();
  const [selectedVehicle, setSelectedVehicle] = useState<'car' | 'motorbike'>('car');
  const [activeCategory, setActiveCategory] = useState<QuestionType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCriticalOnly, setShowCriticalOnly] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');
  const [studyMode, setStudyMode] = useState<Mode>('practice');
  const [revealedExplanations, setRevealedExplanations] = useState<Record<number, boolean>>({});

  // Pagination states
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Fetch questions from API using react-query
  const { data: rawQuestions = [], isLoading, isError, refetch } = useQuestionsByType(activeCategory);

  // Fetch motorbike question indices
  const { data: motorbikeQuestionIds = [], isLoading: isIdsLoading } = useMotorbikeQuestionIds();

  // Filter questions by vehicle selection
  const questionsByVehicle = useMemo(() => {
    if (selectedVehicle === 'motorbike') {
      return rawQuestions.filter((q) => motorbikeQuestionIds.includes(q.id - 1));
    }
    return rawQuestions;
  }, [rawQuestions, selectedVehicle, motorbikeQuestionIds]);

  const isQuestionsLoading = isLoading || (selectedVehicle === 'motorbike' && isIdsLoading);

  // Filter visible categories
  const visibleCategories = useMemo(() => {
    if (selectedVehicle === 'motorbike') {
      return CATEGORIES.filter((cat) => cat.type !== 'cau-tao');
    }
    return CATEGORIES;
  }, [selectedVehicle]);

  const handleVehicleChange = (vehicle: 'car' | 'motorbike') => {
    setSelectedVehicle(vehicle);
    if (vehicle === 'motorbike' && activeCategory === 'cau-tao') {
      setActiveCategory('all');
    }
  };

  // Load answered questions from localStorage
  const [answers, setAnswers] = useState<Record<number, AnswerState>>(() => {
    try {
      const saved = localStorage.getItem(`drivehub_theory_answers_${selectedVehicle}_${activeCategory}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Re-load answers when category or vehicle changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`drivehub_theory_answers_${selectedVehicle}_${activeCategory}`);
      setAnswers(saved ? JSON.parse(saved) : {});
    } catch {
      setAnswers({});
    }
    setPage(0);
    setSearchQuery('');
    setShowCriticalOnly(false);
    setFilterStatus('all');
    setRevealedExplanations({});
  }, [activeCategory, selectedVehicle]);

  // Persist answers to localStorage
  const saveAnswer = (questionId: number, selected: string, correct: string) => {
    const isCorrect = normalizeText(selected) === normalizeText(correct);
    const updatedAnswers = {
      ...answers,
      [questionId]: {
        selectedAnswer: selected,
        isCorrect,
      },
    };
    setAnswers(updatedAnswers);
    localStorage.setItem(`drivehub_theory_answers_${selectedVehicle}_${activeCategory}`, JSON.stringify(updatedAnswers));

    if (isCorrect) {
      toast.success('Chính xác!');
    } else {
      toast.error('Sai mất rồi! Hãy xem lại giải thích.');
    }
  };

  const resetProgress = () => {
    const categoryLabel = CATEGORIES.find(c => c.type === activeCategory)?.label;
    confirm({
      title: 'Xác nhận làm lại',
      message: `Bạn có chắc muốn làm lại từ đầu danh mục "${categoryLabel}"? Dữ liệu câu trả lời sẽ bị xóa sạch.`,
      variant: 'warning',
      confirmLabel: 'Làm lại',
      cancelLabel: 'Hủy',
      onConfirm: () => {
        setAnswers({});
        localStorage.removeItem(`drivehub_theory_answers_${selectedVehicle}_${activeCategory}`);
        setRevealedExplanations({});
        toast.success('Đã thiết lập lại tiến độ học tập!');
      },
    });
  };

  const toggleExplanation = (questionId: number) => {
    setRevealedExplanations(prev => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  // Helper to normalize spaces in strings for safe comparisons
  const normalizeText = (text: string) => {
    return text.replace(/\s+/g, ' ').trim().toLowerCase();
  };

  // Get stable choices for each question deterministically
  const questionChoices = useMemo(() => {
    const choicesMap: Record<number, string[]> = {};
    questionsByVehicle.forEach((q) => {
      choicesMap[q.id] = [...q.wrong_answers, q.correct_answer].sort();
    });
    return choicesMap;
  }, [questionsByVehicle]);

  // Filter & Search questions
  const filteredQuestions = useMemo(() => {
    return questionsByVehicle.filter((q) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesContent = q.content.toLowerCase().includes(query);
        const matchesWrong = q.wrong_answers.some(ans => ans.toLowerCase().includes(query));
        const matchesCorrect = q.correct_answer.toLowerCase().includes(query);
        const matchesExplanation = q.explanation?.toLowerCase().includes(query) || false;

        if (!matchesContent && !matchesWrong && !matchesCorrect && !matchesExplanation) {
          return false;
        }
      }

      // 2. Critical Filter
      if (showCriticalOnly && !q.is_critical) {
        return false;
      }

      // 3. Status Filter
      const state = answers[q.id];
      if (filterStatus === 'correct' && (!state || !state.isCorrect)) return false;
      if (filterStatus === 'incorrect' && (!state || state.isCorrect)) return false;
      if (filterStatus === 'unanswered' && state) return false;

      return true;
    });
  }, [questionsByVehicle, searchQuery, showCriticalOnly, filterStatus, answers]);

  // Paginated questions list
  const paginatedQuestions = useMemo(() => {
    const startIndex = page * pageSize;
    return filteredQuestions.slice(startIndex, startIndex + pageSize);
  }, [filteredQuestions, page, pageSize]);

  const totalPages = Math.ceil(filteredQuestions.length / pageSize);

  // Score statistics
  const stats = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    const total = questionsByVehicle.length;

    Object.keys(answers).forEach((key) => {
      const qId = Number(key);
      const questionExists = questionsByVehicle.some(q => q.id === qId);
      if (questionExists) {
        if (answers[qId].isCorrect) {
          correct++;
        } else {
          incorrect++;
        }
      }
    });

    const answered = correct + incorrect;
    const progressPercent = total > 0 ? Math.round((answered / total) * 100) : 0;

    return {
      total,
      answered,
      correct,
      incorrect,
      progressPercent,
    };
  }, [questionsByVehicle, answers]);

  const scrollToQuestion = (id: number) => {
    // Check if question is in filtered list
    const questionIndex = filteredQuestions.findIndex(q => q.id === id);
    if (questionIndex === -1) {
      toast.warning('Câu hỏi này đang bị ẩn do bộ lọc hiện tại.');
      return;
    }

    // Go to the page containing this question
    const targetPage = Math.floor(questionIndex / pageSize);
    setPage(targetPage);

    // Delay scroll to ensure DOM has updated
    setTimeout(() => {
      const element = document.getElementById(`question-card-${id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('ring-2', 'ring-primary-500', 'transition-all');
        setTimeout(() => {
          element.classList.remove('ring-2', 'ring-primary-500');
        }, 2000);
      }
    }, 100);
  };

  const getOptionLabel = (index: number) => {
    return String.fromCharCode(65 + index); // A, B, C, D...
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-12">
      {/* Premium Gradient Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white px-6 py-10 shadow-md">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-surface/20 text-white text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider backdrop-blur-sm flex items-center gap-1">
                <Sparkles size={12} /> Học Viên
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Học Lý Thuyết Lái Xe</h1>
            <p className="text-blue-100 mt-2 max-w-2xl text-sm md:text-base">
              {selectedVehicle === 'car'
                ? 'Hệ thống 600 câu hỏi ôn thi giấy phép lái xe ô tô hạng B1, B2. Học tập trực quan, giải thích chi tiết và tự động lưu tiến trình học tập.'
                : 'Hệ thống câu hỏi ôn thi giấy phép lái xe máy hạng A1, A2 (bao gồm 256 câu hỏi theo bộ đề chuẩn). Học tập trực quan, giải thích chi tiết.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {/* Vehicle Selector */}
            <div className="bg-black/25 p-1 rounded-xl border border-white/15 flex items-center backdrop-blur-sm shadow-inner">
              <button
                onClick={() => handleVehicleChange('car')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${selectedVehicle === 'car'
                  ? 'bg-white text-blue-900 shadow-md'
                  : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
              >
                <Car size={16} /> Ô tô
              </button>
              <button
                onClick={() => handleVehicleChange('motorbike')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${selectedVehicle === 'motorbike'
                  ? 'bg-white text-blue-900 shadow-md'
                  : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
              >
                <Bike size={16} /> Xe máy
              </button>
            </div>

            {/* Quick study mode switcher */}
            <div className="bg-black/25 p-1 rounded-xl border border-white/15 flex items-center backdrop-blur-sm shadow-inner">
              <button
                onClick={() => setStudyMode('practice')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${studyMode === 'practice'
                  ? 'bg-white text-blue-900 shadow-md'
                  : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
              >
                <BookOpenCheck size={16} /> Luyện Tập
              </button>
              <button
                onClick={() => setStudyMode('study')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${studyMode === 'study'
                  ? 'bg-white text-blue-900 shadow-md'
                  : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
              >
                <Eye size={16} /> Xem Đáp Án Sẵn
              </button>
            </div>
          </div>
        </div>
      </div >

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {/* Categories Grid Selector */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
          {visibleCategories.map((cat) => {
            const isActive = activeCategory === cat.type;
            return (
              <button
                key={cat.type}
                onClick={() => setActiveCategory(cat.type)}
                className={`flex flex-col items-center text-center p-3.5 rounded-xl border transition-all duration-300 group ${isActive
                  ? `bg-surface border-transparent ring-2 ${cat.activeRing} shadow-lg -translate-y-1`
                  : 'bg-surface border-neutral-200 hover:border-neutral-300 hover:shadow-md hover:-translate-y-0.5'
                  }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center mb-2.5 transition-all duration-300 ${isActive
                    ? `bg-gradient-to-br ${cat.color} text-white scale-110 shadow-md`
                    : `${cat.bgColor} ${cat.textColor} group-hover:scale-105`
                    }`}
                >
                  {cat.icon}
                </div>
                <span className={`text-xs font-bold ${isActive ? 'text-neutral-900' : 'text-neutral-600'}`}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Left Column: Questions List */}
          <div className="lg:col-span-8 space-y-6">

            {/* Filter Card */}
            <div className="bg-surface p-5 rounded-2xl border border-neutral-200 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                <input
                  type="text"
                  placeholder="Tìm kiếm nội dung câu hỏi, từ khóa, từ giải thích..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(0);
                  }}
                  className="w-full bg-neutral-50 pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-surface transition-all text-neutral-800"
                />
              </div>

              {/* Status Select Filter */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value as any);
                    setPage(0);
                  }}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
                >
                  <option value="all">Tất cả câu trả lời</option>
                  <option value="correct">Câu trả lời Đúng</option>
                  <option value="incorrect">Câu trả lời Sai</option>
                  <option value="unanswered">Chưa trả lời</option>
                </select>
              </div>
            </div>

            {/* Questions State Handler */}
            {
              isQuestionsLoading ? (
                <div className="bg-white py-16 rounded-2xl border border-neutral-200 shadow-sm flex flex-col items-center justify-center gap-3">
                  <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-semibold text-neutral-500">Đang tải danh sách câu hỏi học tập...</span>
                </div>
              ) : isError ? (
                <div className="bg-surface py-16 rounded-2xl border border-neutral-200 shadow-md flex flex-col items-center justify-center text-center px-6">
                  <AlertTriangle className="text-red-500 mb-3" size={40} />
                  <h3 className="text-lg font-bold text-neutral-800">Không tải được dữ liệu câu hỏi</h3>
                  <p className="text-sm text-neutral-500 max-w-sm mt-1">
                    Đã xảy ra lỗi khi kết nối với máy chủ của taplai.com. Vui lòng thử lại.
                  </p>
                  <button
                    onClick={() => refetch()}
                    className="mt-4 flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold shadow-md hover:bg-blue-700 transition-all"
                  >
                    <RefreshCw size={16} /> Thử lại ngay
                  </button>
                </div>
              ) : filteredQuestions.length === 0 ? (
                <div className="bg-surface py-16 rounded-2xl border border-neutral-200 shadow-md text-center px-6">
                  <ClipboardList className="text-neutral-300 mx-auto mb-3" size={48} />
                  <h3 className="text-lg font-bold text-neutral-800">Không tìm thấy câu hỏi</h3>
                  <p className="text-sm text-neutral-500 max-w-md mx-auto mt-1">
                    Không tìm thấy câu hỏi nào phù hợp với bộ lọc hoặc từ khóa tìm kiếm hiện tại của bạn.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setFilterStatus('all');
                      setShowCriticalOnly(false);
                    }}
                    className="mt-4 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold transition-all"
                  >
                    Xóa tất cả bộ lọc
                  </button>
                </div>
              ) : (
                <>
                  {/* Questions List Render */}
                  <div className="space-y-6">
                    {paginatedQuestions.map((q, index) => {
                      const qId = q.id;
                      const questionIndexInList = questionsByVehicle.findIndex(item => item.id === qId);
                      const questionNumber = questionIndexInList !== -1 ? questionIndexInList + 1 : index + 1;
                      const choiceList = questionChoices[qId] || [];
                      const userState = answers[qId];
                      const isRevealed = revealedExplanations[qId] || studyMode === 'study';

                      return (
                        <div
                          key={qId}
                          id={`question-card-${qId}`}
                          className="bg-surface p-6 rounded-2xl border border-neutral-200 shadow-md hover:shadow-md transition-shadow relative overflow-hidden"
                        >
                          {/* Critical Left Accent */}
                          {q.is_critical && (
                            <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-red-600 animate-pulse" />
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                            <span className="text-sm font-bold text-neutral-500 bg-neutral-100 px-3 py-1 rounded-xl">
                              Câu số {questionNumber}
                            </span>

                            <div className="flex items-center gap-2">
                              {/* Critical Badge */}
                              {q.is_critical && (
                                <span className="bg-red-50 text-red-700 border border-red-200 text-xs px-2.5 py-1 rounded-xl font-extrabold flex items-center gap-1 animate-pulse shadow-md">
                                  <AlertTriangle size={12} /> ĐIỂM LIỆT
                                </span>
                              )}

                              {/* Question Category Type Label */}
                              <span className="bg-background text-on-surface-variant border border-default text-xs px-2.5 py-1 rounded-xl font-bold uppercase tracking-wider">
                                {q.question_type}
                              </span>
                            </div>
                          </div>

                          {/* Question Text */}
                          <h4 className="text-neutral-900 font-extrabold text-base md:text-lg mb-4 leading-relaxed">
                            {q.content}
                          </h4>

                          {/* Image Attachment */}
                          {q.image_url && (
                            <div className="my-5 flex justify-center bg-neutral-50 p-2.5 rounded-xl border border-neutral-200 max-h-72 overflow-hidden shadow-inner">
                              <img
                                src={q.image_url}
                                alt={`Hình ảnh minh họa cho câu ${questionNumber}`}
                                className="max-h-64 object-contain rounded-xl hover:scale-[1.02] transition-transform duration-300"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            </div>
                          )}

                          {/* Choices Grid */}
                          <div className="space-y-3 mt-4">
                            {choiceList.map((choice, cIndex) => {
                              const label = getOptionLabel(cIndex);
                              const isSelected = userState?.selectedAnswer === choice;
                              const isCorrectChoice = normalizeText(choice) === normalizeText(q.correct_answer);

                              // Styling determination logic
                              let choiceStyle = 'border-neutral-200 bg-surface hover:border-blue-400 hover:bg-blue-50/20';
                              let labelStyle = 'bg-neutral-100 text-neutral-600 group-hover:bg-blue-50 group-hover:text-blue-700';
                              let suffixIcon = null;

                              if (studyMode === 'study') {
                                if (isCorrectChoice) {
                                  choiceStyle = 'border-green-300 bg-green-50/30 text-green-900 font-medium';
                                  labelStyle = 'bg-green-500 text-white';
                                  suffixIcon = <CheckCircle2 className="text-green-600 shrink-0" size={20} />;
                                }
                              } else {
                                // Practice mode
                                if (userState) {
                                  if (isCorrectChoice) {
                                    choiceStyle = 'border-green-300 bg-green-50/40 text-green-900 font-semibold';
                                    labelStyle = 'bg-green-600 text-white';
                                    suffixIcon = <CheckCircle2 className="text-green-600 shrink-0" size={20} />;
                                  } else if (isSelected) {
                                    choiceStyle = 'border-red-300 bg-red-50/40 text-red-900 font-semibold';
                                    labelStyle = 'bg-red-600 text-white';
                                    suffixIcon = <XCircle className="text-red-600 shrink-0" size={20} />;
                                  }
                                } else if (isSelected) {
                                  choiceStyle = 'border-blue-500 bg-blue-50/30 text-blue-900 font-semibold';
                                  labelStyle = 'bg-primary text-white';
                                }
                              }

                              return (
                                <button
                                  key={cIndex}
                                  disabled={studyMode === 'study' || !!userState}
                                  onClick={() => saveAnswer(qId, choice, q.correct_answer)}
                                  className={`w-full flex items-center justify-between text-left p-3.5 rounded-xl border-2 transition-all duration-200 text-sm group ${choiceStyle}`}
                                >
                                  <div className="flex items-center gap-3.5">
                                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shadow-md shrink-0 transition-colors ${labelStyle}`}>
                                      {label}
                                    </span>
                                    <span className="text-neutral-800 font-medium leading-relaxed">{choice}</span>
                                  </div>
                                  {suffixIcon}
                                </button>
                              );
                            })}
                          </div>

                          {/* Action buttons & explanations */}
                          <div className="mt-5 pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              {userState && studyMode === 'practice' && (
                                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${userState.isCorrect
                                  ? 'bg-green-50 text-green-700 border border-green-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                                  }`}>
                                  {userState.isCorrect ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                  <span>{userState.isCorrect ? 'Đã làm đúng' : 'Đã làm sai'}</span>
                                </span>
                              )}
                            </div>

                            {/* Explanation toggle button */}
                            {(q.explanation || q.correct_answer) && (
                              <button
                                onClick={() => toggleExplanation(qId)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${isRevealed
                                  ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                                  }`}
                              >
                                {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                                <span>{isRevealed ? 'Ẩn lời giải thích' : 'Xem lời giải thích'}</span>
                              </button>
                            )}
                          </div>

                          {/* Revealed Explanation Textbox */}
                          {isRevealed && (
                            <div className="mt-4 p-4 rounded-xl bg-blue-50/50 border border-blue-100 text-sm text-neutral-800 space-y-2 animate-fadeIn">
                              <p className="font-bold text-blue-900 flex items-center gap-1.5">
                                <Sparkles size={16} /> Hướng dẫn giải:
                              </p>
                              <p className="font-medium text-neutral-700">
                                Đáp án chính xác là: <span className="text-green-700 font-extrabold">"{q.correct_answer}"</span>
                              </p>
                              {q.explanation ? (
                                <p className="text-neutral-600 text-xs md:text-sm italic mt-2 pt-2 border-t border-blue-100/50 leading-relaxed">
                                  {q.explanation}
                                </p>
                              ) : (
                                <p className="text-neutral-500 text-xs italic mt-1 leading-relaxed">
                                  (Không có giải thích chi tiết cho câu hỏi này. Vui lòng ghi nhớ đáp án chuẩn của Luật Giao thông Đường bộ)
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="bg-surface p-5 rounded-2xl border border-neutral-200 shadow-md mt-6">
                      <Pagination
                        page={page}
                        totalPages={totalPages}
                        totalElements={filteredQuestions.length}
                        size={pageSize}
                        onPageChange={setPage}
                        onSizeChange={(size) => {
                          setPageSize(size);
                          setPage(0);
                        }}
                      />
                    </div>
                  )}
                </>
              )}
          </div>

          {/* Right Column: Sticky Sidebar Progress & Overview Map */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-4">

            {/* Progress Card */}
            <div className="bg-surface p-6 rounded-2xl border border-neutral-200 shadow-md">
              <h3 className="font-extrabold text-neutral-800 text-lg mb-4 flex items-center gap-2">
                <BookOpenCheck size={20} className="text-primary" />
                Tiến độ danh mục
              </h3>

              {/* Progress Circle Visual representation */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center bg-blue-50 rounded-full border border-blue-100">
                  <span className="text-lg font-black text-blue-700">{stats.progressPercent}%</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-extrabold text-neutral-400 uppercase tracking-wider">Hoàn thành</div>
                  <div className="text-sm font-black text-neutral-800 truncate mt-0.5">
                    Đã trả lời {stats.answered} / {stats.total} câu hỏi
                  </div>
                  <div className="w-full bg-neutral-100 h-2 rounded-full mt-2 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-500"
                      style={{ width: `${stats.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Score breakdown metrics */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
                  <div className="text-xs font-bold text-green-700 flex items-center justify-center gap-1">
                    <CheckCircle2 size={12} /> Trả lời Đúng
                  </div>
                  <div className="text-xl font-black text-green-800 mt-1">{stats.correct}</div>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
                  <div className="text-xs font-bold text-red-700 flex items-center justify-center gap-1">
                    <XCircle size={12} /> Trả lời Sai
                  </div>
                  <div className="text-xl font-black text-red-800 mt-1">{stats.incorrect}</div>
                </div>
              </div>

              {/* Action resets */}
              <div className="flex gap-2">
                <button
                  onClick={resetProgress}
                  disabled={stats.answered === 0}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-neutral-200 text-xs font-bold text-neutral-600 bg-surface hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <RotateCcw size={14} /> Làm lại từ đầu
                </button>
              </div>
            </div>

            {/* Questions Grid Selector Map (Visual cheat sheet representation) */}
            <div className="bg-surface p-6 rounded-2xl border border-neutral-200 shadow-md">
              <h3 className="font-extrabold text-neutral-800 text-sm uppercase tracking-wider text-neutral-400 mb-4">
                Bản đồ câu hỏi ({questionsByVehicle.length})
              </h3>

              {questionsByVehicle.length === 0 ? (
                <div className="text-center py-6 text-neutral-400 text-xs italic">
                  Không có câu hỏi nào để hiển thị bản đồ.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto pr-1">
                  <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-6 gap-2">
                    {questionsByVehicle.map((q, idx) => {
                      const number = idx + 1;
                      const state = answers[q.id];
                      let itemStyle = 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600 border border-neutral-200';

                      if (state) {
                        if (state.isCorrect) {
                          itemStyle = 'bg-green-600 text-white border-transparent shadow-md';
                        } else {
                          itemStyle = 'bg-red-600 text-white border-transparent shadow-md';
                        }
                      } else if (q.is_critical) {
                        itemStyle = 'bg-rose-50 text-rose-700 border border-rose-300 font-extrabold animate-pulse';
                      }

                      return (
                        <button
                          key={q.id}
                          onClick={() => scrollToQuestion(q.id)}
                          title={`Xem câu ${number}${q.is_critical ? ' (Điểm liệt)' : ''}`}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold transition-all hover:scale-105 active:scale-95 ${itemStyle}`}
                        >
                          {number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-neutral-100 space-y-2">
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="w-3.5 h-3.5 rounded bg-neutral-100 border border-neutral-300 shrink-0" />
                  <span>Chưa làm</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="w-3.5 h-3.5 rounded bg-rose-50 border border-rose-300 animate-pulse shrink-0" />
                  <span>Điểm liệt chưa làm</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="w-3.5 h-3.5 rounded bg-green-600 shrink-0" />
                  <span>Trả lời Đúng</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="w-3.5 h-3.5 rounded bg-red-600 shrink-0" />
                  <span>Trả lời Sai</span>
                </div>
              </div>
            </div>

          </div>

        </div >
      </div >
      <ConfirmDialog {...confirmProps} />
    </div >
  );
}
