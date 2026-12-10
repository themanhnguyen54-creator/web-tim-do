import React, { useMemo, useState } from 'react';
import {
  HandoverRecord,
  ITEM_CATEGORIES,
  LostFoundItem,
} from '../types';
import { ItemQrTag } from './ItemQrTag';
import { formatViDateTime } from './PostCard';

interface ReturnedItemsViewProps {
  items: LostFoundItem[];
  handovers: HandoverRecord[];
  currentUserId: string;
  onToggleStatus: (item: LostFoundItem) => void;
  onGoToBoard: () => void;
}

export const ReturnedItemsView: React.FC<ReturnedItemsViewProps> = ({
  items,
  handovers,
  currentUserId,
  onToggleStatus,
  onGoToBoard,
}) => {
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedReceipt, setSelectedReceipt] = useState<HandoverRecord | null>(null);

  const handleDownloadReceipt = (rec: HandoverRecord) => {
    const lines = [
      'BIÊN BẢN MÓN ĐỒ ĐÃ TRAO TRẢ',
      'FPT SCHOOLS BẮC GIANG · LOST & FOUND AI 2026',
      '--------------------------------------------------',
      `Mã biên nhận: ${rec.id}`,
      `Mã món đồ (Item ID): ${rec.itemId}`,
      `Tên vật dụng: ${rec.itemTitle}`,
      `Chiều trao trả: ${
        rec.direction === 'lost_to_owner'
          ? 'Người nhặt trao trả cho người báo mất'
          : 'Người nhận đối chiếu & nhận đồ từ người nhặt'
      }`,
      `Tỷ lệ trùng khớp AI: ${rec.matchPercent}%`,
      `Mã OTP bàn giao: ${rec.otpCode}`,
      `Thời gian hoàn tất: ${formatViDateTime(rec.handoverAt)}`,
      `Người giao / xác duyệt: ${rec.issuerName}`,
      ...(rec.isHighValue
        ? [
            'Phân loại bảo mật: ĐỒ GIÁ TRỊ CAO (Ngưỡng >= 85%)',
            `Bằng chứng sở hữu: ${rec.ownershipProof || 'Đã kiểm chứng'}`,
            `Cán bộ chứng kiến: ${rec.witnessName || 'Cán bộ trực trường'}`,
          ]
        : []),
      `Hiện trạng lúc bàn giao: ${rec.conditionAtHandover}`,
      `Nhận xét AI: ${rec.aiReason}`,
      '--------------------------------------------------',
      'Thông tin cá nhân và mô tả bí mật được ẩn bảo mật.',
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bien-ban-${rec.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const returnedItems = useMemo(
    () =>
      items
        .filter((i) => i.status === 'returned')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [items]
  );

  const handoverByItemId = useMemo(() => {
    const map = new Map<string, HandoverRecord>();
    for (const rec of handovers) {
      if (!map.has(rec.itemId)) {
        map.set(rec.itemId, rec);
      }
    }
    return map;
  }, [handovers]);

  const stats = useMemo(() => {
    const foundReturned = returnedItems.filter((i) => i.type === 'found').length;
    const lostReturned = returnedItems.filter((i) => i.type === 'lost').length;
    const matchedWithAi = returnedItems
      .map((i) => handoverByItemId.get(i.id))
      .filter((r): r is HandoverRecord => Boolean(r));
    const avgMatch =
      matchedWithAi.length > 0
        ? Math.round(
            matchedWithAi.reduce((sum, r) => sum + r.matchPercent, 0) / matchedWithAi.length
          )
        : null;
    return {
      total: returnedItems.length,
      foundReturned,
      lostReturned,
      avgMatch,
    };
  }, [returnedItems, handoverByItemId]);

  const filteredReturned = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return returnedItems.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (kw) {
        const rec = handoverByItemId.get(item.id);
        const haystack = [
          item.id,
          item.title,
          item.category,
          item.location,
          rec?.id || '',
          rec?.otpCode || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });
  }, [returnedItems, typeFilter, categoryFilter, keyword, handoverByItemId]);

  return (
    <div className="space-y-6">
      {/* Banner & Summary Metrics */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F8EF] text-[#008541] text-xs font-bold mb-2">
              <i className="fa-solid fa-circle-check" />
              Lưu trữ minh bạch · Bảo mật thông tin sau bàn giao
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B132B]">
              Món đồ đã được trao trả ({stats.total})
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Tổng hợp toàn bộ vật dụng đã tìm thấy chủ nhân hoặc đã trao trả thành công. Hình ảnh,
              mô tả nhận dạng chi tiết và số điện thoại cá nhân được ẩn bảo mật để tránh lộ thông
              tin.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToBoard}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B132B] transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2"
          >
            <i className="fa-solid fa-arrow-left" />
            Về bảng tin đang tìm
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Tổng đã trao trả</p>
            <p className="font-display text-2xl font-extrabold text-[#008541] tabular-nums mt-1">
              {stats.total}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Nhặt được → Chủ nhân</p>
            <p className="font-display text-2xl font-extrabold text-[#0B4182] tabular-nums mt-1">
              {stats.foundReturned}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Báo mất → Đã tìm lại</p>
            <p className="font-display text-2xl font-extrabold text-[#F37021] tabular-nums mt-1">
              {stats.lostReturned}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Độ khớp AI trung bình</p>
            <p className="font-display text-2xl font-extrabold text-[#0B132B] tabular-nums mt-1">
              {stats.avgMatch !== null ? `${stats.avgMatch}%` : '—'}
            </p>
          </div>
        </div>

        {/* Search & Filter within Returned Items */}
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 sm:gap-3 pt-2 border-t border-slate-100">
          <div className="col-span-2 sm:col-span-6 relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên món đồ, mã tin #LF, mã biên nhận #BN, khu vực..."
              aria-label="Tìm trong danh sách đồ đã trao trả"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#00A651] outline-none text-sm"
            />
          </div>
          <div className="col-span-1 sm:col-span-3">
            <select
              aria-label="Lọc theo loại tin đã trao trả"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'lost' | 'found')}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white text-xs sm:text-sm font-medium text-[#0B132B] cursor-pointer outline-none"
            >
              <option value="all">Loại: Tất cả</option>
              <option value="found">Nhặt được → Trả chủ</option>
              <option value="lost">Báo mất → Tìm lại</option>
            </select>
          </div>
          <div className="col-span-1 sm:col-span-3">
            <select
              aria-label="Lọc theo phân loại đồ đã trao trả"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white text-xs sm:text-sm font-medium text-[#0B132B] cursor-pointer outline-none"
            >
              <option value="all">Phân loại: Tất cả</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Returned Items Grid */}
      {filteredReturned.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 text-center max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F8EF] text-[#00A651] flex items-center justify-center mx-auto mb-4 text-2xl">
            <i className="fa-solid fa-box-open" />
          </div>
          <h3 className="text-base font-bold text-[#0B132B] mb-1.5">
            {returnedItems.length === 0
              ? 'Chưa có món đồ nào được trao trả'
              : 'Không có món đồ trao trả khớp bộ lọc'}
          </h3>
          <p className="text-sm text-slate-600 mb-5">
            {returnedItems.length === 0
              ? 'Khi hoàn tất xác minh AI và bàn giao, món đồ sẽ tự động chuyển vào mục này.'
              : 'Thử xóa bộ lọc hoặc nhập từ khóa khác để xem danh sách đã trao trả.'}
          </p>
          {returnedItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setKeyword('');
                setTypeFilter('all');
                setCategoryFilter('all');
              }}
              className="px-4 py-2.5 rounded-xl bg-[#0B4182] text-white text-xs font-semibold cursor-pointer"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReturned.map((item) => {
            const receipt = handoverByItemId.get(item.id);
            const isOwner = item.authorId.toUpperCase() === currentUserId.toUpperCase();
            const isLost = item.type === 'lost';

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden"
              >
                {/* Privacy-protected header banner */}
                <div className="relative h-32 bg-gradient-to-br from-[#072C59] via-[#0B4182] to-[#008541] p-4 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/15 border border-white/25 backdrop-blur-xs whitespace-nowrap">
                      <i
                        className={`fa-solid ${
                          isLost ? 'fa-magnifying-glass' : 'fa-hand-holding-heart'
                        } text-[10px]`}
                      />
                      {isLost ? 'BÁO MẤT' : 'NHẶT ĐƯỢC'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#00A651] text-white shadow-xs whitespace-nowrap">
                      <i className="fa-solid fa-circle-check" />
                      ĐÃ TRAO TRẢ
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-white/90">
                    <i className="fa-solid fa-shield-halved text-[#00E676]" />
                    <span>Ảnh &amp; thông tin riêng tư đã ẩn bảo mật</span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 truncate">
                        <i className="fa-solid fa-tag text-[10px] text-slate-500" />
                        {item.category}
                      </span>
                      <span className="text-xs text-slate-500 font-mono font-semibold tabular-nums">
                        #{item.id}
                      </span>
                    </div>
                    <ItemQrTag itemId={item.id} size={28} />
                  </div>

                  <h3 className="text-base font-bold text-[#0B132B] leading-snug line-clamp-2 mb-3">
                    {item.title}
                  </h3>

                  <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                    <div className="flex items-center gap-2">
                      <i className="fa-solid fa-location-dot w-3.5 text-center text-[#F37021]" />
                      <span className="font-medium text-slate-700">{item.location}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <i className="fa-regular fa-calendar w-3.5 text-center text-[#0B4182]" />
                      <span>Đăng lúc: {formatViDateTime(item.occurredAt)}</span>
                    </div>
                  </div>

                  {/* Handover proof summary */}
                  <div className="rounded-xl bg-[#F5F7FA] border border-slate-200/80 p-3.5 mb-4 flex-1 space-y-2">
                    {receipt ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#0B4182] font-mono">
                            Biên nhận {receipt.id}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#E8F8EF] text-[#008541] font-bold text-[11px] tabular-nums">
                            Khớp AI {receipt.matchPercent}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {receipt.direction === 'lost_to_owner'
                            ? 'Người nhặt đã đối chiếu đúng đặc điểm & trao trả cho người báo mất.'
                            : 'Chủ sở hữu đã đối chiếu đúng đặc điểm & nhận lại đồ thành công.'}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Hoàn tất: {formatViDateTime(receipt.handoverAt)} · OTP {receipt.otpCode}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] font-bold text-[#008541] flex items-center gap-1.5">
                          <i className="fa-solid fa-circle-check" />
                          Xác nhận hoàn tất trao trả
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Người đăng đã xác nhận món đồ được trả về đúng chủ nhân. Chi tiết cá nhân
                          và hình ảnh đã được ẩn khỏi bảng tin.
                        </p>
                      </>
                    )}
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500">
                      Trạng thái: Đã đóng tin
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(item)}
                          title="Mở lại trạng thái đang tìm nếu đánh dấu nhầm"
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1"
                        >
                          <i className="fa-solid fa-rotate-left text-[11px]" />
                          Mở lại
                        </button>
                      )}
                      {receipt && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(receipt)}
                          className="px-3 py-1.5 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                        >
                          <i className="fa-solid fa-file-shield text-[11px]" />
                          Xem biên bản
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Receipt Inspection Modal */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <p className="font-mono text-xs font-bold text-[#0B4182]">{selectedReceipt.id}</p>
                <h3 className="text-base font-bold text-[#0B132B]">
                  Biên bản Món đồ đã trao trả
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Đóng biên bản"
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-3 text-xs overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#F5F7FA] p-3.5">
                <div>
                  <span className="text-slate-500 block">Món đồ (Item ID)</span>
                  <span className="font-bold text-[#0B132B]">
                    {selectedReceipt.itemId} · {selectedReceipt.itemTitle}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Mã OTP / QR bàn giao</span>
                  <span className="font-mono font-bold text-[#0B4182]">
                    {selectedReceipt.otpCode}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Thời gian hoàn tất</span>
                  <span className="font-semibold text-[#0B132B] tabular-nums">
                    {formatViDateTime(selectedReceipt.handoverAt)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tỷ lệ trùng khớp AI</span>
                  <span className="font-mono font-bold text-[#008541] text-sm">
                    {selectedReceipt.matchPercent}%
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-1.5">
                <p className="font-bold text-[#0B132B]">
                  Chiều trao trả:{' '}
                  {selectedReceipt.direction === 'lost_to_owner'
                    ? 'Người nhặt trao trả cho người báo mất'
                    : 'Người nhận đối chiếu & nhận đồ từ người nhặt'}
                </p>
                <p className="text-slate-600">{selectedReceipt.aiReason}</p>
                <p className="text-[11px] text-slate-500 italic">
                  Thông tin cá nhân, số điện thoại và nội dung mô tả bí mật được ẩn bảo mật.
                </p>
              </div>

              {selectedReceipt.matchedDetails.length > 0 && (
                <div className="rounded-2xl border border-slate-200 p-3.5 space-y-1.5">
                  <p className="font-bold text-[#0B132B]">Các mục đã đối chiếu khớp:</p>
                  <ul className="space-y-1 text-slate-600">
                    {selectedReceipt.matchedDetails.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <i className="fa-solid fa-circle-check text-[#00A651] mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-1">
                <p className="font-bold text-[#0B132B]">Hiện trạng lúc bàn giao:</p>
                <p className="text-slate-700">{selectedReceipt.conditionAtHandover}</p>
                <p className="text-slate-500 pt-1">
                  Người giao / xác duyệt: {selectedReceipt.issuerName}
                </p>
                {selectedReceipt.isHighValue && (
                  <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 text-amber-950">
                    <p className="font-bold text-[11px] text-[#C8430A]">
                      Xác thực Đồ giá trị cao (3 bên):
                    </p>
                    {selectedReceipt.ownershipProof && (
                      <p>Bằng chứng sở hữu: {selectedReceipt.ownershipProof}</p>
                    )}
                    {selectedReceipt.witnessName && (
                      <p>Cán bộ chứng kiến: {selectedReceipt.witnessName}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <i className="fa-solid fa-print" />
                  In biên bản
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(selectedReceipt)}
                  className="px-3.5 py-2 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <i className="fa-solid fa-download" />
                  Tải biên bản (.TXT)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
