import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Form, FormActions } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { rejectCancelSchema, RejectCancelFormValues } from '@/types/cancelRequest';
import { useRejectCancelRequest } from '@/hooks';

interface RejectCancelModalProps {
  isOpen: boolean;
  onClose: () => void;
  cancelRequestId: number | null;
}

export function RejectCancelModal({ isOpen, onClose, cancelRequestId }: RejectCancelModalProps) {
  const { mutateAsync: rejectRequest, isPending } = useRejectCancelRequest();

  const form = useForm<RejectCancelFormValues>({
    resolver: zodResolver(rejectCancelSchema),
    defaultValues: { reason: '' }
  });

  const onSubmit = async (data: RejectCancelFormValues) => {
    if (!cancelRequestId) return;
    try {
      await rejectRequest({ id: cancelRequestId, data });
      form.reset();
      onClose();
    } catch (error) {
      // Error handled in hook
    }
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Từ chối yêu cầu hủy buổi học"
      size="md"
    >
      <Form onSubmit={form.handleSubmit(onSubmit)} loading={isPending}>
        <div className="py-2">
          <Input 
            {...form.register('reason')} 
            label="Lý do từ chối"
            placeholder="Nhập lý do từ chối để thông báo cho học viên" 
            error={form.formState.errors.reason?.message}
          />
        </div>
        <FormActions 
          onCancel={handleClose} 
          submitLabel="Từ chối yêu cầu" 
          cancelLabel="Quay lại" 
          loading={isPending} 
        />
      </Form>
    </Modal>
  );
}
