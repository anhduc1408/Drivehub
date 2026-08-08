// c:\Code\DoAn\frontend\src\pages\learner\TheoryTest.tsx
import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Award,
  Clock,
  BookOpenCheck,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  History,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  Sparkles,
  ClipboardList
} from 'lucide-react';
import {
  useQuestionsByType,
  useMotorbikeQuestionIds,
  useExamConfig,
  useSubmitExamResult,
  useExamHistory,
  useConfirm,
  useToast
} from '@/hooks';
import { Button, ConfirmDialog, Badge } from '@/components/ui';
import type { Question, ExamConfig, ExamResult } from '@/types/theory';
import { theoryService } from '@/services/theory.service';

type ExamState = 'select' | 'taking' | 'result';

interface UserAnswers {
  [questionId: number]: string;
}

export default function TheoryTest() {
  const toast = useToast();
  const { confirm, confirmProps } = useConfirm();

  // API Hooks
  const { data: rawQuestions = [], isLoading: isQuestionsLoading } = useQuestionsByType('all');
  const { data: motorbikeIds = [], isLoading: isMotorbikeLoading } = useMotorbikeQuestionIds();
  const { data: examHistory = [], isLoading: isHistoryLoading } = useExamHistory();
  const submitExamMutation = useSubmitExamResult();

  // Exam States
  const [currentState, setCurrentState] = useState<ExamState>('select');
  const [selectedCategory, setSelectedCategory] = useState<string>('A1');
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserAnswers>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds
  const [timeElapsed, setTimeElapsed] = useState<number>(0); // in seconds
  const [showReview, setShowReview] = useState<boolean>(false);

  // Results State
  const [examResult, setExamResult] = useState<{
    totalQuestions: number;
    correctAnswers: number;
    score: number;
    duration: number;
    isPassed: boolean;
    failedByCritical: boolean;
  } | null>(null);

  // Exam Config Query
  const { data: config } = useExamConfig(selectedCategory);

  // Timer Ref
  const timerRef = useRef<any>(null);

  // Shuffler helper
  const shuffle = <T,>(arr: T[]): T[] => {
    const newArr = [...arr];
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
  };

  // Build choices map deterministically
  const questionChoices = useMemo(() => {
    const choicesMap: Record<number, string[]> = {};
    rawQuestions.forEach((q) => {
      choicesMap[q.id] = [...q.wrong_answers, q.correct_answer].sort();
    });
    return choicesMap;
  }, [rawQuestions]);

  // Start Exam trigger
  const handleStartExam = () => {
    if (!config) {
      toast.error('Không tải được cấu hình đề thi. Vui lòng thử lại.');
      return;
    }

    const isMotorbike = selectedCategory === 'A1' || selectedCategory === 'A';

    // 1. Filter by vehicle pool
    let pool = rawQuestions;
    if (isMotorbike) {
      pool = rawQuestions.filter((q) => motorbikeIds.includes(q.id - 1));
    }

    if (pool.length === 0) {
      toast.error('Hệ thống câu hỏi trống hoặc đang tải. Vui lòng thử lại sau.');
      return;
    }

    // 2. Separate pool into critical and normal
    const poolCritical = pool.filter((q) => q.is_critical);
    const poolNormal = pool.filter((q) => !q.is_critical);

    // 3. Select based on distribution
    const numCriticalNeeded = isMotorbike ? 1 : 2;
    const selectedCritical = shuffle(poolCritical).slice(
      0,
      Math.min(numCriticalNeeded, poolCritical.length)
    );

    const remainingCount = config.randomQuestions - selectedCritical.length;
    const selectedNormal = shuffle(poolNormal).slice(
      0,
      Math.min(remainingCount, poolNormal.length)
    );

    const paper = shuffle([...selectedCritical, ...selectedNormal]);

    setExamQuestions(paper);
    setUserAnswers({});
    setCurrentQuestionIndex(0);
    setTimeLeft(config.timeLimit * 60);
    setTimeElapsed(0);
    setShowReview(false);
    setExamResult(null);
    setCurrentState('taking');
  };

  const getPassingScore = (cat: string): number => {
    const upper = cat.toUpperCase().trim();
    if (upper === 'A1' || upper === 'A' || upper === 'A2') return 19;
    if (upper === 'B1') return 27;
    return 32; // B2 fallback
  };

  const handleViewPastExam = async (examResultId: number) => {
    try {
      const details = await theoryService.getExamResultDetails(examResultId);

      if (!details.answers || details.answers.length === 0) {
        toast.error('Không tìm thấy chi tiết câu hỏi/câu trả lời của lần thi này.');
        return;
      }

      const questionsList: Question[] = [];
      const answersMap: UserAnswers = {};

      details.answers.forEach((ans) => {
        const matchedQ = rawQuestions.find((q) => q.id === ans.questionId);
        if (matchedQ) {
          questionsList.push(matchedQ);
          if (ans.selectedAnswer) {
            answersMap[ans.questionId] = ans.selectedAnswer;
          }
        }
      });

      if (questionsList.length === 0) {
        toast.error('Không tìm thấy câu hỏi tương ứng trong ngân hàng câu hỏi.');
        return;
      }

      // Recalculate result
      let correctCount = 0;
      let failedByCritical = false;

      questionsList.forEach((q) => {
        const userAnswer = answersMap[q.id] || '';
        const isCorrect = normalizeText(userAnswer) === normalizeText(q.correct_answer);

        if (isCorrect) {
          correctCount++;
        } else if (q.is_critical) {
          failedByCritical = true;
        }
      });

      const passingScore = getPassingScore(details.category);
      const isPassedRecalculated = correctCount >= passingScore && !failedByCritical;

      // Set State
      setExamQuestions(questionsList);
      setUserAnswers(answersMap);
      setSelectedCategory(details.category);
      setCurrentQuestionIndex(0);
      setShowReview(true);
      setExamResult({
        totalQuestions: questionsList.length,
        correctAnswers: correctCount,
        score: correctCount,
        duration: details.duration,
        isPassed: isPassedRecalculated,
        failedByCritical: failedByCritical,
      });
      setCurrentState('taking');
    } catch (error) {
      console.error('Error viewing past exam:', error);
      toast.error('Lỗi khi tải thông tin bài thi cũ.');
    }
  };

  // Timer Effect
  useEffect(() => {
    if (currentState === 'taking') {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
        setTimeElapsed((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentState]);

  // Normalize comparison
  const normalizeText = (text: string) => {
    return text.replace(/\s+/g, ' ').trim().toLowerCase();
  };

  // Auto Submit when timeout
  const handleAutoSubmit = () => {
    toast.warning('Hết giờ làm bài! Hệ thống tự động nộp bài.');
    processSubmission(userAnswers, timeLeft);
  };

  // Manual Submit confirmation
  const handleManualSubmit = () => {
    const unansweredCount = examQuestions.length - Object.keys(userAnswers).length;
    let confirmMessage = 'Bạn có chắc chắn muốn nộp bài thi?';
    if (unansweredCount > 0) {
      confirmMessage = `Bạn còn ${unansweredCount} câu hỏi chưa trả lời. Bạn vẫn muốn nộp bài?`;
    }

    confirm({
      title: 'Nộp bài thi lý thuyết',
      message: confirmMessage,
      variant: 'info',
      confirmLabel: 'Nộp bài',
      cancelLabel: 'Làm tiếp',
      onConfirm: () => {
        processSubmission(userAnswers, timeLeft);
      },
    });
  };

  // Grade and post result
  const processSubmission = (answers: UserAnswers, timeRemaining: number) => {
    if (timerRef.current) clearInterval(timerRef.current);

    let correctCount = 0;
    let failedByCritical = false;

    examQuestions.forEach((q) => {
      const userAnswer = answers[q.id] || '';
      const isCorrect = normalizeText(userAnswer) === normalizeText(q.correct_answer);

      if (isCorrect) {
        correctCount++;
      } else if (q.is_critical) {
        // Critical question answered incorrectly or left blank
        failedByCritical = true;
      }
    });

    const isPassed = correctCount >= (config?.passingScore || 0) && !failedByCritical;
    const durationSec = (config?.timeLimit || 0) * 60 - timeRemaining;

    const payload = {
      category: selectedCategory,
      totalQuestions: examQuestions.length,
      correctAnswers: correctCount,
      score: correctCount,
      duration: durationSec,
      isPassed,
      failedByCritical,
      answers: examQuestions.map((q) => ({
        questionId: q.id,
        selectedAnswer: answers[q.id] || null,
      })),
    };

    submitExamMutation.mutate(payload, {
      onSuccess: (res) => {
        toast.success(isPassed ? 'Chúc mừng! Bạn đã ĐẠT.' : 'Rất tiếc! Bạn KHÔNG ĐẠT.');
        setExamResult({
          totalQuestions: payload.totalQuestions,
          correctAnswers: payload.correctAnswers,
          score: payload.score,
          duration: payload.duration,
          isPassed: payload.isPassed,
          failedByCritical: payload.failedByCritical,
        });
        setCurrentState('result');
      },
      onError: () => {
        toast.error('Lỗi khi nộp bài lên hệ thống.');
      },
    });
  };

  // Selection Card Config
  const CATEGORIES_INFO = [
    {
      key: 'A1',
      title: 'Hạng A1',
      desc: 'Xe máy dưới 175cm3',
      icon: <Award className="text-blue-600" size={24} />,
      badgeColor: 'bg-blue-100 text-blue-800',
    },
    {
      key: 'A',
      title: 'Hạng A2/A',
      desc: 'Xe mô tô phân khối lớn',
      icon: <Award className="text-indigo-600" size={24} />,
      badgeColor: 'bg-indigo-100 text-indigo-800',
    },
    {
      key: 'B1',
      title: 'Hạng B1',
      desc: 'Ô tô số tự động',
      icon: <Award className="text-emerald-600" size={24} />,
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      key: 'B2',
      title: 'Hạng B2',
      desc: 'Ô tô số sàn chuyên nghiệp',
      icon: <Award className="text-amber-600" size={24} />,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
  ];

  // Helper formats
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m} phút ${s} giây`;
  };

  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  // Nav Handlers
  const handleAnswerSelect = (questionId: number, answer: string) => {
    if (showReview) return; // disable in review mode
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  // Clean exam exit
  const handleExitExam = () => {
    setCurrentState('select');
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-12">
      {/* ------------------------------------------------------------
          HEADER BANNER
          ------------------------------------------------------------ */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white px-6 py-8 shadow-md">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-white/20 text-white text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider backdrop-blur-sm flex items-center gap-1">
                <Sparkles size={12} /> Thi Thử
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Sát Hạch Lý Thuyết Lái Xe</h1>
            <p className="text-blue-100 mt-2 max-w-2xl text-sm">
              Luyện tập các bộ đề ngẫu nhiên theo đúng cấu trúc đề thi chính thức được cấu hình bởi trung tâm đào tạo.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {/* ============================================================
            1. SELECTION SCREEN
            ============================================================ */}
        {currentState === 'select' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {CATEGORIES_INFO.map((catInfo) => {
                const isActive = selectedCategory === catInfo.key;
                return (
                  <button
                    key={catInfo.key}
                    onClick={() => setSelectedCategory(catInfo.key)}
                    className={`flex flex-col text-left p-5 bg-white rounded-2xl border transition-all duration-300 ${isActive
                      ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-lg -translate-y-1'
                      : 'border-neutral-200 hover:border-neutral-350 hover:shadow-md'
                      }`}
                  >
                    <div className="flex justify-between items-center w-full mb-3">
                      <div className="p-2.5 bg-neutral-50 rounded-xl">{catInfo.icon}</div>
                      <Badge label={catInfo.key} className={catInfo.badgeColor} />
                    </div>
                    <h3 className="font-extrabold text-neutral-800 text-lg">{catInfo.title}</h3>
                    <p className="text-xs text-neutral-500 mt-1">{catInfo.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Config details & Start CTA */}
            {config && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-2">
                  <h3 className="text-lg font-extrabold text-neutral-800 flex items-center gap-2">
                    <Info size={18} className="text-blue-600" />
                    Cấu trúc đề thi thử {selectedCategory}
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2">
                    <div>
                      <div className="text-xs text-neutral-400 font-bold uppercase">Tổng số câu hỏi</div>
                      <div className="text-lg font-black text-neutral-800">{config.totalQuestions} câu</div>
                    </div>
                    <div>
                      <div className="text-xs text-neutral-400 font-bold uppercase">Thời gian làm bài</div>
                      <div className="text-lg font-black text-neutral-800">{config.timeLimit} phút</div>
                    </div>
                    <div>
                      <div className="text-xs text-neutral-400 font-bold uppercase">Số câu đạt tối thiểu</div>
                      <div className="text-lg font-black text-green-700">{config.passingScore} câu</div>
                    </div>
                    <div>
                      <div className="text-xs text-neutral-400 font-bold uppercase">Yêu cầu đặc biệt</div>
                      <div className="text-xs text-red-600 font-bold leading-normal mt-0.5">Không được sai câu điểm liệt</div>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleStartExam}
                  size="lg"
                  className="w-full md:w-auto shrink-0 shadow-md font-extrabold"
                  leftIcon={<Clock size={18} />}
                >
                  Bắt đầu thi ngay
                </Button>
              </div>
            )}

            {/* History Table */}
            <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-150 flex items-center gap-2">
                <History size={20} className="text-neutral-500" />
                <h3 className="font-extrabold text-neutral-800 text-lg">Lịch sử thi thử của bạn</h3>
              </div>

              {isHistoryLoading ? (
                <div className="p-12 flex flex-col items-center justify-center gap-3">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-bold text-neutral-400">Đang tải lịch sử...</span>
                </div>
              ) : examHistory.length === 0 ? (
                <div className="p-12 text-center text-neutral-400 italic">
                  Bạn chưa thực hiện bài thi thử nào. Hãy chọn hạng và bấm Bắt đầu để ôn tập!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-200 text-xs font-bold text-neutral-500 uppercase">
                        <th className="px-6 py-4">Thời gian</th>
                        <th className="px-6 py-4">Hạng thi</th>
                        <th className="px-6 py-4">Điểm số</th>
                        <th className="px-6 py-4">Thời gian làm bài</th>
                        <th className="px-6 py-4">Lý do trượt</th>
                        <th className="px-6 py-4">Trạng thái</th>
                        <th className="px-6 py-4 text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-150">
                      {examHistory.map((historyItem) => (
                        <tr key={historyItem.examResultId} className="hover:bg-neutral-50/50">
                          <td className="px-6 py-4 font-semibold text-neutral-700">
                            {formatDateTime(historyItem.createdAt)}
                          </td>
                          <td className="px-6 py-4">
                            <Badge label={historyItem.category} className="bg-slate-100 text-slate-800 font-bold uppercase" />
                          </td>
                          <td className="px-6 py-4 font-extrabold text-neutral-800">
                            {historyItem.correctAnswers} / {historyItem.totalQuestions}
                          </td>
                          <td className="px-6 py-4 text-neutral-600">
                            {formatDuration(historyItem.duration)}
                          </td>
                          <td className="px-6 py-4">
                            {historyItem.failedByCritical ? (
                              <span className="text-red-600 font-bold text-xs flex items-center gap-1">
                                <AlertTriangle size={12} /> Sai câu điểm liệt
                              </span>
                            ) : (
                              <span className="text-neutral-400 text-xs">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {historyItem.isPassed ? (
                              <Badge variant="success" label="ĐẠT" className="font-extrabold" />
                            ) : (
                              <Badge variant="error" label="HỎNG" className="font-extrabold" />
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewPastExam(historyItem.examResultId)}
                              className="font-extrabold"
                            >
                              Xem lại
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            2. EXAM TAKING SCREEN (OR REVIEW MODE)
            ============================================================ */}
        {(currentState === 'taking' || (currentState === 'result' && showReview)) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Question Details */}
            <div className="lg:col-span-8 space-y-6">
              {/* Sticky Timer & Nav Panel */}
              <div className="bg-white px-5 py-4 rounded-2xl border border-neutral-200 shadow-sm flex items-center justify-between sticky top-4 z-20">
                <div className="flex items-center gap-4">
                  <Badge label={`ĐỀ THI HẠNG ${selectedCategory}`} className="bg-blue-600 text-white font-black text-sm uppercase px-3 py-1" />
                  {currentState === 'taking' ? (
                    <div className="flex items-center gap-1.5 text-neutral-800 font-black text-lg">
                      <Clock className="text-red-500 animate-pulse" size={20} />
                      <span>{formatTime(timeLeft)}</span>
                    </div>
                  ) : (
                    <span className="text-neutral-500 font-bold text-sm">CHẾ ĐỘ XEM LẠI</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {currentState === 'taking' ? (
                    <Button variant="error" size="sm" onClick={handleManualSubmit} className="font-extrabold">
                      Nộp bài thi
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={handleExitExam} className="font-extrabold">
                      Thoát xem lại
                    </Button>
                  )}
                </div>
              </div>

              {/* Question Card */}
              {examQuestions.length > 0 && (
                <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6 relative overflow-hidden">
                  {examQuestions[currentQuestionIndex].is_critical && (
                    <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-red-600 animate-pulse" />
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-neutral-500 bg-neutral-100 px-3 py-1 rounded-lg">
                      Câu {currentQuestionIndex + 1} / {examQuestions.length}
                    </span>

                    <div className="flex items-center gap-2">
                      {examQuestions[currentQuestionIndex].is_critical && (
                        <span className="bg-red-50 text-red-700 border border-red-200 text-xs px-2.5 py-1 rounded-lg font-extrabold flex items-center gap-1 animate-pulse">
                          <AlertTriangle size={12} /> CÂU HỎI ĐIỂM LIỆT
                        </span>
                      )}
                      <span className="bg-slate-50 text-slate-600 border border-slate-200 text-xs px-2.5 py-1 rounded-lg font-bold uppercase">
                        {examQuestions[currentQuestionIndex].question_type}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <h4 className="text-neutral-900 font-extrabold text-base md:text-lg leading-relaxed">
                    {examQuestions[currentQuestionIndex].content}
                  </h4>

                  {/* Image */}
                  {examQuestions[currentQuestionIndex].image_url && (
                    <div className="my-5 flex justify-center bg-neutral-50 p-2 rounded-xl border border-neutral-200 max-h-72 overflow-hidden shadow-inner">
                      <img
                        src={examQuestions[currentQuestionIndex].image_url!}
                        alt={`Minh họa câu hỏi`}
                        className="max-h-64 object-contain rounded-lg"
                      />
                    </div>
                  )}

                  {/* Choices Grid */}
                  <div className="space-y-3">
                    {(questionChoices[examQuestions[currentQuestionIndex].id] || []).map((choice, cIndex) => {
                      const label = String.fromCharCode(65 + cIndex);
                      const userAnswer = userAnswers[examQuestions[currentQuestionIndex].id];
                      const isSelected = userAnswer === choice;
                      const isCorrect = normalizeText(choice) === normalizeText(examQuestions[currentQuestionIndex].correct_answer);

                      // Style logic
                      let choiceStyle = 'border-neutral-200 bg-white hover:border-blue-400 hover:bg-blue-50/20';
                      let labelStyle = 'bg-neutral-100 text-neutral-600';
                      let suffixIcon = null;

                      if (showReview) {
                        if (isCorrect) {
                          choiceStyle = 'border-green-300 bg-green-50/30 text-green-900 font-semibold';
                          labelStyle = 'bg-green-600 text-white';
                          suffixIcon = <CheckCircle2 className="text-green-600 shrink-0" size={20} />;
                        } else if (isSelected) {
                          choiceStyle = 'border-red-300 bg-red-50/30 text-red-900 font-semibold';
                          labelStyle = 'bg-red-600 text-white';
                          suffixIcon = <XCircle className="text-red-600 shrink-0" size={20} />;
                        }
                      } else {
                        // Exam taking mode
                        if (isSelected) {
                          choiceStyle = 'border-blue-500 bg-blue-50/40 text-blue-900 font-semibold';
                          labelStyle = 'bg-blue-600 text-white';
                        }
                      }

                      return (
                        <button
                          key={cIndex}
                          disabled={showReview}
                          onClick={() => handleAnswerSelect(examQuestions[currentQuestionIndex].id, choice)}
                          className={`w-full flex items-center justify-between text-left p-3.5 rounded-xl border-2 transition-all duration-200 text-sm group ${choiceStyle}`}
                        >
                          <div className="flex items-center gap-3.5">
                            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shadow-sm shrink-0 ${labelStyle}`}>
                              {label}
                            </span>
                            <span className="text-neutral-800 font-medium leading-relaxed">{choice}</span>
                          </div>
                          {suffixIcon}
                        </button>
                      );
                    })}
                  </div>

                  {/* Review Mode Explanation details */}
                  {showReview && (
                    <div className="mt-4 p-4 rounded-xl bg-blue-50/50 border border-blue-100 text-sm text-neutral-800 space-y-2">
                      <p className="font-bold text-blue-900 flex items-center gap-1.5">
                        <Sparkles size={16} /> Giải thích đáp án:
                      </p>
                      <p className="font-medium text-neutral-700">
                        Đáp án chuẩn: <span className="text-green-700 font-extrabold">"{examQuestions[currentQuestionIndex].correct_answer}"</span>
                      </p>
                      {examQuestions[currentQuestionIndex].explanation ? (
                        <p className="text-neutral-600 text-xs md:text-sm italic pt-2 border-t border-blue-100/50 leading-relaxed">
                          {examQuestions[currentQuestionIndex].explanation}
                        </p>
                      ) : (
                        <p className="text-neutral-500 text-xs italic pt-2 border-t border-blue-100/50">
                          (Không có giải thích chi tiết cho câu hỏi này. Vui lòng ghi nhớ đáp án chuẩn)
                        </p>
                      )}
                    </div>
                  )}

                  {/* Navigation Footer */}
                  <div className="flex justify-between items-center pt-4 border-t border-neutral-100">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                      disabled={currentQuestionIndex === 0}
                      leftIcon={<ArrowLeft size={16} />}
                    >
                      Câu trước
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentQuestionIndex((prev) => Math.min(examQuestions.length - 1, prev + 1))}
                      disabled={currentQuestionIndex === examQuestions.length - 1}
                      rightIcon={<ArrowRight size={16} />}
                    >
                      Câu tiếp
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Question Grid Navigation */}
            <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-4">
              <h3 className="font-extrabold text-neutral-800 text-sm uppercase tracking-wider text-neutral-400">
                Bản đồ câu hỏi
              </h3>

              <div className="grid grid-cols-5 gap-2 max-h-80 overflow-y-auto p-1">
                {examQuestions.map((q, idx) => {
                  const number = idx + 1;
                  const isCurrent = idx === currentQuestionIndex;
                  const answerState = userAnswers[q.id];

                  // Styles determination
                  let itemStyle = 'bg-neutral-50 text-neutral-600 border border-neutral-200';
                  if (showReview) {
                    const isCorrect = normalizeText(answerState || '') === normalizeText(q.correct_answer);
                    if (isCorrect) {
                      itemStyle = 'bg-green-600 text-white border-transparent';
                    } else if (answerState) {
                      itemStyle = 'bg-red-600 text-white border-transparent';
                    } else {
                      itemStyle = 'bg-red-50 text-red-600 border border-red-200';
                    }
                  } else {
                    // Taking exam
                    if (answerState) {
                      itemStyle = 'bg-blue-600 text-white border-transparent';
                    }
                  }

                  if (isCurrent) {
                    itemStyle += ' ring-2 ring-offset-1 ring-blue-500';
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(idx)}
                      className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-black transition-all hover:scale-105 active:scale-95 ${itemStyle}`}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="pt-4 border-t border-neutral-100 space-y-2">
                {!showReview ? (
                  <>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="w-3.5 h-3.5 rounded bg-neutral-50 border border-neutral-300" />
                      <span>Chưa trả lời</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="w-3.5 h-3.5 rounded bg-blue-600" />
                      <span>Đã trả lời</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="w-3.5 h-3.5 rounded bg-green-600" />
                      <span>Trả lời Đúng</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="w-3.5 h-3.5 rounded bg-red-600" />
                      <span>Trả lời Sai / Bỏ trống</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            3. RESULT SUMMARY SCREEN
            ============================================================ */}
        {currentState === 'result' && !showReview && examResult && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Status Banner */}
            <div
              className={`p-8 rounded-2xl border text-center space-y-3 shadow-md relative overflow-hidden ${examResult.isPassed
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-800'
                }`}
            >
              <div className="flex justify-center">
                {examResult.isPassed ? (
                  <CheckCircle2 size={56} className="text-green-600" />
                ) : (
                  <XCircle size={56} className="text-red-600" />
                )}
              </div>
              <h2 className="text-2xl font-black uppercase">
                KẾT QUẢ: {examResult.isPassed ? 'ĐẠT' : 'KHÔNG ĐẠT'}
              </h2>
              {examResult.failedByCritical && (
                <p className="text-sm text-red-700 font-extrabold flex items-center justify-center gap-1.5 bg-red-100/50 py-1.5 px-3 rounded-xl max-w-sm mx-auto">
                  <AlertTriangle size={16} /> Sai câu hỏi điểm liệt!
                </p>
              )}
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                {examResult.isPassed
                  ? 'Chúc mừng bạn đã vượt qua đề thi thử lý thuyết lái xe. Hãy tiếp tục ôn luyện để chuẩn bị cho kỳ thi chính thức!'
                  : 'Rất tiếc điểm số của bạn chưa đạt yêu cầu hoặc bạn đã trả lời sai câu hỏi điểm liệt. Vui lòng xem lại và thi lại.'}
              </p>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white border border-neutral-200 rounded-xl p-4 text-center">
                <div className="text-xs font-bold text-neutral-400 uppercase">Điểm số</div>
                <div className="text-2xl font-black text-neutral-800 mt-1">
                  {examResult.correctAnswers} / {examResult.totalQuestions}
                </div>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4 text-center">
                <div className="text-xs font-bold text-neutral-400 uppercase">Thời gian thi</div>
                <div className="text-2xl font-black text-neutral-800 mt-1">
                  {formatTime((config?.timeLimit || 0) * 60 - timeLeft)}
                </div>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4 text-center">
                <div className="text-xs font-bold text-neutral-400 uppercase">Hạng thi</div>
                <div className="text-2xl font-black text-blue-700 mt-1 uppercase">
                  {selectedCategory}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-4 pt-4">
              <Button
                variant="primary"
                fullWidth
                onClick={() => setShowReview(true)}
                leftIcon={<BookOpenCheck size={18} />}
              >
                Xem lại bài thi
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={handleStartExam}
                leftIcon={<RotateCcw size={18} />}
              >
                Thi lại đề khác
              </Button>
              <Button variant="outline" fullWidth onClick={handleExitExam}>
                Quay lại danh sách
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Confirm dialog wrapper */}
      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
