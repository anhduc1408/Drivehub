import { useEffect, useState, useCallback } from 'react';
import { 
  Table, 
  Badge, 
  Button, 
  Input, 
  Select, 
  Modal, 
  Pagination,
  ConfirmDialog
} from '@/components/ui';
import { useToast, usePagination, useConfirm } from '@/hooks';
import { userService, authService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import type { User, Role } from '@/types';
import { getErrorMessage, formatDate } from '@/lib/utils';
import { 
  UserPlus, 
  Search, 
  Mail, 
  Phone, 
  Lock, 
  Unlock,
  Eye, 
  EyeOff, 
  ShieldCheck, 
  ArrowLeft, 
  Users,
  Shield,
  HelpCircle
} from 'lucide-react';

const ALLOWED_ROLES = [
  { value: 'USER', label: 'USER (Người dùng)', description: 'Tài khoản công cộng, học viên tự do hoặc đăng ký ban đầu' },
  { value: 'MANAGER', label: 'MANAGER (Quản lý)', description: 'Quản trị viên phòng ban, quản lý đào tạo, tài chính, sân tập' },
  { value: 'SALE', label: 'SALE (Tư vấn viên)', description: 'Nhân viên kinh doanh, tư vấn tuyển sinh và duyệt hồ sơ' },
  { value: 'INSTRUCTOR', label: 'INSTRUCTOR (Giảng viên)', description: 'Giáo viên hướng dẫn thực hành lái xe và dạy lý thuyết' }
];

export default function HrAdministration() {
  const { success, error: toastError, warning } = useToast();
  const { page, size, onPageChange, onSizeChange } = usePagination();
  const { user: currentUser } = useAuthStore();
  const { confirm, confirmProps } = useConfirm();
  
  // State for user list
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // State for role assignment
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [selectedUserForRole, setSelectedUserForRole] = useState<User | null>(null);
  const [selectedRoleModalRoles, setSelectedRoleModalRoles] = useState<string[]>([]);
  const [isUpdatingRoles, setIsUpdatingRoles] = useState(false);
  const [roleModalError, setRoleModalError] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await userService.getUsers({
        page: page + 1, // backend is 1-indexed
        size,
        search: debouncedSearch || undefined,
        role: roleFilter || undefined
      });
      
      // PageResponse returns data in `data` field
      setUsers(res.data || []);
      setTotalPages(res.totalPages || 0);
      setTotalElements(res.totalElements || 0);
    } catch (err) {
      toastError('Không thể tải danh sách tài khoản', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, size, debouncedSearch, roleFilter, toastError]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Role modal handlers
  const handleOpenRoleModal = (u: User) => {
    setSelectedUserForRole(u);
    const editableRoleNames = ['USER', 'MANAGER', 'SALE', 'INSTRUCTOR'];
    const currentEditableRoles = u.roles
      ?.filter((r) => editableRoleNames.includes(r.name))
      .map((r) => r.name) || [];
    setSelectedRoleModalRoles(currentEditableRoles);
    setRoleModalError(null);
    setIsRoleModalOpen(true);
  };

  const handleRoleModalRoleChange = (roleVal: string, isChecked: boolean) => {
    if (roleVal === 'USER') {
      if (isChecked) {
        setSelectedRoleModalRoles(['USER']);
      } else {
        setSelectedRoleModalRoles([]);
      }
    } else {
      if (isChecked) {
        setSelectedRoleModalRoles((prev) => {
          const filtered = prev.filter((r) => r !== 'USER');
          return [...filtered, roleVal];
        });
      } else {
        setSelectedRoleModalRoles((prev) => prev.filter((r) => r !== roleVal));
      }
    }
    setRoleModalError(null);
  };

  const isRoleModalRoleDisabled = (roleVal: string) => {
    if (selectedRoleModalRoles.includes('USER') && roleVal !== 'USER') {
      return true;
    }
    if (
      roleVal === 'USER' &&
      selectedRoleModalRoles.some((r) => r === 'MANAGER' || r === 'SALE' || r === 'INSTRUCTOR')
    ) {
      return true;
    }
    return false;
  };

  const handleSaveRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForRole) return;

    if (selectedRoleModalRoles.length === 0) {
      setRoleModalError('Vui lòng chọn ít nhất một vai trò');
      return;
    }

    try {
      setIsUpdatingRoles(true);
      await userService.changeRole(selectedUserForRole.id, selectedRoleModalRoles);
      success('Phân quyền thành công', `Đã cập nhật vai trò cho tài khoản ${selectedUserForRole.email}.`);
      setIsRoleModalOpen(false);
      fetchUsers();
    } catch (err) {
      toastError('Phân quyền thất bại', getErrorMessage(err));
    } finally {
      setIsUpdatingRoles(false);
    }
  };

  // Modal creation states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // Form input states
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [otpCode, setOtpCode] = useState('');

  // Password visibility
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Validation errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // OTP countdown timer
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Reset form
  const resetForm = () => {
    setEmail('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setSelectedRoles([]);
    setOtpCode('');
    setModalStep(1);
    setFormErrors({});
    setShowPass(false);
    setShowConfirmPass(false);
  };

  const handleOpenModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (!isSubmitting && !isSendingOtp) {
      setIsModalOpen(false);
    }
  };

  // Role checkbox change handler applying constraints
  const handleRoleChange = (roleVal: string, isChecked: boolean) => {
    if (roleVal === 'USER') {
      if (isChecked) {
        // If USER checked, clear and disable others
        setSelectedRoles(['USER']);
      } else {
        setSelectedRoles([]);
      }
    } else {
      if (isChecked) {
        // If other role checked, filter out USER and add role
        setSelectedRoles((prev) => {
          const filtered = prev.filter((r) => r !== 'USER');
          return [...filtered, roleVal];
        });
      } else {
        setSelectedRoles((prev) => prev.filter((r) => r !== roleVal));
      }
    }

    // Clear role error if selected
    if (isChecked) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next.roles;
        return next;
      });
    }
  };

  // Checkbox disabled logic
  const isRoleDisabled = (roleVal: string) => {
    if (selectedRoles.includes('USER') && roleVal !== 'USER') {
      return true;
    }
    if (
      roleVal === 'USER' &&
      selectedRoles.some((r) => r === 'MANAGER' || r === 'SALE' || r === 'INSTRUCTOR')
    ) {
      return true;
    }
    return false;
  };

  // Step 1: Send OTP & Advance
  const handleNextStep = async () => {
    const errors: Record<string, string> = {};

    // Validate email
    if (!email) {
      errors.email = 'Vui lòng nhập email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Email không đúng định dạng';
    }

    // Validate phone
    if (!phone) {
      errors.phone = 'Vui lòng nhập số điện thoại';
    } else if (!/^\d{10,11}$/.test(phone)) {
      errors.phone = 'Số điện thoại phải từ 10 - 11 chữ số';
    }

    // Validate password
    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 8) {
      errors.password = 'Mật khẩu phải có ít nhất 8 ký tự';
    }

    // Validate confirm password
    if (!confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận mật khẩu';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp';
    }

    // Validate roles
    if (selectedRoles.length === 0) {
      errors.roles = 'Vui lòng chọn ít nhất một vai trò';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});

    try {
      setIsSendingOtp(true);
      await authService.sendOtp(email);
      success('Gửi mã OTP thành công', `Mã OTP đã được gửi đến email ${email}.`);
      setCooldown(60);
      setModalStep(2);
    } catch (err) {
      toastError('Gửi OTP thất bại', getErrorMessage(err));
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || isSendingOtp) return;
    try {
      setIsSendingOtp(true);
      await authService.sendOtp(email);
      success('Gửi lại mã OTP thành công', `Mã xác thực mới đã được gửi đến ${email}.`);
      setCooldown(60);
    } catch (err) {
      toastError('Gửi OTP thất bại', getErrorMessage(err));
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Step 2: Create account with OTP
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      warning('Nhập OTP', 'Vui lòng nhập đúng mã OTP gồm 6 chữ số.');
      return;
    }

    try {
      setIsSubmitting(true);
      await userService.createUser({
        email,
        phone,
        password,
        confirmPassword,
        otpCode,
        roles: selectedRoles
      });

      success('Tạo tài khoản thành công', `Tài khoản cho ${email} đã được khởi tạo.`);
      setIsModalOpen(false);
      resetForm();
      fetchUsers();
    } catch (err) {
      toastError('Tạo tài khoản thất bại', getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async (u: User) => {
    try {
      await userService.deactivateUser(u.id);
      success('Vô hiệu hoá tài khoản thành công!');
      fetchUsers();
    } catch (err) {
      toastError('Vô hiệu hóa thất bại', getErrorMessage(err));
    }
  };

  const handleDeactivateConfirm = (u: User) => {
    confirm({
      title: 'Bạn có chắc chắn muốn vô hiệu hoá tài khoản này?',
      message: 'Người dùng sẽ không thể đăng nhập vào hệ thống.',
      variant: 'danger',
      confirmLabel: 'Xác nhận',
      cancelLabel: 'Hủy',
      onConfirm: () => handleDeactivate(u)
    });
  };

  const handleActivate = async (u: User) => {
    try {
      await userService.activateUser(u.id);
      success('Kích hoạt tài khoản thành công!');
      fetchUsers();
    } catch (err) {
      toastError('Kích hoạt thất bại', getErrorMessage(err));
    }
  };

  const handleActivateConfirm = (u: User) => {
    confirm({
      title: 'Bạn có chắc chắn muốn kích hoạt tài khoản này?',
      message: 'Người dùng sẽ có thể đăng nhập lại vào hệ thống.',
      variant: 'info',
      confirmLabel: 'Xác nhận',
      cancelLabel: 'Hủy',
      onConfirm: () => handleActivate(u)
    });
  };

  // Table Columns Definition
  const columns = [
    {
      key: 'user',
      header: 'Họ tên / Email',
      render: (_: any, row: any) => {
        const u = row as User;
        const displayName = u.fullName || u.email.split('@')[0];
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-on-surface">{displayName}</div>
              <div className="text-xs text-on-surface-variant flex items-center gap-1">
                <Mail size={12} className="text-neutral-400" />
                <span>{u.email}</span>
              </div>
            </div>
          </div>
        );
      }
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      render: (_: any, row: any) => {
        const u = row as User;
        return (
          <div className="flex items-center gap-1.5 text-on-surface">
            <Phone size={14} className="text-neutral-400" />
            <span>{u.phone}</span>
          </div>
        );
      }
    },
    {
      key: 'roles',
      header: 'Vai trò',
      render: (_: any, row: any) => {
        const u = row as User;
        const roles = u.roles || [];
        const roleChunks = [];
        for (let i = 0; i < roles.length; i += 2) {
          roleChunks.push(roles.slice(i, i + 2));
        }
        return (
          <div className="flex flex-col gap-1 w-max">
            {roleChunks.map((chunk, chunkIdx) => (
              <div key={chunkIdx} className="flex gap-1">
                {chunk.map((role) => {
                  let badgeVariant: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'outline' = 'outline';
                  
                  if (role.name === 'OWNER') badgeVariant = 'error';
                  else if (role.name === 'MANAGER') badgeVariant = 'primary';
                  else if (role.name === 'INSTRUCTOR') badgeVariant = 'success';
                  else if (role.name === 'SALE') badgeVariant = 'warning';
                  else if (role.name === 'USER') badgeVariant = 'secondary';
                  else if (role.name === 'LEARNER') badgeVariant = 'info';

                  return (
                    <Badge
                      key={role.name}
                      variant={badgeVariant}
                      label={role.name}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        );
      }
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (_: any, row: any) => {
        const u = row as User;
        const isActive = u.status !== 'INACTIVE';
        return (
          <Badge 
            variant={isActive ? 'success' : 'error'} 
            label={isActive ? 'Hoạt động' : 'Vô hiệu hóa'} 
          />
        );
      }
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (_: any, row: any) => {
        const u = row as User;
        const isSelf = currentUser && currentUser.id === u.id;
        const isActive = u.status !== 'INACTIVE';
        const hasOwnerRole = u.roles?.some(r => r.name === 'OWNER');

        if (isSelf) {
          return null;
        }

        return (
          <div className="flex items-center gap-1.5">
            {!hasOwnerRole && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleOpenRoleModal(u)}
                className="text-neutral-900 border-neutral-300 hover:bg-neutral-50"
              >
                Phân quyền
              </Button>
            )}
            {isActive ? (
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleDeactivateConfirm(u)}
                className="text-error-600 border-error-200 hover:bg-error-50 hover:text-error-700"
              >
                Vô hiệu hóa
              </Button>
            ) : (
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleActivateConfirm(u)}
                className="text-success-600 border-success-200 hover:bg-success-50 hover:text-success-700"
              >
                Kích hoạt
              </Button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant pb-5">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">Hành chính & Nhân sự</h1>
            <p className="text-base text-on-surface-variant mt-1">Quản lý danh sách tài khoản hệ thống và cấp phát tài khoản nhân sự.</p>
          </div>
          <Button 
            onClick={handleOpenModal} 
            leftIcon={<UserPlus size={18} />}
            size="lg"
            className="shadow-md hover:shadow transition-all"
          >
            Tạo tài khoản mới
          </Button>
        </div>

        {/* Toolbar & Filters */}
        <div className="flex flex-col md:flex-row gap-3 bg-surface p-4 rounded-xl border border-outline-variant shadow-md">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm theo email, số điện thoại..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                onPageChange(0); // reset page to first
              }}
              className="w-full pl-10 pr-4 py-2 bg-surface-variant/30 hover:bg-surface-variant/50 focus:bg-surface border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          
          {/* Role Filter dropdown */}
          <div className="w-full md:w-56">
            <Select
              options={[
                { label: 'Tất cả vai trò', value: '' },
                { label: 'OWNER (Chủ sở hữu)', value: 'OWNER' },
                { label: 'MANAGER (Quản lý)', value: 'MANAGER' },
                { label: 'INSTRUCTOR (Giảng viên)', value: 'INSTRUCTOR' },
                { label: 'SALE (Tư vấn viên)', value: 'SALE' },
                { label: 'USER (Người dùng)', value: 'USER' },
                { label: 'LEARNER (Học viên)', value: 'LEARNER' }
              ]}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                onPageChange(0);
              }}
              className="w-full"
            />
          </div>
        </div>

        {/* Users Table Card */}
        <div className="bg-surface border border-outline-variant rounded-2xl shadow-md overflow-hidden flex flex-col">
          <div className="flex-1 overflow-x-auto">
            <Table
              columns={columns}
              data={users as unknown as Record<string, unknown>[]}
              loading={loading}
              emptyMessage="Không tìm thấy tài khoản nào khớp với điều kiện tìm kiếm."
              rowKey="id"
            />
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-outline-variant bg-surface-variant/10">
              <Pagination
                page={page}
                totalPages={totalPages}
                totalElements={totalElements}
                size={size}
                onPageChange={onPageChange}
                onSizeChange={onSizeChange}
              />
            </div>
          )}
        </div>
      </div>

      {/* CREATE ACCOUNT MODAL */}
      <Modal
        open={isModalOpen}
        onClose={handleCloseModal}
        title={modalStep === 1 ? "Tạo tài khoản hệ thống mới" : "Xác thực mã OTP"}
        description={modalStep === 1 ? "Nhập thông tin đăng ký và phân quyền vai trò cho thành viên mới." : "Mã xác thực đã được gửi, vui lòng nhập mã bên dưới để hoàn tất."}
        size={modalStep === 1 ? "xl" : "md"}
        closeOnOverlayClick={!isSubmitting && !isSendingOtp}
        showCloseButton={!isSubmitting && !isSendingOtp}
      >
        {modalStep === 1 ? (
          <div className="space-y-4 pt-2">
            
            {/* Input Fields Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Email đăng ký"
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formErrors.email) {
                    setFormErrors(prev => {
                      const next = { ...prev };
                      delete next.email;
                      return next;
                    });
                  }
                }}
                leftElement={<Mail size={16} />}
                error={formErrors.email}
                required
              />

              <Input
                label="Số điện thoại"
                type="tel"
                placeholder="09xxxxxxxx"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '')); // only digits
                  if (formErrors.phone) {
                    setFormErrors(prev => {
                      const next = { ...prev };
                      delete next.phone;
                      return next;
                    });
                  }
                }}
                leftElement={<Phone size={16} />}
                error={formErrors.phone}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Mật khẩu (Tối thiểu 8 ký tự)"
                type={showPass ? 'text' : 'password'}
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formErrors.password) {
                    setFormErrors(prev => {
                      const next = { ...prev };
                      delete next.password;
                      return next;
                    });
                  }
                }}
                leftElement={<Lock size={16} />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="text-on-surface-variant hover:text-on-surface outline-none"
                    tabIndex={-1}
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
                error={formErrors.password}
                required
              />

              <Input
                label="Xác nhận mật khẩu"
                type={showConfirmPass ? 'text' : 'password'}
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (formErrors.confirmPassword) {
                    setFormErrors(prev => {
                      const next = { ...prev };
                      delete next.confirmPassword;
                      return next;
                    });
                  }
                }}
                leftElement={<Lock size={16} />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="text-on-surface-variant hover:text-on-surface outline-none"
                    tabIndex={-1}
                  >
                    {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
                error={formErrors.confirmPassword}
                required
              />
            </div>

            {/* Role Selection Container */}
            <div className="space-y-2 border-t border-outline-variant pt-4">
              <div className="flex items-center gap-1.5">
                <Shield size={16} className="text-primary-600" />
                <span className="text-sm font-semibold text-on-surface">Cấp phát quyền hạn (Vai trò)</span>
                <span className="text-error-500">*</span>
              </div>
              <p className="text-xs text-on-surface-variant">
                Lưu ý: Vai trò <strong>USER</strong> không thể kết hợp với các vai trò nhân sự khác. Bạn có thể chọn đồng thời các vai trò <strong>MANAGER</strong>, <strong>SALE</strong>, và <strong>INSTRUCTOR</strong>.
              </p>

              {formErrors.roles && (
                <p className="text-xs font-semibold text-error-500">{formErrors.roles}</p>
              )}

              {/* Roles Checkbox List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                {ALLOWED_ROLES.map((role) => {
                  const isDisabled = isRoleDisabled(role.value);
                  const isChecked = selectedRoles.includes(role.value);
                  return (
                    <label
                      key={role.value}
                      className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'border-primary bg-primary-50/20 text-on-surface shadow-md'
                          : isDisabled
                          ? 'border-neutral-200 bg-neutral-50/50 text-neutral-400 cursor-not-allowed opacity-60'
                          : 'border-outline-variant hover:border-neutral-400 bg-surface text-on-surface'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={isDisabled}
                        checked={isChecked}
                        onChange={(e) => handleRoleChange(role.value, e.target.checked)}
                        className="mt-1 h-4.5 w-4.5 rounded border-neutral-300 text-primary focus:ring-primary disabled:cursor-not-allowed cursor-pointer"
                      />
                      <div>
                        <span className="text-sm font-bold block">{role.label}</span>
                        <span className="text-xs mt-0.5 text-on-surface-variant block leading-relaxed">{role.description}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 border-t border-outline-variant pt-4 mt-6">
              <Button variant="outline" onClick={handleCloseModal} disabled={isSendingOtp}>
                Hủy bỏ
              </Button>
              <Button onClick={handleNextStep} loading={isSendingOtp}>
                Gửi mã OTP & Tiếp tục
              </Button>
            </div>

          </div>
        ) : (
          <form onSubmit={handleCreateAccount} className="space-y-4 pt-2">
            
            <div className="rounded-xl bg-surface-variant/40 p-4 border border-outline-variant text-sm">
              <span className="text-on-surface-variant">Một email xác thực chứa mã OTP đã được gửi đến: </span>
              <strong className="text-on-surface block mt-1 break-all">{email}</strong>
            </div>

            <Input
              id="otp-input"
              label="Mã xác thực OTP"
              type="text"
              placeholder="Nhập mã OTP gồm 6 chữ số"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              leftElement={<ShieldCheck size={16} />}
              required
              rightElement={
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={cooldown > 0 || isSendingOtp}
                  className="text-sm font-semibold text-primary hover:text-primary-700 disabled:text-on-surface-variant disabled:cursor-not-allowed cursor-pointer focus:outline-none pr-1"
                >
                  {cooldown > 0 ? `${cooldown}s` : 'Gửi lại mã'}
                </button>
              }
            />

            <div className="flex items-center gap-2 text-xs text-on-surface-variant mt-1.5">
              <HelpCircle size={14} className="text-neutral-400" />
              <span>Chủ sở hữu hoặc quản trị viên vui lòng kiểm tra hộp thư email trên.</span>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 border-t border-outline-variant pt-4 mt-6">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setModalStep(1)} 
                disabled={isSubmitting}
                leftIcon={<ArrowLeft size={16} />}
              >
                Quay lại
              </Button>
              <Button 
                type="submit" 
                loading={isSubmitting}
                disabled={otpCode.length !== 6 || isSubmitting}
              >
                Xác nhận tạo tài khoản
              </Button>
            </div>

          </form>
        )}
      </Modal>

      {/* ASSIGN ROLES MODAL */}
      <Modal
        open={isRoleModalOpen}
        onClose={() => !isUpdatingRoles && setIsRoleModalOpen(false)}
        title="Phân quyền tài khoản"
        description={`Cập nhật vai trò (quyền hạn) hệ thống cho tài khoản: ${selectedUserForRole?.email || ''}`}
        size="xl"
        closeOnOverlayClick={!isUpdatingRoles}
        showCloseButton={!isUpdatingRoles}
      >
        <form onSubmit={handleSaveRoles} className="space-y-4 pt-2">
          {selectedUserForRole && (
            <div className="rounded-xl bg-surface-variant/40 p-4 border border-outline-variant text-sm">
              <span className="text-on-surface-variant">Họ tên: </span>
              <strong className="text-on-surface">{selectedUserForRole.fullName || selectedUserForRole.email.split('@')[0]}</strong>
              <span className="mx-2 text-neutral-300">|</span>
              <span className="text-on-surface-variant">Số điện thoại: </span>
              <strong className="text-on-surface">{selectedUserForRole.phone}</strong>
            </div>
          )}

          {/* Role Selection Container */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-1.5">
              <Shield size={16} className="text-primary-600" />
              <span className="text-sm font-semibold text-on-surface">Cấp phát quyền hạn (Vai trò)</span>
              <span className="text-error-500">*</span>
            </div>
            <p className="text-xs text-on-surface-variant">
              Lưu ý: Vai trò <strong>USER</strong> không thể kết hợp với các vai trò nhân sự khác. Bạn có thể chọn đồng thời các vai trò <strong>MANAGER</strong>, <strong>SALE</strong>, và <strong>INSTRUCTOR</strong>.
            </p>

            {roleModalError && (
              <p className="text-xs font-semibold text-error-500">{roleModalError}</p>
            )}

            {/* Roles Checkbox List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
              {ALLOWED_ROLES.map((role) => {
                const isDisabled = isRoleModalRoleDisabled(role.value);
                const isChecked = selectedRoleModalRoles.includes(role.value);
                return (
                  <label
                    key={role.value}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      isChecked
                        ? 'border-primary bg-primary-50/20 text-on-surface shadow-md'
                        : isDisabled
                        ? 'border-neutral-200 bg-neutral-50/50 text-neutral-400 cursor-not-allowed opacity-60'
                        : 'border-outline-variant hover:border-neutral-400 bg-surface text-on-surface'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={isDisabled}
                      checked={isChecked}
                      onChange={(e) => handleRoleModalRoleChange(role.value, e.target.checked)}
                      className="mt-1 h-4.5 w-4.5 rounded border-neutral-300 text-primary focus:ring-primary disabled:cursor-not-allowed cursor-pointer"
                    />
                    <div>
                      <span className="text-sm font-bold block">{role.label}</span>
                      <span className="text-xs mt-0.5 text-on-surface-variant block leading-relaxed">{role.description}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 border-t border-outline-variant pt-4 mt-6">
            <Button variant="outline" onClick={() => setIsRoleModalOpen(false)} disabled={isUpdatingRoles}>
              Hủy bỏ
            </Button>
            <Button type="submit" loading={isUpdatingRoles} disabled={isUpdatingRoles}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
