//
// Container điều phối chính của màn hình Quản lý Tài khoản người dùng
// Gọi AccountService tải dữ liệu, quản lý bộ lọc/phân trang và kết nối AccountFilter, AccountTable, AccountDetail
//

import { useEffect, useState } from 'react';
import { AccountService } from '../../../services/admin/AccountService.js';
import { IconPlus, IconCheck, IconClose } from '../../SupportAgent/Icons.jsx';
import AccountFilter from './AccountFilter.jsx';
import AccountTable from './AccountTable.jsx';
import AccountDetail from './AccountDetail.jsx';
import { ROLES, ModelMode } from '../../../utils/index.js';

const INITIAL_FORM = {
        userId: null,
        username: '',
        password: '',
        email: '',
        fullName:'',
        role: ROLES.STAFF,
        isActive: true,
    }
// Component điều phối màn hình Quản lý Tài khoản người dùng (lọc, phân trang, thêm/sửa/xóa/đặt lại mật khẩu)
export default function SearchAccountList() {
    // Dữ liệu danh sách người dùng
    const [users, setUsers] = useState([]); // Mảng danh sách tài khoản người dùng hiển thị trên bảng
    const [loading, setLoading] = useState(false); // Trạng thái đang tải bảng tài khoản (true = đang tải)
    const [error, setError] = useState(null); // Chuỗi thông báo lỗi khi gọi API thất bại (null = không lỗi)

    // Bộ lọc tìm kiếm & Phân trang
    const [search, setSearch] = useState(''); // Chuỗi từ khóa tìm kiếm (username, email)
    const [debouncedSearch, setDebouncedSearch] = useState(''); // Từ khóa đã trễ 300ms để tránh gọi API liên tục khi gõ
    const [role, setRole] = useState('ALL'); // Mã vai trò đang chọn lọc ('ALL' = tất cả, SUPER_ADMIN, HEALTH_ADMIN, DOCTOR, STAFF)
    const [pageNumber, setPageNumber] = useState(1); // Số trang hiện tại (bắt đầu từ 1)
    const [pageSize, setPageSize] = useState(10); // Số dòng tài khoản hiển thị trên mỗi trang
    const [totalCount, setTotalCount] = useState(0); // Tổng số tài khoản khớp bộ lọc (dùng tính tổng số trang)
    const [refreshKey, setRefreshKey] = useState(0); // Biến đếm tăng thêm 1 mỗi khi cần tải lại bảng (sau khi thêm/sửa/xóa)

    // Thông báo toast
    const [toast, setToast] = useState(''); // Chuỗi thông báo nổi góc màn hình (tự ẩn sau 3 giây)
    // Hiển thị thông báo nhanh góc màn hình và tự ẩn sau 3 giây
    const showToast = (message) => {
        setToast(message);
        setTimeout(() => setToast(''), 3000);
    };

    // Quản lý Modal (Thêm / Sửa)
    const [modalMode, setModalMode] = useState(null); // Chế độ modal: null (đóng) | ModelMode.CREATE (tạo mới) | ModelMode.EDIT (sửa)
    const [submitting, setSubmitting] = useState(false); // Trạng thái đang gửi form Thêm/Sửa tài khoản lên API
    const [modalError, setModalError] = useState(''); // Chuỗi thông báo lỗi hiển thị bên trong modal Thêm/Sửa
    const [formData, setFormData] = useState(INITIAL_FORM);// Đối tượng lưu dữ liệu các ô nhập trong modal Thêm/Sửa tài khoản
        

    // Quản lý Modal xác nhận khóa / mở khóa tài khoản
    const [lockingUser, setLockingUser] = useState(null); // Đối tượng tài khoản đang chờ xác nhận khóa/mở khóa
    const [lockLoading, setLockLoading] = useState(false); // Trạng thái đang gọi API khóa/mở khóa
    const [lockError, setLockError] = useState(''); // Thông báo lỗi hiển thị trong modal khóa/mở khóa

    // Quản lý Modal xác nhận xóa vĩnh viễn
    const [deletingUser, setDeletingUser] = useState(null); // Đối tượng tài khoản đang chờ xác nhận xóa vĩnh viễn (null = đóng hộp thoại)
    const [deleteLoading, setDeleteLoading] = useState(false); // Trạng thái đang gọi API xóa vĩnh viễn tài khoản
    const [deleteError, setDeleteError] = useState(''); // Thông báo lỗi hiển thị trong modal xóa (VD: bị chặn vì có hồ sơ y tế)

    // Trễ 300ms khi gõ từ khóa tìm kiếm để giảm số request gửi lên Backend
    useEffect(() => {
        const trimmed = search.trim();
        const timer = setTimeout(() => setDebouncedSearch(trimmed), trimmed ? 300 : 0);
        return () => clearTimeout(timer);
    }, [search]);

    // Tải danh sách người dùng mỗi khi bộ lọc thay đổi hoặc sau khi thêm/sửa/xóa
    useEffect(() => {
        let isCancelled = false;

        // Gọi AccountService lấy danh sách tài khoản theo bộ lọc và phân trang
        const loadUsers = async () => {
            setLoading(true);
            setError(null);

            try {
                const data = await AccountService.getAccounts({
                    textSearch: debouncedSearch,
                    role: role,
                    pageNumber: pageNumber,
                    pageSize: pageSize,
                });
                if (!isCancelled) {
                    setUsers(data.items || []);
                    setTotalCount(data.totalCount || 0);
                }
            } catch (err) {
                if (!isCancelled) {
                    setError(err.message || 'Không thể kết nối đến máy chủ');
                }
            } finally {
                if (!isCancelled) {
                    setLoading(false);
                }
            }
        };

        loadUsers();

        return () => {
            isCancelled = true;
        };
    }, [debouncedSearch, role, pageNumber, pageSize, refreshKey]);

    // Mở modal tạo mới tài khoản
    const handleOpenCreate = () => {
        setFormData(INITIAL_FORM);
        setModalError('');
        setModalMode(ModelMode.CREATE);
    };

    // Mở modal sửa tài khoản
    const handleOpenEdit = (user) => {
        setFormData({
            userId: user.userId,
            username: user.username,
            password: '',
            email: user.email || '',
            fullName: user.fullName || '',
            role: user.role || ROLES.STAFF,
            isActive: Boolean(user.isActive),
        });
        setModalError('');
        setModalMode(ModelMode.EDIT);
    };

    // Đóng modal
    const handleCloseModal = () => {
        setModalMode(null);
        setModalError('');
    };

    // Thay đổi trường form
    const handleFormChange = (field, value) => {
        setFormData((currentForm) => ({
            ...currentForm,
            [field]: value,
        }));
    };

    // Gửi form Thêm / Sửa
    const handleSubmitForm = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setModalError('');

        try {
            if (modalMode === ModelMode.CREATE) {
                await AccountService.createAccount({
                    username: formData.username.trim(),
                    password: formData.password,
                    email: formData.email.trim(),
                    fullName : formData.fullName.trim(),
                    role: formData.role,
                });
                showToast('Thêm tài khoản người dùng thành công!');
            } else if (modalMode === ModelMode.EDIT) {
                await AccountService.updateAccount({
                    userId: formData.userId,
                    email: formData.email.trim(),
                    fullName : formData.fullName.trim(),
                    role: formData.role,
                    isActive: formData.isActive,
                });
                showToast('Cập nhật tài khoản người dùng thành công!');
            }

            handleCloseModal();
            setRefreshKey((currentKey) => currentKey + 1);
        } catch (err) {
            setModalError(err.message || 'Có lỗi xảy ra, vui lòng thử lại!');
        } finally {
            setSubmitting(false);
        }
    };

    // Mở hộp thoại xác nhận khóa hoặc mở khóa tài khoản
    const handleOpenLock = (user) => {
        setLockError('');
        setLockingUser({
            userId: user.userId,
            username: user.username,
            nextIsActive: !user.isActive,
        });
    };

    // Thực hiện khóa / mở khóa sau khi xác nhận
    const handleConfirmLock = async () => {
        if (!lockingUser) return;
        setLockLoading(true);
        setLockError('');

        try {
            await AccountService.lockAccount(lockingUser.userId, lockingUser.nextIsActive);
            showToast(
                lockingUser.nextIsActive
                    ? `Đã mở khóa tài khoản "${lockingUser.username}" thành công!`
                    : `Đã khóa tài khoản "${lockingUser.username}" thành công!`
            );
            setLockingUser(null);
            setRefreshKey((currentKey) => currentKey + 1);
        } catch (err) {
            setLockError(err.message || 'Không thể cập nhật trạng thái khóa tài khoản này');
        } finally {
            setLockLoading(false);
        }
    };

    // Mở hộp thoại xác nhận xóa vĩnh viễn trên màn hình
    const handleOpenDelete = (user) => {
        setDeleteError('');
        setDeletingUser({
            userId: user.userId,
            username: user.username,
            isActive: Boolean(user.isActive),
        });
    };

    // Thực hiện xóa vĩnh viễn sau khi xác nhận
    const handleConfirmDelete = async () => {
        if (!deletingUser) return;
        setDeleteLoading(true);
        setDeleteError('');

        try {
            await AccountService.deleteAccount(deletingUser.userId);
            showToast(`Đã xóa vĩnh viễn tài khoản "${deletingUser.username}" thành công!`);
            setDeletingUser(null);
            setRefreshKey((currentKey) => currentKey + 1);
        } catch (err) {
            setDeleteError(err.message || 'Không thể xóa vĩnh viễn tài khoản này');
        } finally {
            setDeleteLoading(false);
        }
    };

    // Chuyển nhanh từ modal Xóa bị chặn sang Khóa tài khoản
    const handleSwitchDeleteToLock = () => {
        if (!deletingUser) return;
        const target = deletingUser;
        setDeletingUser(null);
        setDeleteError('');
        setLockError('');
        setLockingUser({
            userId: target.userId,
            username: target.username,
            nextIsActive: false,
        });
    };

    // Đặt lại bộ lọc
    const handleResetFilter = () => {
        setSearch('');
        setRole('ALL');
        setPageNumber(1);
    };

    // Tính toán phân trang
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const fromRecord = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
    const toRecord = Math.min(totalCount, pageNumber * pageSize);

    return (
        <div className="admin-page-container">
            {/* Thông báo Toast góc phải */}
            {toast && (
                <div className="admin-toast">
                    <IconCheck size={16} />
                    <span>{toast}</span>
                </div>
            )}

            {/* Tiêu đề trang & Nút thêm tài khoản */}
            <div className="page-header-row">
                <div>
                    <h2 className="main-title">Quản lý người dùng</h2>
                    <span className="main-desc">
                        Danh sách tài khoản và phân quyền hệ thống ({totalCount} tài khoản)
                    </span>
                </div>
                <div className="header-btn-group">
                    <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
                        <IconPlus size={16} />
                        <span>Thêm tài khoản</span>
                    </button>
                </div>
            </div>

            {/* Khung nội dung chính */}
            <div className="panel-card">
                <AccountFilter
                    search={search}
                    onSearchChange={(e) => {
                        setSearch(e.target.value);
                        setPageNumber(1);
                    }}
                    role={role}
                    onRoleChange={(e) => {
                        setRole(e.target.value);
                        setPageNumber(1);
                    }}
                    onResetFilter={handleResetFilter}
                />

                <AccountTable
                    users={users}
                    loading={loading}
                    error={error}
                    onOpenEdit={handleOpenEdit}
                    onOpenLock={handleOpenLock}
                    onOpenDelete={handleOpenDelete}
                    pageNumber={pageNumber}
                    pageSize={pageSize}
                    totalCount={totalCount}
                    totalPages={totalPages}
                    fromRecord={fromRecord}
                    toRecord={toRecord}
                    onPageChange={setPageNumber}
                    onPageSizeChange={(newSize) => {
                        setPageSize(newSize);
                        setPageNumber(1);
                    }}
                />
            </div>

            {/* Modal Thêm / Sửa người dùng */}
            <AccountDetail
                modalMode={modalMode}
                formData={formData}
                onFormChange={handleFormChange}
                onSubmit={handleSubmitForm}
                onClose={handleCloseModal}
                submitting={submitting}
                modalError={modalError}
            />

            {/* Modal Xác nhận Khóa / Mở khóa tài khoản */}
            {lockingUser && (
                <div className="modal-backdrop">
                    <div className="modal-card user-delete-modal-card">
                        <div className="modal-head">
                            <span
                                className={`modal-title-text ${
                                    lockingUser.nextIsActive ? 'user-unlock-modal-title' : 'user-lock-modal-title'
                                }`}
                            >
                                {lockingUser.nextIsActive ? 'Xác nhận mở khóa tài khoản' : 'Xác nhận khóa tài khoản'}
                            </span>
                            <button
                                type="button"
                                className="modal-x"
                                onClick={() => setLockingUser(null)}
                            >
                                <IconClose size={16} />
                            </button>
                        </div>

                        <div className="modal-content">
                            {lockError && (
                                <div className="alert-tag danger user-modal-alert">
                                    {lockError}
                                </div>
                            )}
                            <p className="user-delete-modal-text">
                                Bạn có chắc chắn muốn{' '}
                                <strong>{lockingUser.nextIsActive ? 'mở khóa' : 'khóa'}</strong> tài khoản{' '}
                                <strong>&quot;{lockingUser.username}&quot;</strong> không?
                            </p>
                            <p className={lockingUser.nextIsActive ? 'user-unlock-modal-note' : 'user-lock-modal-note'}>
                                {lockingUser.nextIsActive
                                    ? 'Tài khoản sẽ được kích hoạt lại và có thể đăng nhập vào hệ thống.'
                                    : 'Tài khoản sẽ bị thu hồi phiên đăng nhập hiện tại và không thể truy cập hệ thống, nhưng toàn bộ dữ liệu liên quan vẫn được giữ nguyên.'}
                            </p>
                        </div>

                        <div className="modal-foot">
                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() => setLockingUser(null)}
                                disabled={lockLoading}
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                className={`btn ${
                                    lockingUser.nextIsActive ? 'user-unlock-confirm-btn' : 'user-lock-confirm-btn'
                                }`}
                                onClick={handleConfirmLock}
                                disabled={lockLoading}
                            >
                                {lockLoading
                                    ? 'Đang xử lý...'
                                    : lockingUser.nextIsActive
                                      ? 'Xác nhận mở khóa'
                                      : 'Xác nhận khóa'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Xác nhận Xóa vĩnh viễn tài khoản */}
            {deletingUser && (
                <div className="modal-backdrop">
                    <div className="modal-card user-delete-modal-card">
                        <div className="modal-head">
                            <span className="modal-title-text user-delete-modal-title">
                                Xác nhận xóa vĩnh viễn tài khoản
                            </span>
                            <button
                                type="button"
                                className="modal-x"
                                onClick={() => setDeletingUser(null)}
                            >
                                <IconClose size={16} />
                            </button>
                        </div>

                        <div className="modal-content">
                            {deleteError && (
                                <div className="alert-tag danger user-modal-alert">
                                    {deleteError}
                                </div>
                            )}
                            <p className="user-delete-modal-text">
                                Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản <strong>&quot;{deletingUser.username}&quot;</strong> không?
                            </p>
                            <p className="user-delete-modal-warn">
                                Lưu ý: Hành động này sẽ xóa hoàn toàn tài khoản khỏi cơ sở dữ liệu và không thể khôi phục. Nếu tài khoản đang gắn hồ sơ khám y tế, hãy dùng chức năng Khóa tài khoản thay thế.
                            </p>
                        </div>

                        <div className="modal-foot">
                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() => setDeletingUser(null)}
                                disabled={deleteLoading}
                            >
                                Hủy
                            </button>
                            {deleteError && deletingUser.isActive && (
                                <button
                                    type="button"
                                    className="btn user-lock-confirm-btn"
                                    onClick={handleSwitchDeleteToLock}
                                    disabled={deleteLoading}
                                >
                                    Khóa tài khoản thay thế
                                </button>
                            )}
                            <button
                                type="button"
                                className="btn user-delete-confirm-btn"
                                onClick={handleConfirmDelete}
                                disabled={deleteLoading}
                            >
                                {deleteLoading ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
