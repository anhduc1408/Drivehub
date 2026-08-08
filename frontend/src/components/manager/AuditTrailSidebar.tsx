import { useProfileAudits } from '@/services/profileManagement.service';
import { format } from 'date-fns';
import { X, Clock, User, Activity } from 'lucide-react';
import { ProfileAuditLogResponse } from '@/types/profileManagement';

interface AuditTrailSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  enrollmentId: number | null;
}

export function AuditTrailSidebar({ isOpen, onClose, enrollmentId }: AuditTrailSidebarProps) {
  const { data: audits, isLoading } = useProfileAudits(enrollmentId!, !!enrollmentId && isOpen);

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/30 z-40 transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-surface shadow-xl z-50 transform transition-transform duration-300 flex flex-col border-l border-outline-variant">
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-lowest">
          <div>
            <h2 className="text-lg font-bold text-on-surface">Lịch sử tác động</h2>
            {enrollmentId && <p className="text-sm text-on-surface-variant">Mã Hồ Sơ: HS-{enrollmentId}</p>}
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-surface-container-highest rounded-full transition-colors text-on-surface-variant hover:text-on-surface"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex justify-center items-center h-full text-on-surface-variant">
              <span className="animate-pulse">Đang tải lịch sử...</span>
            </div>
          ) : !audits || audits.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-on-surface-variant gap-2">
              <Clock size={48} className="opacity-20" />
              <p>Chưa có lịch sử tác động nào</p>
            </div>
          ) : (
            <div className="relative border-l-2 border-primary-container ml-3 space-y-8">
              {audits.map((log: ProfileAuditLogResponse) => (
                <div key={log.id} className="relative pl-6">
                  <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-primary ring-4 ring-surface" />
                  
                  <div className="bg-surface-container-lowest rounded-lg p-4 border border-outline-variant shadow-sm relative">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity size={16} className="text-primary" />
                      <span className="font-semibold text-on-surface text-sm">{formatActionType(log.actionType)}</span>
                    </div>
                    
                    <div className="space-y-1.5 text-sm">
                      <div className="flex items-center gap-2 text-on-surface-variant">
                        <Clock size={14} />
                        <span>{format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm:ss')}</span>
                      </div>
                      
                      {log.actorName && (
                        <div className="flex items-center gap-2 text-on-surface-variant">
                          <User size={14} />
                          <span>{log.actorName} (ID: {log.actorId})</span>
                        </div>
                      )}
                      
                      {log.ipAddress && (
                        <div className="flex items-center gap-2 text-on-surface-variant text-xs opacity-70">
                          <span>IP: {log.ipAddress}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function formatActionType(action: string) {
  switch(action) {
    case 'DELEGATE_PROFILE': return 'Gán hồ sơ cho Sale';
    case 'REASSIGN_PROFILE': return 'Thu hồi & Gán lại Sale';
    case 'SPOT_CHECK_REJECT_STRIKE': return 'Manager hủy hồ sơ (Ghi nhận Vi phạm)';
    case 'SUBMIT_PROFILE': return 'Nộp hồ sơ mới';
    case 'APPROVE_IDENTITY': return 'Duyệt danh tính';
    case 'APPROVE': return 'Phê duyệt hồ sơ';
    case 'REJECT_PROFILE': 
    case 'REJECT': return 'Từ chối hồ sơ';
    case 'AUTO_REJECT': return 'Hệ thống tự động từ chối (Hết hạn giấy KSK)';
    default: return action;
  }
}
