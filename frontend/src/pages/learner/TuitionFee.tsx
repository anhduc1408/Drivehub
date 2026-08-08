import { useState, useEffect, useRef } from "react";
import { useTuition } from "@/hooks/useTuition";
import { PageLoading } from "@/components/ui/LoadingSpinner";
import { Modal, Button } from "@/components/ui";
import { FaCheck } from "react-icons/fa";
import { uploadService } from "@/services/upload.service";
import { tuitionService } from "@/services/tuition.service";
import { paymentService } from "@/services/payment.service";
import { useAuthStore } from "@/store";
import { API_BASE_URL } from "@/constants";
import { useToast } from "@/hooks";

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
};

const formatDate = (dateString: string | null) => {
  if (!dateString) return "N/A";
  return new Intl.DateTimeFormat("vi-VN").format(new Date(dateString));
};

export default function TuitionFee() {
  const { data, isLoading, isError, refetch } = useTuition();
  const { user } = useAuthStore();
  const { success: toastSuccess, error: toastError } = useToast();
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // States for offline payment
  const [paymentOptionsModalOpen, setPaymentOptionsModalOpen] = useState(false);
  const [offlinePaymentModalOpen, setOfflinePaymentModalOpen] = useState(false);
  const [selectedItemForPayment, setSelectedItemForPayment] =
    useState<any>(null);
  const [offlineFile, setOfflineFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedPlanIdRef = useRef<number | null>(null);
  selectedPlanIdRef.current =
    selectedItemForPayment?.registrationFeePlanId || null;

  const isOfflineModalOpenRef = useRef<boolean>(false);
  isOfflineModalOpenRef.current = offlinePaymentModalOpen;

  useEffect(() => {
    if (!user) return;

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    let wsHost = "localhost:8080";
    if (API_BASE_URL.startsWith("http")) {
      wsHost = API_BASE_URL.replace(/^https?:\/\//, "");
    } else {
      wsHost = window.location.host;
    }
    const wsUrl = `${wsProtocol}//${wsHost}/ws/offline-payment?userId=${user.userId || user.id}`;

    console.log("[WebSocket] Connecting to:", wsUrl);
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("[WebSocket] Connection established");
    };

    ws.onmessage = (event) => {
      try {
        const messageData = JSON.parse(event.data);
        console.log("[WebSocket] Message received:", messageData);
        if (messageData.event === "payment_success" && messageData.planId) {
          if (
            isOfflineModalOpenRef.current &&
            selectedPlanIdRef.current === messageData.planId
          ) {
            toastSuccess(
              "Thành công",
              "Yêu cầu thanh toán cho đợt này đã được gửi thành công!",
            );
            setOfflinePaymentModalOpen(false);
            setOfflineFile(null);
            refetch();
          }
        }
      } catch (err) {
        console.error("[WebSocket] Error parsing message:", err);
      }
    };

    ws.onerror = (error) => {
      console.error("[WebSocket] Error:", error);
    };

    ws.onclose = (event) => {
      console.log("[WebSocket] Connection closed:", event.reason);
    };

    return () => {
      ws.close();
    };
  }, [user, refetch]);

  const handleOpenPaymentOptions = (item: any) => {
    setSelectedItemForPayment(item);
    setPaymentOptionsModalOpen(true);
  };

  const handleSelectOnline = async () => {
    setPaymentOptionsModalOpen(false);
    if (!selectedItemForPayment) return;

    try {
      setIsSubmitting(true);
      const res = await paymentService.createPaymentLink({
        registrationFeePlanId: selectedItemForPayment.registrationFeePlanId,
        amount: selectedItemForPayment.amount,
        description: `Dong hoc phi ${selectedItemForPayment.paymentRound}`,
      });

      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else {
        toastError(
          "Lỗi thanh toán",
          "Không nhận được đường dẫn thanh toán từ cổng PayOS!",
        );
      }
    } catch (err: any) {
      console.error("Lỗi khi thanh toán online:", err);
      toastError(
        "Lỗi thanh toán",
        err?.response?.data?.message ||
        "Không thể tạo liên kết thanh toán online!",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectOffline = () => {
    setPaymentOptionsModalOpen(false);
    setOfflinePaymentModalOpen(true);
  };

  const handleSubmitOfflinePayment = async () => {
    if (!offlineFile) {
      toastError("Thiếu thông tin", "Vui lòng chọn ảnh minh chứng!");
      return;
    }

    try {
      setIsSubmitting(true);
      const imageUrl = await uploadService.uploadImage(offlineFile);
      await tuitionService.submitOfflinePayment(
        selectedItemForPayment.registrationFeePlanId,
        imageUrl,
      );
      toastSuccess(
        "Thành công",
        "Gửi yêu cầu thanh toán thành công. Đang chờ duyệt!",
      );
      setOfflinePaymentModalOpen(false);
      setOfflineFile(null);
      refetch();
    } catch (error) {
      toastError("Lỗi", "Có lỗi xảy ra khi gửi yêu cầu thanh toán!");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <PageLoading />;
  if (isError || !data)
    return (
      <div className="p-6 text-red-600">
        Có lỗi xảy ra khi tải dữ liệu học phí.
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8">
      {/* Warning Banner */}
      {data.amountPaid === 0 && (
        <div className="mb-8 bg-red-50/80 border border-red-100 p-5 rounded-2xl flex items-start gap-4">
          <div className="bg-red-100/80 text-red-600 p-2 rounded-xl flex-shrink-0 flex items-center justify-center">
            <span
              className="material-symbols-outlined text-2xl"
              data-icon="info"
            ></span>
          </div>
          <div className="flex-1">
            <h3 className="text-red-800 font-bold text-base mb-3 mt-0.5">Thông báo về học phí và khóa học bạn đang quan tâm</h3>
            <div className="bg-white p-4 rounded-xl shadow-sm border border-red-50/50">
              <p className="text-slate-700 text-sm font-medium mb-1.5">
                Các khoá học chưa hoàn thành đợt đóng phí đầu tiên đã được áp
                dụng theo mức học phí mới nhất hoặc sẽ không được hỗ trợ thi từ
                Trung Tâm.
              </p>
              <p className="text-red-600 text-sm italic font-medium">
                Lưu ý: Vui lòng đóng phí đợt 1 ngay để chốt giá và giữ chỗ chính
                thức.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <header className="mb-8">
        <h1 className="font-bold  text-xl text-on-surface">
          Thông tin học phí
        </h1>
        <p className=" text-lg text-on-surface-variant mt-2 max-w-2xl">
          Quản lý minh bạch lịch sử thanh toán, công nợ và các đợt phí đào tạo
          hạng lái xe B2 tại Trần Long DriveHub.
        </p>
      </header>

      {/* Summary Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Card 1: Total */}
        <div className="bg-surface border border-slate-200 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="material-symbols-outlined text-primary bg-primary-fixed p-2 rounded-lg" data-icon="account_balance_wallet">Tổng học phí</span>
          </div>
          <p className="font-bold  text-xl text-on-surface">
            {formatCurrency(data.totalTuition)}
          </p>
        </div>

        {/* Card 2: Paid */}
        <div className="bg-surface border border-slate-200 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="material-symbols-outlined text-secondary bg-teal-100 p-2 rounded-lg" data-icon="verified">Số tiền đã nộp</span>
          </div>
          <p className="font-bold  text-xl text-on-surface">
            {formatCurrency(data.amountPaid)}
          </p>
        </div>

        {/* Card 3: Overdue Debt (BR-2) */}
        <div className={`bg-surface border ${data.isOverdue ? 'border-red-300' : 'border-slate-200'} p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow`}>
          <div className="flex items-center justify-between mb-4">
            {data.isOverdue ? (
              <>
                <span className="material-symbols-outlined text-red-600 bg-red-100 p-2 rounded-lg" data-icon="warning">Quá hạn</span>
              </>
            ) : (
              <span className="material-symbols-outlined text-tertiary bg-blue-100 p-2 rounded-lg" data-icon="credit_score">Công nợ còn lại</span>
            )}
          </div>
          <p
            className={`font-bold  text-xl ${data.isOverdue ? "text-red-600" : "text-on-surface"}`}
          >
            {formatCurrency(data.remainingDebt)}
          </p>
        </div>

        {/* Card 4: Deadline */}
        <div className="bg-surface border border-slate-200 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="material-symbols-outlined text-tertiary bg-blue-100 p-2 rounded-lg" data-icon="event">Hạn chót đóng học phí</span>
          </div>
          <p className="font-bold  text-xl text-on-surface">
            {formatDate(data.nearestDueDate)}
          </p>
        </div>
      </section>

      {/* Detailed Payment Table Section */}
      <section className="lg:col-span-2">
        <div className="bg-surface border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-white">
            <h2 className="font-bold text-xl text-on-surface flex items-center gap-2">
              Lịch sử thanh toán chi tiết
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-on-surface-variant font-medium text-sm uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 border-b border-slate-200">Đợt thanh toán</th>
                  <th className="px-6 py-4 border-b border-slate-200 text-center">Ngày đóng/Hạn chót</th>
                  <th className="px-6 py-4 border-b border-slate-200 text-right">Số tiền</th>
                  <th className="px-6 py-4 border-b border-slate-200 text-right">Trạng thái</th>
                  <th className="px-6 py-4 border-b border-slate-200 text-right">Mã GD</th>
                  <th className="px-6 py-4 border-b border-slate-200 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="text-base divide-y divide-slate-200">
                {data.details.map((item, index) => {
                  const isPaid = (status: string) =>
                    status === "APPROVED" ||
                    status === "PAID" ||
                    status === "SUCCESS" ||
                    status === "PAID_LATE" ||
                    status === "PAID_LATE_CONFLICT";

                  const isPrecedingUnpaid = data.details.some(
                    (p) =>
                      p.submission !== undefined &&
                      item.submission !== undefined &&
                      p.submission < item.submission &&
                      !isPaid(p.status),
                  );

                  return (
                    <tr
                      key={index}
                      className={`hover:bg-white transition-colors ${item.isOverdue ? "bg-red-50" : ""}`}
                    >
                      <td className="px-6 py-5">
                        <div className="text-on-surface">
                          {item.paymentRound}
                        </div>
                        <div className="text-sm text-on-surface-variant">
                          {item.description}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center text-on-surface-variant">
                        {formatDate(item.paymentDate)}
                      </td>
                      <td
                        className={`px-6 py-5 text-right ${item.isOverdue ? "text-red-600" : "text-on-surface"}`}
                      >
                        {formatCurrency(item.amount)}
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex flex-col items-end">
                          {isPaid(item.status) ? (
                            <>
                              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-[11px] mb-1">
                                Đã xác nhận
                              </span>
                            </>
                          ) : item.status === "WAITING_APPROVAL" ? (
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-[11px] mb-1">
                              Đang chờ duyệt
                            </span>
                          ) : item.status === "PENDING_PAYMENT" ? (
                            <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-[11px] mb-1">
                              Đang thanh toán
                            </span>
                          ) : isPrecedingUnpaid ? (
                            <>
                              <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-full text-[11px] mb-1">
                                Chưa đóng
                              </span>
                              <span className="text-[11px] text-slate-400 italic">
                                Cần đóng đợt trước
                              </span>
                            </>
                          ) : item.isOverdue ? (
                            <>
                              <span className="px-2 py-1 bg-red-100 text-red-600 rounded-full text-[11px] mb-1">
                                Quá hạn
                              </span>
                              <span className="text-sm text-red-600 italic">
                                Cần thanh toán ngay
                              </span>
                            </>
                          ) : (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-[11px] mb-1">
                              Chưa đóng
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <span className="text-sm text-on-surface-variant">
                          {item.transactionCode
                            ? item.transactionCode
                            : "Chưa có"}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right">
                        {isPaid(item.status) ? (
                          <button
                            className="px-4 py-2 bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors duration-300 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 w-full max-w-[140px] ml-auto group"
                            onClick={() => setSelectedItem(item)}
                          >
                            Chi tiết
                          </button>
                        ) : item.status === "WAITING_APPROVAL" ? (
                          <button
                            className="px-4 py-2 bg-slate-100 text-slate-400 cursor-not-allowed rounded-lg font-semibold text-sm flex items-center justify-center gap-2 w-full max-w-[140px] ml-auto"
                            disabled
                          >
                            Đang chờ duyệt
                          </button>
                        ) : item.status === "PENDING_PAYMENT" ? (
                          <button
                            className="px-4 py-2 bg-slate-100 text-slate-400 cursor-not-allowed rounded-lg font-semibold text-sm flex items-center justify-center gap-2 w-full max-w-[140px] ml-auto"
                            disabled
                          >
                            Đang thanh toán
                          </button>
                        ) : isPrecedingUnpaid ? (
                          <button
                            className="px-4 py-2 bg-slate-100 text-slate-400 cursor-not-allowed rounded-lg font-semibold text-sm flex items-center justify-center gap-2 w-full max-w-[140px] ml-auto"
                            disabled
                            title="Vui lòng thanh toán các đợt học phí trước đó"
                          >
                            Chưa thể đóng
                          </button>
                        ) : (
                          <button
                            className="px-4 py-2 bg-primary text-white hover:bg-primary-600 transition-colors duration-300 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 w-full max-w-[140px] ml-auto hover:-translate-y-0.5 active:translate-y-0"
                            onClick={() => handleOpenPaymentOptions(item)}
                          >
                            Thanh toán
                          </button>
                        )}
                      </td>

                    </tr>
                  );
                })}
                {data.details.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-5 text-center text-on-surface-variant">
                      Hiện chưa có thông tin về học phí.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {data.details.length > 0 && (
            <div className="p-4 bg-white text-center">
              <button className="text-primary font-bold text-sm hover:underline">Xem tất cả lịch sử giao dịch</button>
            </div>
          )}
        </div>
      </section>

      <Modal
        open={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        title=""
        size="md"
        footer={
          <Button
            className="w-full sm:w-auto"
            variant="outline"
            onClick={() => setSelectedItem(null)}
          >
            Đóng
          </Button>
        }
      >
        {selectedItem && (
          <div className="flex flex-col items-center pt-2 pb-4">
            {/* Header Icon & Amount */}
            <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mb-5 shadow-inner border border-green-100">
              <span
                className="material-symbols-outlined text-green-500 text-4xl"
                data-icon="check_circle"
              >
                <FaCheck />
              </span>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-800 mb-2 tracking-tight">{formatCurrency(selectedItem.amount)}</h3>
            <span className="px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-xs font-bold tracking-wider uppercase mb-8 shadow-sm border border-green-200">
              Giao dịch thành công
            </span>

            {/* Details List */}
            <div className="w-full bg-slate-50/80 rounded-2xl p-5 border border-slate-100 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 font-medium">Đợt thanh toán</span>
                <span className="font-bold text-slate-800">{selectedItem.paymentRound}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 font-medium">Ngày đóng</span>
                <span className="font-bold text-slate-800">{formatDate(selectedItem.paymentDate)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500 font-medium">Mã giao dịch</span>
                <span className="font-mono text-sm font-bold bg-white px-3 py-1 rounded-md border border-slate-200 text-slate-700 shadow-sm">
                  {selectedItem.transactionCode || 'Chưa có'}
                </span>
              </div>
            </div>

            {/* Note Section */}
            <div className="w-full mt-6 text-left">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-widest ml-1 mb-2 block">Ghi chú</span>
              <div className="bg-white p-4 rounded-xl text-sm border border-slate-100 text-slate-600 leading-relaxed shadow-sm flex items-start gap-3">
                <p className="flex-1">
                  {selectedItem.description
                    ? selectedItem.description
                    : "Không có thông tin ghi chú cho đợt thanh toán này."}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Payment Options Modal */}
      <Modal
        open={paymentOptionsModalOpen}
        onClose={() => setPaymentOptionsModalOpen(false)}
        title="Chọn phương thức thanh toán"
        size="md"
        footer={
          <Button
            variant="outline"
            onClick={() => setPaymentOptionsModalOpen(false)}
          >
            Hủy
          </Button>
        }
      >
        <div className="flex flex-col gap-4 py-4">
          <Button
            className="w-full justify-center h-12 text-base font-semibold"
            onClick={handleSelectOnline}
          >
            Thanh toán Online (VNPay/PayOS)
          </Button>
          <Button
            variant="outline"
            className="w-full justify-center h-12 text-base font-semibold border-primary text-primary hover:bg-primary/5"
            onClick={handleSelectOffline}
          >
            Thanh toán ngoài(upload minh chứng)
          </Button>
        </div>
      </Modal>

      {/* Offline Payment Modal */}
      <Modal
        open={offlinePaymentModalOpen}
        onClose={() => {
          setOfflinePaymentModalOpen(false);
          setOfflineFile(null);
        }}
        title="Xác nhận thanh toán ngoài"
        size="md"
        footer={
          <div className="flex gap-3 justify-end w-full">
            <Button
              variant="outline"
              onClick={() => {
                setOfflinePaymentModalOpen(false);
                setOfflineFile(null);
              }}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button
              onClick={handleSubmitOfflinePayment}
              disabled={isSubmitting || !offlineFile}
            >
              {isSubmitting ? "Đang gửi..." : "Gửi yêu cầu"}
            </Button>
          </div>
        }
      >
        {selectedItemForPayment && (
          <div className="flex flex-col gap-5 py-2">
            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">Đợt nộp:</span>
                <span className="font-bold text-slate-800">{selectedItemForPayment.paymentRound}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">Nội dung (Khóa học):</span>
                <span className="font-bold text-slate-800 text-right max-w-[200px] truncate" title={selectedItemForPayment.description}>
                  {selectedItemForPayment.description || 'Chưa rõ'}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-blue-200/50">
                <span className="text-sm font-semibold text-slate-700">
                  Số tiền cần đóng:
                </span>
                <span className="font-bold text-primary text-lg">
                  {formatCurrency(selectedItemForPayment.amount)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Ảnh minh chứng giao dịch <span className="text-red-500">*</span>
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-xl hover:bg-slate-50 transition-colors">
                <div className="space-y-1 text-center">
                  {offlineFile ? (
                    <div className="flex flex-col items-center">
                      <img
                        src={URL.createObjectURL(offlineFile)}
                        alt="Preview"
                        className="h-32 object-contain mb-3 rounded-md"
                      />
                      <div className="flex text-sm text-slate-600">
                        <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-primary hover:text-primary-600 focus-within:outline-none">
                          <span>Đổi ảnh khác</span>
                          <input
                            id="file-upload"
                            name="file-upload"
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files?.[0])
                                setOfflineFile(e.target.files[0]);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-4xl text-slate-400 mb-2" data-icon="cloud_upload"></span>
                      <div className="flex text-sm text-slate-600 justify-center">
                        <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-primary hover:text-primary-600 focus-within:outline-none">
                          <span>Tải ảnh lên</span>
                          <input
                            id="file-upload"
                            name="file-upload"
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files?.[0])
                                setOfflineFile(e.target.files[0]);
                            }}
                          />
                        </label>
                        <p className="pl-1">hoặc kéo thả vào đây</p>
                      </div>
                      <p className="text-xs text-slate-500 mt-2">PNG, JPG, GIF tối đa 5MB</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}