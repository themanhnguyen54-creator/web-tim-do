import { useCallback, useEffect, useMemo, useState } from 'react';
import { AiAssistantModal } from './components/AiAssistantModal';
import { AuthGate } from './components/AuthGate';
import { ContactModal } from './components/ContactModal';
import { CreatePostModal } from './components/CreatePostModal';
import { FilterBar, FilterState } from './components/FilterBar';
import { FptLogo } from './components/FptLogo';
import { GasSyncModal } from './components/GasSyncModal';
import { PostCard } from './components/PostCard';
import { QrLabelModal } from './components/QrLabelModal';
import { ReturnedItemsView } from './components/ReturnedItemsView';
import { SafetyAuditView } from './components/SafetyAuditView';
import { SmartCrossMatchModal } from './components/SmartCrossMatchModal';
import { VerificationHandoverModal } from './components/VerificationHandoverModal';
import {
  clearSession,
  createLostFoundItem,
  fetchHandoverRecords,
  fetchLostFoundItems,
  getSavedSession,
  isGasConfigured,
  saveHandoverRecord,
  updateLostFoundStatus,
} from './services/storageService';
import {
  CreateItemPayload,
  HandoverRecord,
  ItemType,
  LostFoundItem,
  StudentSession,
} from './types';

type ActiveSection = 'board' | 'returned' | 'verify';

const DEFAULT_FILTERS: FilterState = {
  keyword: '',
  type: 'all',
  category: 'all',
  location: 'all',
  status: 'searching',
  highValueOnly: false,
};

export default function App() {
  const [session, setSession] = useState<StudentSession | null>(() => getSavedSession());
  const [activeSection, setActiveSection] = useState<ActiveSection>('board');
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [handovers, setHandovers] = useState<HandoverRecord[]>(() => fetchHandoverRecords());
  const [loadingItems, setLoadingItems] = useState(true);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [gasActive, setGasActive] = useState<boolean>(() => isGasConfigured());
  const [handoverBanner, setHandoverBanner] = useState<HandoverRecord | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createInitialType, setCreateInitialType] = useState<ItemType>('lost');
  const [contactItem, setContactItem] = useState<LostFoundItem | null>(null);
  const [verifyItem, setVerifyItem] = useState<LostFoundItem | null>(null);
  const [qrItem, setQrItem] = useState<LostFoundItem | null>(null);
  const [crossMatchItem, setCrossMatchItem] = useState<LostFoundItem | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [gasModalOpen, setGasModalOpen] = useState(false);

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    try {
      const data = await fetchLostFoundItems();
      setItems(data);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadItems();
    }
  }, [session, loadItems]);

  const activeCount = useMemo(
    () => items.filter((item) => item.status === 'searching').length,
    [items]
  );

  const returnedCount = useMemo(
    () => items.filter((item) => item.status === 'returned').length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (filters.type !== 'all' && item.type !== filters.type) return false;
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      if (filters.location !== 'all' && item.location !== filters.location) return false;
      if (filters.status !== 'all' && item.status !== filters.status) return false;
      if (filters.highValueOnly && !item.isHighValue) return false;

      // Khi món đồ đã trao trả, ẩn chi tiết nhạy cảm khỏi tìm kiếm từ khóa
      if (kw) {
        const haystack =
          item.status === 'returned'
            ? [item.id, item.title, item.category, item.location].join(' ').toLowerCase()
            : [
                item.id,
                item.title,
                item.category,
                item.location,
                item.traits,
                item.cabinetCode || '',
                item.authorName,
                item.authorClass,
              ]
                .join(' ')
                .toLowerCase();
        if (!haystack.includes(kw)) return false;
      }

      return true;
    });

    // Luôn đẩy các món đồ chưa trao trả / chưa tìm được (searching) lên trên cùng
    return matched.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'searching' ? -1 : 1;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, filters]);

  const handleLogout = () => {
    clearSession();
    setSession(null);
  };

  const openCreateModal = (type: ItemType) => {
    setCreateInitialType(type);
    setCreateModalOpen(true);
  };

  const handleCreatePost = async (payload: CreateItemPayload) => {
    if (!session) return;
    const created = await createLostFoundItem(payload, session);
    setActiveSection('board');
    setFilters(DEFAULT_FILTERS);
    setItems((prev) => {
      const next = [created, ...prev];
      const hasOppositeActive = next.some(
        (i) => i.id !== created.id && i.status === 'searching' && i.type !== created.type
      );
      if (hasOppositeActive) {
        setCrossMatchItem(created);
      }
      return next;
    });
  };

  const handleToggleStatus = async (item: LostFoundItem) => {
    const nextStatus = item.status === 'returned' ? 'searching' : 'returned';
    const updated = await updateLostFoundStatus(item.id, nextStatus);
    setItems(updated);
    if (contactItem && contactItem.id === item.id) {
      setContactItem({ ...item, status: nextStatus });
    }
  };

  const handleHandoverCompleted = async (record: HandoverRecord) => {
    const updatedRecords = saveHandoverRecord(record);
    setHandovers(updatedRecords);
    const updatedItems = await updateLostFoundStatus(record.itemId, 'returned');
    setItems(updatedItems);
    setVerifyItem(null);
    setHandoverBanner(record);
  };

  if (!session) {
    return <AuthGate onAuthenticated={(user) => setSession(user)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0B132B] overflow-x-clip">
      {/* 1. Header sticky */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <FptLogo size={32} className="shrink-0 sm:w-9 sm:h-9" />
            <span className="font-display font-bold text-xs sm:text-sm md:text-base text-[#0B132B] truncate">
              <span className="sm:hidden">Tìm Đồ FPT BG</span>
              <span className="hidden sm:inline">
                Cổng Tìm Đồ Thất Lạc – FPT Schools Bắc Giang
              </span>
            </span>
          </div>

          {/* Desktop Section Links */}
          <nav
            aria-label="Điều hướng chức năng"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 shrink-0"
          >
            <button
              type="button"
              onClick={() => setActiveSection('board')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeSection === 'board'
                  ? 'border-[#F37021] text-[#0B132B] font-semibold'
                  : 'border-transparent hover:text-[#0B132B]'
              }`}
            >
              Bảng tin
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('returned')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeSection === 'returned'
                  ? 'border-[#00A651] text-[#0B132B] font-semibold'
                  : 'border-transparent hover:text-[#0B132B]'
              }`}
            >
              Món đồ đã được trao trả
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('verify')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeSection === 'verify'
                  ? 'border-[#0B4182] text-[#0B132B] font-semibold'
                  : 'border-transparent hover:text-[#0B132B]'
              }`}
            >
              Xác minh và Trao trả
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div
              title={
                session.accountType === 'guest'
                  ? `Tài khoản Khách · ${session.guestRelation || 'Ngoài trường'}`
                  : `${session.fullName} · ${session.className}`
              }
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#F5F7FA] border border-slate-200/90 text-[11px] sm:text-xs font-semibold text-[#0B132B] max-w-[130px] sm:max-w-[210px] md:max-w-xs"
            >
              <i
                className={`fa-solid shrink-0 ${
                  session.accountType === 'guest'
                    ? 'fa-id-badge text-[#00A651]'
                    : 'fa-user-graduate text-[#0B4182]'
                }`}
              />
              <span className="truncate">{session.fullName}</span>
              {session.accountType === 'guest' ? (
                <span className="text-[#008541] font-bold shrink-0">· Khách</span>
              ) : (
                session.className && (
                  <span className="text-[#F37021] font-bold shrink-0">· {session.className}</span>
                )
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Đăng xuất"
              className="px-2.5 sm:px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <i className="fa-solid fa-right-from-bracket" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero gradient */}
        <section className="fpt-hero-gradient text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="max-w-3xl space-y-3.5 sm:space-y-4">
              <button
                type="button"
                onClick={() => setGasModalOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/20 border border-white/25 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="text-[#00E676]">●</span>
                <span>
                  {gasActive ? 'Đồng bộ trực tiếp · Google Sheets' : 'Đồng bộ trực tiếp'}
                </span>
              </button>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-extrabold leading-tight tracking-tight text-balance">
                Tìm lại đồ thất lạc nhanh chóng tại FPT Schools Bắc Giang
              </h1>

              <p className="text-xs sm:text-base text-white/85 leading-relaxed max-w-2xl">
                Kết nối học sinh và thầy cô trong toàn trường để báo mất, đối chiếu đặc điểm nhận
                dạng riêng bằng AI và thực hiện Xác minh và Trao trả kèm biên nhận điện tử.
              </p>

              {/* 3 CTA buttons */}
              <div className="pt-2 grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => openCreateModal('lost')}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#F37021] hover:bg-[#D95D14] text-white font-semibold text-sm shadow-md shadow-black/15 transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-magnifying-glass" />
                  Tôi mất đồ
                </button>

                <button
                  type="button"
                  onClick={() => openCreateModal('found')}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#00A651] hover:bg-[#008541] text-white font-semibold text-sm shadow-md shadow-black/15 transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-hand-holding-heart" />
                  Tôi nhặt được đồ
                </button>

                <button
                  type="button"
                  onClick={() => setAiModalOpen(true)}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm backdrop-blur-xs transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-wand-magic-sparkles" />
                  Hỏi trợ lý AI
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Container */}
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 space-y-5 sm:space-y-6">
          {/* Workspace Section Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Chọn khu vực làm việc"
              className="grid grid-cols-3 sm:inline-flex sm:flex-wrap w-full sm:w-auto items-center gap-1 p-1 bg-white rounded-2xl border border-slate-200/90 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'board'}
                onClick={() => setActiveSection('board')}
                className={`px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 sm:gap-2 ${
                  activeSection === 'board'
                    ? 'bg-[#F37021] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B132B]'
                }`}
              >
                <i className="fa-solid fa-grid-2 hidden sm:inline" />
                <span className="sm:hidden">Chưa trả ({activeCount})</span>
                <span className="hidden sm:inline">Bảng tin Chưa trao trả ({activeCount})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'returned'}
                onClick={() => setActiveSection('returned')}
                className={`px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 sm:gap-2 ${
                  activeSection === 'returned'
                    ? 'bg-[#00A651] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B132B]'
                }`}
              >
                <i className="fa-solid fa-circle-check hidden sm:inline" />
                <span className="sm:hidden">Đã trả ({returnedCount})</span>
                <span className="hidden sm:inline">
                  Món đồ đã được trao trả ({returnedCount})
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'verify'}
                onClick={() => setActiveSection('verify')}
                className={`px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 sm:gap-2 ${
                  activeSection === 'verify'
                    ? 'bg-[#0B4182] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B132B]'
                }`}
              >
                <i className="fa-solid fa-shield-check hidden sm:inline" />
                <span className="sm:hidden">Xác minh ({handovers.length})</span>
                <span className="hidden sm:inline">
                  Xác minh và Trao trả ({handovers.length})
                </span>
              </button>
            </div>
          </div>

          {/* Handover Success Confirmation Banner */}
          {handoverBanner && (
            <div
              role="status"
              className="rounded-2xl bg-[#E8F8EF] border border-[#00A651]/30 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <div className="flex items-center gap-3">
                <i className="fa-solid fa-circle-check text-xl text-[#00A651]" />
                <div>
                  <p className="font-bold text-[#0B132B]">
                    Đã hoàn tất xác minh và trao trả · Biên nhận {handoverBanner.id} (Độ trùng khớp{' '}
                    {handoverBanner.matchPercent}%)
                  </p>
                  <p className="text-xs text-slate-600">
                    Món đồ {handoverBanner.itemId} đã chuyển sang mục Món đồ đã được trao trả · Mã OTP{' '}
                    <span className="font-mono font-bold">{handoverBanner.otpCode}</span>.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('returned')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#00A651] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Xem món đã trao trả
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('verify')}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-[#00A651]/30 text-[#008541] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Xem biên nhận
                </button>
                <button
                  type="button"
                  onClick={() => setHandoverBanner(null)}
                  className="px-2.5 py-1.5 rounded-xl text-slate-500 hover:bg-white/70 text-xs cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          {activeSection === 'board' && (
            <>
              {/* 3. Search + 4 Filters + Quick Chips + Counter */}
              <FilterBar
                filters={filters}
                totalVisible={filteredItems.length}
                onChange={setFilters}
                onReset={() => setFilters(DEFAULT_FILTERS)}
              />

              {/* 4. Banner gợi ý tránh nhầm đồ giống nhau */}
              <div
                role="note"
                className="rounded-2xl bg-[#FFF7ED] border border-[#F37021]/30 px-4 sm:px-5 py-3.5 flex items-start sm:items-center justify-between gap-3.5 text-sm text-[#0B132B]"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F37021]/15 text-[#D95D14] flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-triangle-exclamation" />
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
                    <strong className="font-bold text-[#0B132B]">
                      Lưu ý tránh nhầm đồ giống nhau:
                    </strong>{' '}
                    Đồng phục áo cam FPT, máy tính Casio hay bình nước thường rất giống nhau. Hãy
                    đối chiếu kỹ{' '}
                    <span className="font-semibold text-[#0B4182]">
                      “Đặc điểm nhận dạng riêng”
                    </span>{' '}
                    và thực hiện{' '}
                    <span className="font-semibold text-[#008541]">Xác minh và Trao trả</span> khi
                    nhận lại đồ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('verify')}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#F37021]/30 hover:bg-[#FFF1E8] text-xs font-semibold text-[#C8430A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Xác minh và Trao trả
                </button>
              </div>

              {/* 5. Lưới thẻ tin */}
              {loadingItems ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/3] bg-slate-200" />
                      <div className="p-5 space-y-3">
                        <div className="h-4 w-1/3 bg-slate-200 rounded" />
                        <div className="h-5 w-4/5 bg-slate-200 rounded" />
                        <div className="h-16 bg-slate-100 rounded-xl" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 text-center max-w-xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4 text-2xl">
                    <i className="fa-regular fa-folder-open" />
                  </div>
                  <h2 className="text-base font-bold text-[#0B132B] mb-1.5">
                    Không tìm thấy tin phù hợp
                  </h2>
                  <p className="text-sm text-slate-600 mb-5">
                    Thử đổi từ khóa tìm kiếm, đặt lại bộ lọc hoặc nhờ Trợ lý AI đối chiếu giúp
                    bạn.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Xem tất cả tin
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateModal('lost')}
                      className="px-4 py-2.5 rounded-xl bg-[#F37021] hover:bg-[#D95D14] text-white text-xs font-semibold cursor-pointer"
                    >
                      Đăng tin báo mất mới
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredItems.map((item) => (
                    <PostCard
                      key={item.id}
                      item={item}
                      currentUserId={session.studentId}
                      onContact={(selected) => setContactItem(selected)}
                      onVerify={(selected) => setVerifyItem(selected)}
                      onToggleStatus={(selected) => void handleToggleStatus(selected)}
                      onShowQr={(selected) => setQrItem(selected)}
                      onCrossMatch={(selected) => setCrossMatchItem(selected)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeSection === 'returned' && (
            <ReturnedItemsView
              items={items}
              handovers={handovers}
              currentUserId={session.studentId}
              onToggleStatus={(selected) => void handleToggleStatus(selected)}
              onGoToBoard={() => setActiveSection('board')}
            />
          )}

          {activeSection === 'verify' && (
            <SafetyAuditView
              items={items}
              handovers={handovers}
              onStartVerification={(selected) => setVerifyItem(selected)}
              onShowQr={(selected) => setQrItem(selected)}
            />
          )}
        </div>
      </main>

      {/* 6. Footer */}
      <footer className="bg-[#0B132B] text-slate-300 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 text-white font-display font-bold text-base">
              <FptLogo size={28} />
              <span>FPT Schools Bắc Giang</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Cổng Tìm Đồ Thất Lạc – Lost &amp; Found AI 2026 dành riêng cho học sinh, giáo viên và
              cán bộ nhà trường.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-white font-semibold text-sm">Thông tin liên hệ hỗ trợ</h3>
            <p className="flex items-center gap-2">
              <i className="fa-regular fa-envelope text-[#F37021]" />
              <a
                href="mailto:themanhnguyen54@gmail.com"
                className="hover:text-white transition-colors"
              >
                themanhnguyen54@gmail.com
              </a>
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <i className="fa-solid fa-phone text-[#00A651]" />
              <a href="tel:0815925564" className="hover:text-white transition-colors">
                0815925564
              </a>
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-white font-semibold text-sm">Khu vực tiếp nhận &amp; trả đồ</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Phòng Công tác học sinh (Tòa nhà Alpha) &amp; Phòng Bảo vệ cổng chính FPT Schools Bắc
              Giang.
            </p>
            <button
              type="button"
              onClick={() => setGasModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F37021] hover:text-orange-300 transition-colors cursor-pointer pt-1"
            >
              <i className="fa-solid fa-database" />
              Cài đặt đồng bộ Google Apps Script
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <CreatePostModal
        isOpen={createModalOpen}
        initialType={createInitialType}
        session={session}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleCreatePost}
      />

      <ContactModal
        item={contactItem}
        currentUserId={session.studentId}
        onClose={() => setContactItem(null)}
        onVerify={(selected) => setVerifyItem(selected)}
        onToggleStatus={(selected) => void handleToggleStatus(selected)}
      />

      <VerificationHandoverModal
        item={verifyItem}
        session={session}
        onClose={() => setVerifyItem(null)}
        onCompleted={(record) => void handleHandoverCompleted(record)}
      />

      <QrLabelModal item={qrItem} onClose={() => setQrItem(null)} />

      <SmartCrossMatchModal
        targetItem={crossMatchItem}
        allItems={items}
        onClose={() => setCrossMatchItem(null)}
        onContactItem={(selected) => setContactItem(selected)}
        onVerifyItem={(selected) => setVerifyItem(selected)}
      />

      <AiAssistantModal
        isOpen={aiModalOpen}
        items={items}
        onClose={() => setAiModalOpen(false)}
        onSelectMatchedItem={(selected) => setContactItem(selected)}
        onApplySearchKeyword={(kw) => {
          setActiveSection('board');
          setFilters((prev) => ({ ...prev, keyword: kw }));
        }}
      />

      <GasSyncModal
        isOpen={gasModalOpen}
        onClose={() => setGasModalOpen(false)}
        onSaved={() => {
          setGasActive(isGasConfigured());
          void loadItems();
        }}
      />
    </div>
  );
}
