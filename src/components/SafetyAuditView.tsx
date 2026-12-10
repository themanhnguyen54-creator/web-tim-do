import React, { useMemo, useState } from 'react';
import { CAMPUS_LOCATIONS, HandoverRecord, LostFoundItem } from '../types';
import { ItemQrTag } from './ItemQrTag';
import { formatViDateTime } from './PostCard';

interface SafetyAuditViewProps {
  items: LostFoundItem[];
  handovers: HandoverRecord[];
  onStartVerification: (item: LostFoundItem) => void;
  onShowQr?: (item: LostFoundItem) => void;
}

export const SafetyAuditView: React.FC<SafetyAuditViewProps> = ({
  items,
  handovers,
  onStartVerification,
  onShowQr,
}) => {
  const [selectedReceipt, setSelectedReceipt] = useState<HandoverRecord | null>(null);
  const activeItems = items.filter((i) => i.status === 'searching');

  const analytics = useMemo(() => {
    const total = items.length;
    const returned = items.filter((i) => i.status === 'returned').length;
    const recoveryRate = total > 0 ? Math.round((returned / total) * 100) : 0;
    const avgMatch =
      handovers.length > 0
        ? Math.round(handovers.reduce((sum, r) => sum + r.matchPercent, 0) / handovers.length)
        : 0;

    const locationStats = CAMPUS_LOCATIONS.map((loc) => {
      const count = items.filter((i) => i.location === loc).length;
      return { location: loc, count };
    }).sort((a, b) => b.count - a.count);

    const maxLocCount = Math.max(1, ...locationStats.map((l) => l.count));
    return { total, returned, recoveryRate, avgMatch, locationStats, maxLocCount };
  }, [items, handovers]);

  const handleDownloadReceipt = (rec: HandoverRecord) => {
    const lines = [
      'BIÊN BẢN XÁC MINH VÀ TRAO TRẢ ĐỒ THẤT LẠC',
      'FPT SCHOOLS BẮC GIANG · LOST & FOUND AI 2026',
      '--------------------------------------------------',
      `Mã biên nhận: ${rec.id}`,
      `Mã món đồ (Item ID): ${rec.itemId}`,
      `Tên vật dụng: ${rec.itemTitle}`,
      `Hình thức: ${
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
      'Các mục đã khớp:',
      ...rec.matchedDetails.map((d) => ` - ${d}`),
      '--------------------------------------------------',
      'Thông tin cá nhân và mô tả bí mật được ẩn bảo mật sau bàn giao.',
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

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 0. Thống kê trực quan toàn trường */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0B132B]">
              Tổng quan Vận hành &amp; Thống kê Khu vực
            </h2>
            <p className="text-xs text-slate-600">
              Số liệu trực tiếp phục vụ theo dõi hiệu quả thu hồi và điểm hay thất lạc đồ tại
              trường.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0B4182]/10 text-[#0B4182] text-xs font-semibold whitespace-nowrap">
            Dữ liệu thời gian thực
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">Tổng tin đã tiếp nhận</p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0B132B] tabular-nums mt-1">
              {analytics.total}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">Tỷ lệ trao trả thành công</p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#008541] tabular-nums mt-1">
              {analytics.recoveryRate}%
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">Độ khớp AI trung bình</p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0B4182] tabular-nums mt-1">
              {analytics.avgMatch}%
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/70 p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">Khu vực nhiều tin nhất</p>
            <p className="text-xs sm:text-sm font-bold text-[#F37021] mt-2 truncate">
              {analytics.locationStats[0]?.location || '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {analytics.locationStats.map((loc) => (
            <div key={loc.location} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 truncate">{loc.location}</span>
                <span className="font-bold text-[#0B132B] tabular-nums shrink-0">{loc.count} tin</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0B4182] to-[#F37021]"
                  style={{ width: `${Math.round((loc.count / analytics.maxLocCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 1. Danh sách món đồ chờ Xác minh và Trao trả */}
      <section className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0B132B]">
              Xác minh và Trao trả đồ đang tìm ({activeItems.length} món)
            </h2>
            <p className="text-xs text-slate-600">
              Người nhận viết mô tả món đồ để AI đối chiếu chính xác tỷ lệ % trùng khớp với mô tả
              của người nhặt trước khi trao trả.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#008541] bg-[#E8F8EF] px-3 py-1.5 rounded-full border border-[#00A651]/25 whitespace-nowrap">
            Ngưỡng trao trả ≥ 70% trùng khớp
          </span>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {activeItems.map((item) => (
            <div key={item.id} className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onShowQr?.(item)}
                  title="Xem & tải tem QR"
                  className="rounded-lg hover:ring-2 hover:ring-[#0B4182]/30 cursor-pointer shrink-0"
                >
                  <ItemQrTag itemId={item.id} size={44} />
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-[#0B4182]">{item.id}</span>
                    {item.isHighValue && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                        Giá trị cao
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-sm text-[#0B132B] leading-snug">{item.title}</p>
                  <p className="text-xs text-slate-600 line-clamp-2">{item.traits}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-[#F5F7FA] px-3 py-2 text-xs text-slate-600">
                <div>
                  <span className="text-slate-500">Vị trí lưu: </span>
                  <span className="font-semibold text-[#0B132B]">
                    {item.cabinetCode || 'Chưa nhập kho'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Hiện trạng: </span>
                  <span>{item.conditionNotes || 'Nguyên vẹn theo mô tả'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartVerification(item)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Xác minh &amp; Trao trả
              </button>
            </div>
          ))}
          {activeItems.length === 0 && (
            <div className="py-8 px-4 text-center text-xs text-slate-500">
              Tất cả món đồ hiện tại đã được trao trả hoàn tất.
            </div>
          )}
        </div>

        {/* Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-slate-200 text-slate-600 text-xs">
                <th className="py-3 px-4 font-semibold">QR / Item ID</th>
                <th className="py-3 px-4 font-semibold">Vật dụng &amp; Mô tả công khai</th>
                <th className="py-3 px-4 font-semibold">Tủ / Vị trí lưu</th>
                <th className="py-3 px-4 font-semibold">Hiện trạng nhập kho</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onShowQr?.(item)}
                        title="Xem & tải tem QR"
                        className="rounded-lg hover:ring-2 hover:ring-[#0B4182]/30 cursor-pointer shrink-0"
                      >
                        <ItemQrTag itemId={item.id} size={40} />
                      </button>
                      <span className="font-mono text-xs font-bold text-[#0B4182] whitespace-nowrap">
                        {item.id}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-[#0B132B] truncate">{item.title}</p>
                      {item.isHighValue && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold shrink-0">
                          Giá trị cao
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">{item.traits}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                    {item.cabinetCode || 'Chưa nhập kho'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                    <span className="line-clamp-2">
                      {item.conditionNotes || 'Nguyên vẹn theo mô tả'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onStartVerification(item)}
                      className="px-3.5 py-2 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Xác minh &amp; Trao trả
                    </button>
                  </td>
                </tr>
              ))}
              {activeItems.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    Tất cả món đồ hiện tại đã được trao trả hoàn tất.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Biên nhận Trao trả Điện tử */}
      <section className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0B132B]">
              Biên nhận Trao trả Điện tử ({handovers.length})
            </h2>
            <p className="text-xs text-slate-600">
              Lưu đầy đủ mô tả của người nhận, tỷ lệ % trùng khớp AI, người trao và tình trạng lúc
              bàn giao.
            </p>
          </div>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {handovers.map((rec) => (
            <div key={rec.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-[#0B132B]">{rec.id}</p>
                  <p className="font-mono text-[11px] font-bold text-[#0B4182]">{rec.itemId}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#E8F8EF] text-[#008541] font-bold text-xs tabular-nums shrink-0">
                  {rec.matchPercent}% khớp
                </span>
              </div>

              <p className="text-sm font-bold text-[#0B132B] leading-snug">{rec.itemTitle}</p>

              <div className="rounded-xl bg-[#F5F7FA] px-3 py-2 text-xs text-slate-600 space-y-1">
                <p>
                  <span className="text-slate-500">Người nhận: </span>
                  <span className="font-semibold text-[#0B132B]">{rec.claimantName}</span> (
                  {rec.claimantId} · {rec.claimantClass})
                </p>
                <p>
                  <span className="text-slate-500">Người giao: </span>
                  <span className="text-slate-700">{rec.issuerName}</span>
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500 tabular-nums">
                  <span>{formatViDateTime(rec.handoverAt)}</span>
                  <span className="font-mono font-bold text-[#0B4182]">OTP: {rec.otpCode}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReceipt(rec)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-[#0B132B] cursor-pointer"
              >
                Xem biên bản
              </button>
            </div>
          ))}
          {handovers.length === 0 && (
            <div className="py-8 px-4 text-center text-xs text-slate-500">
              Chưa có biên nhận trao trả nào được lưu.
            </div>
          )}
        </div>

        {/* Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-slate-200 text-slate-600 text-xs">
                <th className="py-3 px-4 font-semibold">Mã biên nhận</th>
                <th className="py-3 px-4 font-semibold">Item ID &amp; Món đồ</th>
                <th className="py-3 px-4 font-semibold">Người nhận</th>
                <th className="py-3 px-4 font-semibold">Người giao / duyệt</th>
                <th className="py-3 px-4 font-semibold">Thời gian</th>
                <th className="py-3 px-4 font-semibold text-right">Độ khớp AI</th>
                <th className="py-3 px-4 font-semibold">OTP / QR</th>
                <th className="py-3 px-4 font-semibold text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {handovers.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-bold text-[#0B132B] whitespace-nowrap">
                    {rec.id}
                  </td>
                  <td className="py-3 px-4 max-w-[220px]">
                    <p className="font-mono text-[11px] font-bold text-[#0B4182]">{rec.itemId}</p>
                    <p className="text-xs font-medium text-slate-700 truncate">{rec.itemTitle}</p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-semibold text-[#0B132B]">{rec.claimantName}</p>
                    <p className="text-slate-500 font-mono">
                      {rec.claimantId} · {rec.claimantClass}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">{rec.issuerName}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatViDateTime(rec.handoverAt)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <span className="px-2 py-1 rounded-lg bg-[#E8F8EF] text-[#008541] font-bold text-xs">
                      {rec.matchPercent}%
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {rec.otpCode}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(rec)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-[#0B132B] cursor-pointer"
                    >
                      Xem biên bản
                    </button>
                  </td>
                </tr>
              ))}
              {handovers.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                    Chưa có biên nhận trao trả nào được lưu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Receipt Inspection Modal */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[#0B4182] truncate">
                  {selectedReceipt.id}
                </p>
                <h3 className="text-sm sm:text-base font-bold text-[#0B132B] truncate">
                  Biên nhận Xác minh và Trao trả
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Đóng biên nhận"
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3 text-xs">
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
                  <span className="text-slate-500 block">Người nhận</span>
                  <span className="font-semibold text-[#0B132B]">
                    {selectedReceipt.claimantName} ({selectedReceipt.claimantId})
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
                  Hình thức trao trả:{' '}
                  {selectedReceipt.direction === 'lost_to_owner'
                    ? 'Người nhặt trao trả cho người báo mất'
                    : 'Người nhận đối chiếu & nhận đồ từ người nhặt'}
                </p>
                <p className="text-slate-600">{selectedReceipt.aiReason}</p>
                <p className="text-[11px] text-slate-500 italic">
                  Nội dung mô tả chi tiết nhận dạng đã được ẩn bảo mật sau khi hoàn tất trao trả.
                </p>
              </div>

              {selectedReceipt.matchedDetails.length > 0 && (
                <div className="rounded-2xl border border-slate-200 p-3.5 space-y-1.5">
                  <p className="font-bold text-[#0B132B]">Các mục đã đối chiếu khớp:</p>
                  <ul className="space-y-1 text-slate-600">
                    {selectedReceipt.matchedDetails.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <i className="fa-solid fa-circle-check text-[#00A651] mt-0.5 shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-1">
                <p className="font-bold text-[#0B132B]">Hiện trạng lúc trao trả:</p>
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

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <i className="fa-solid fa-print" />
                  In biên bản
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(selectedReceipt)}
                  className="flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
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
