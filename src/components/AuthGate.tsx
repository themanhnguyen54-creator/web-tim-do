import React, { useState } from 'react';
import {
  checkStudentIdExists,
  loginAsGuest,
  loginStudent,
  registerStudent,
} from '../services/storageService';
import { AccountType, GUEST_RELATIONS, StudentSession } from '../types';
import { sha256Hex } from '../utils/crypto';
import { FptLogo } from './FptLogo';

interface AuthGateProps {
  onAuthenticated: (session: StudentSession) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [accountType, setAccountType] = useState<AccountType>('student');
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // Student Login states
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginShowPw, setLoginShowPw] = useState(false);

  // Student Register states
  const [fullName, setFullName] = useState('');
  const [className, setClassName] = useState('');
  const [regId, setRegId] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regShowPw, setRegShowPw] = useState(false);

  // Guest Account states
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestRelation, setGuestRelation] = useState<string>(GUEST_RELATIONS[0]);
  const [guestIdCard, setGuestIdCard] = useState('');
  const [guestNote, setGuestNote] = useState('');

  // Feedback states
  const [isCheckingId, setIsCheckingId] = useState(false);
  const [duplicateError, setDuplicateError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchAccountType = (type: AccountType) => {
    setAccountType(type);
    setErrorMessage('');
    setDuplicateError(false);
  };

  const switchTab = (tab: 'login' | 'register') => {
    setActiveTab(tab);
    setErrorMessage('');
    if (tab === 'login' && regId.trim()) {
      setLoginId(regId.trim().toUpperCase());
    }
    setDuplicateError(false);
  };

  const handleCheckStudentIdOnBlur = async () => {
    const normalized = regId.trim().toUpperCase();
    if (!normalized) {
      setDuplicateError(false);
      return;
    }
    setRegId(normalized);
    setIsCheckingId(true);
    try {
      const exists = await checkStudentIdExists(normalized);
      if (exists) {
        setDuplicateError(true);
        setErrorMessage('Mã học sinh đã tồn tại, vui lòng đăng nhập');
      } else {
        setDuplicateError(false);
        if (errorMessage === 'Mã học sinh đã tồn tại, vui lòng đăng nhập') {
          setErrorMessage('');
        }
      }
    } finally {
      setIsCheckingId(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const studentId = loginId.trim().toUpperCase();
    if (!studentId || !loginPassword) {
      setErrorMessage('Vui lòng nhập đầy đủ Mã học sinh và Mật khẩu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const passwordHash = await sha256Hex(loginPassword);
      const res = await loginStudent({ studentId, passwordHash });
      if (!res.ok) {
        setErrorMessage(res.error);
        return;
      }
      onAuthenticated(res.session);
    } catch {
      setErrorMessage('Có lỗi xảy ra khi xác thực. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setDuplicateError(false);

    const normalizedId = regId.trim().toUpperCase();
    if (!fullName.trim() || !className.trim() || !normalizedId || !phone.trim() || !regPassword) {
      setErrorMessage('Vui lòng điền đầy đủ tất cả thông tin bắt buộc.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage('Mật khẩu cần tối thiểu 6 ký tự để bảo vệ tài khoản.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp. Vui lòng kiểm tra lại.');
      return;
    }

    setIsSubmitting(true);
    try {
      const exists = await checkStudentIdExists(normalizedId);
      if (exists) {
        setDuplicateError(true);
        setErrorMessage('Mã học sinh đã tồn tại, vui lòng đăng nhập');
        return;
      }

      const passwordHash = await sha256Hex(regPassword);
      const res = await registerStudent({
        fullName,
        className,
        studentId: normalizedId,
        phone,
        passwordHash,
      });

      if (!res.ok) {
        if (res.duplicate) {
          setDuplicateError(true);
        }
        setErrorMessage(res.error);
        return;
      }
      onAuthenticated(res.session);
    } catch {
      setErrorMessage('Không thể hoàn tất đăng ký lúc này. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanName = guestName.trim();
    const cleanPhone = guestPhone.replace(/\s+/g, '').trim();

    if (!cleanName || !cleanPhone) {
      setErrorMessage('Vui lòng nhập đầy đủ Họ và tên và Số điện thoại liên hệ.');
      return;
    }
    if (!/^0\d{8,10}$/.test(cleanPhone)) {
      setErrorMessage('Số điện thoại chưa hợp lệ (cần bắt đầu bằng số 0 và dài 9–11 chữ số).');
      return;
    }
    if (guestIdCard.trim() && !/^\d{4}$/.test(guestIdCard.trim())) {
      setErrorMessage('4 số cuối CCCD cần gồm đúng 4 chữ số (hoặc có thể để trống).');
      return;
    }

    const session = loginAsGuest({
      fullName: cleanName,
      phone: cleanPhone,
      guestRelation,
      guestIdCard: guestIdCard.trim(),
      guestNote: guestNote.trim(),
    });
    onAuthenticated(session);
  };

  const fillDemoAccount = () => {
    setAccountType('student');
    setActiveTab('login');
    setLoginId('FSBG2026');
    setLoginPassword('123456');
    setErrorMessage('');
    setDuplicateError(false);
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FA] flex flex-col justify-center items-center px-3 py-6 sm:px-4 sm:py-10 relative overflow-x-clip">
      {/* Subtle architectural background accents */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-72 fpt-hero-gradient opacity-95"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-xl shadow-[#0B132B]/10 border border-slate-200/80 overflow-hidden">
        {/* Card Header */}
        <div className="px-4 sm:px-6 pt-6 sm:pt-7 pb-4 sm:pb-5 border-b border-slate-100 text-center">
          <div className="inline-flex items-center justify-center mb-3">
            <FptLogo size={48} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B132B] tracking-tight text-balance">
            Cổng Tìm Đồ Thất Lạc
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 font-medium">
            FPT Schools Bắc Giang · Lost &amp; Found AI 2026
          </p>
        </div>

        {/* Account Type Selector: Học sinh trong trường | Khách ngoài trường */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Chọn đối tượng sử dụng
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => switchAccountType('student')}
              className={`p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                accountType === 'student'
                  ? 'border-[#0B4182] bg-[#0B4182]/5 shadow-xs'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 mb-1">
                <i
                  className={`fa-solid fa-user-graduate text-sm ${
                    accountType === 'student' ? 'text-[#0B4182]' : 'text-slate-400'
                  }`}
                />
                <span className="text-xs font-bold text-[#0B132B]">Trong trường</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Học sinh &amp; CBGV (Mã HS)
              </p>
            </button>

            <button
              type="button"
              onClick={() => switchAccountType('guest')}
              className={`p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                accountType === 'guest'
                  ? 'border-[#00A651] bg-[#E8F8EF]/70 shadow-xs'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 mb-1">
                <i
                  className={`fa-solid fa-id-badge text-sm ${
                    accountType === 'guest' ? 'text-[#008541]' : 'text-slate-400'
                  }`}
                />
                <span className="text-xs font-bold text-[#0B132B]">Tài khoản Khách</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Phụ huynh &amp; người ngoài trường
              </p>
            </button>
          </div>
        </div>

        {/* Sub-tabs for Student mode */}
        {accountType === 'student' && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl"
              role="tablist"
              aria-label="Chọn hình thức xác thực học sinh"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => switchTab('login')}
                className={`py-2 px-3 sm:px-4 text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-white text-[#0B4182] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B132B]'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => switchTab('register')}
                className={`py-2 px-3 sm:px-4 text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-white text-[#F37021] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B132B]'
                }`}
              >
                Đăng ký
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm"
          >
            <div className="flex items-start gap-2.5">
              <i className="fa-solid fa-circle-exclamation mt-0.5 text-red-600 shrink-0" />
              <div className="flex-1">
                <p className="font-medium leading-snug">{errorMessage}</p>
                {duplicateError && accountType === 'student' && activeTab === 'register' && (
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <i className="fa-solid fa-arrow-right-to-bracket" />
                    Chuyển sang tab Đăng nhập
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Form Body */}
        <div className="p-4 sm:p-6">
          {accountType === 'guest' ? (
            <form onSubmit={handleGuestSubmit} className="space-y-3.5">
              <div className="rounded-2xl bg-[#E8F8EF]/70 border border-[#00A651]/25 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
                Dành cho phụ huynh, khách tham quan, đối tác giao nhận hoặc người dân nhặt/rơi đồ
                quanh cổng trường. Chỉ cần nhập <strong>Họ tên &amp; SĐT</strong> để vào cổng ngay.
              </div>

              <div>
                <label
                  htmlFor="guest-fullname"
                  className="block text-xs font-semibold text-[#0B132B] mb-1"
                >
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <input
                  id="guest-fullname"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="VD: Nguyễn Văn Bình"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/15 outline-none text-sm transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="guest-phone"
                    className="block text-xs font-semibold text-[#0B132B] mb-1"
                  >
                    Số điện thoại / Zalo <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/15 outline-none text-sm tabular-nums transition-all"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-id-last4"
                    className="block text-xs font-semibold text-[#0B132B] mb-1"
                  >
                    4 số cuối CCCD (tùy chọn)
                  </label>
                  <input
                    id="guest-id-last4"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={guestIdCard}
                    onChange={(e) => setGuestIdCard(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="VD: 8492"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/15 outline-none text-sm font-mono tabular-nums transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="guest-relation"
                  className="block text-xs font-semibold text-[#0B132B] mb-1"
                >
                  Vai trò / Mối liên hệ với trường
                </label>
                <select
                  id="guest-relation"
                  value={guestRelation}
                  onChange={(e) => setGuestRelation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#00A651] outline-none text-sm cursor-pointer"
                >
                  {GUEST_RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="guest-note"
                  className="block text-xs font-semibold text-[#0B132B] mb-1"
                >
                  Ghi chú thêm (tùy chọn)
                </label>
                <input
                  id="guest-note"
                  type="text"
                  value={guestNote}
                  onChange={(e) => setGuestNote(e.target.value)}
                  placeholder="VD: Phụ huynh em Minh Anh 11A2 / Dự hội thảo STEM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#00A651] outline-none text-sm transition-all"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-xl bg-[#00A651] hover:bg-[#008541] text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <i className="fa-solid fa-door-open" />
                Vào cổng với Tài khoản Khách
              </button>

              <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed pt-1">
                <i className="fa-solid fa-shield-halved text-[#00A651] mt-0.5 shrink-0" />
                <span>
                  Hệ thống cấp mã định danh tạm <strong>KH-XXXX</strong>. Khi nhận lại đồ tại
                  trường, khách vui lòng mang CCCD khớp SĐT tới Phòng Bảo vệ cổng chính.
                </span>
              </p>
            </form>
          ) : activeTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-student-id"
                  className="block text-sm font-semibold text-[#0B132B] mb-1.5"
                >
                  Mã học sinh <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <i className="fa-solid fa-id-card absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                  <input
                    id="login-student-id"
                    type="text"
                    required
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value.toUpperCase())}
                    placeholder="VD: FSBG2026"
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0B4182] focus:ring-2 focus:ring-[#0B4182]/15 outline-none text-sm font-medium uppercase tracking-wide transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#0B132B] mb-1.5"
                >
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <i className="fa-solid fa-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                  <input
                    id="login-password"
                    type={loginShowPw ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Nhập mật khẩu của bạn"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0B4182] focus:ring-2 focus:ring-[#0B4182]/15 outline-none text-sm transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setLoginShowPw((v) => !v)}
                    aria-label={loginShowPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <i className={`fa-regular ${loginShowPw ? 'fa-eye-slash' : 'fa-eye'}`} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-5 rounded-xl bg-[#0B4182] hover:bg-[#072C59] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" />
                    Đang xác thực...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-right-to-bracket" />
                    Đăng nhập vào Cổng
                  </>
                )}
              </button>

              <div className="pt-3 border-t border-slate-100 flex flex-col items-center gap-2 text-center">
                <button
                  type="button"
                  onClick={fillDemoAccount}
                  className="text-xs font-semibold text-[#0B4182] hover:text-[#F37021] transition-colors cursor-pointer"
                >
                  Dùng nhanh tài khoản trải nghiệm (FSBG2026)
                </button>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <i className="fa-solid fa-shield-halved text-[#00A651]" />
                  Mật khẩu được băm SHA-256 trực tiếp trên trình duyệt trước khi gửi.
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-xs font-semibold text-[#0B132B] mb-1"
                  >
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#F37021] focus:ring-2 focus:ring-[#F37021]/15 outline-none text-sm transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-class"
                    className="block text-xs font-semibold text-[#0B132B] mb-1"
                  >
                    Lớp <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="reg-class"
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value.toUpperCase())}
                    placeholder="VD: 11A1"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#F37021] focus:ring-2 focus:ring-[#F37021]/15 outline-none text-sm uppercase transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reg-student-id"
                    className="block text-xs font-semibold text-[#0B132B] mb-1"
                  >
                    Mã học sinh <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="reg-student-id"
                      type="text"
                      required
                      value={regId}
                      onChange={(e) => {
                        setRegId(e.target.value.toUpperCase());
                        if (duplicateError) setDuplicateError(false);
                      }}
                      onBlur={handleCheckStudentIdOnBlur}
                      placeholder="FSBG..."
                      className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/70 focus:bg-white outline-none text-sm font-medium uppercase tracking-wide transition-all ${
                        duplicateError
                          ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                          : 'border-slate-200 focus:border-[#F37021] focus:ring-2 focus:ring-[#F37021]/15'
                      }`}
                    />
                    {isCheckingId && (
                      <i className="fa-solid fa-spinner fa-spin absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-semibold text-[#0B132B] mb-1"
                  >
                    SĐT / Zalo <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#F37021] focus:ring-2 focus:ring-[#F37021]/15 outline-none text-sm tabular-nums transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-[#0B132B] mb-1"
                >
                  Mật khẩu (tối thiểu 6 ký tự) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={regShowPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tạo mật khẩu"
                    autoComplete="new-password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#F37021] focus:ring-2 focus:ring-[#F37021]/15 outline-none text-sm transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setRegShowPw((v) => !v)}
                    aria-label={regShowPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <i className={`fa-regular ${regShowPw ? 'fa-eye-slash' : 'fa-eye'}`} />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-xs font-semibold text-[#0B132B] mb-1"
                >
                  Nhập lại mật khẩu <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  type={regShowPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#F37021] focus:ring-2 focus:ring-[#F37021]/15 outline-none text-sm transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isCheckingId}
                className="w-full py-3 px-5 rounded-xl bg-[#F37021] hover:bg-[#D95D14] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" />
                    Đang tạo tài khoản...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-user-plus" />
                    Đăng ký &amp; Vào cổng
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5 pt-1">
                <i className="fa-solid fa-shield-halved text-[#00A651]" />
                Mã học sinh tự động viết HOA và là khóa duy nhất.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
