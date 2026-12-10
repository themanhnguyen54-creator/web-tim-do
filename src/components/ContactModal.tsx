import React, { useState } from 'react';
import { LostFoundItem } from '../types';
import { formatViDateTime } from './PostCard';

interface ContactModalProps {
  item: LostFoundItem | null;
  currentUserId: string;
  onClose: () => void;
  onVerify: (item: LostFoundItem) => void;
  onToggleStatus: (item: LostFoundItem) => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  item,
  currentUserId,
  onClose,
  onVerify,
  onToggleStatus,
}) => {
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const isOwner = item.authorId.toUpperCase() === currentUserId.toUpperCase();
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';
  const cleanPhone = item.authorPhone.replace(/\s+/g, '');

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(cleanPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                isLost
                  ? 'bg-[#FFF1E8] text-[#C8430A]'
                  : 'bg-[#E8F8EF] text-[#008541]'
              }`}
            >
              {isLost ? 'BÁO MẤT' : 'NHẶT ĐƯỢC'}
            </span>
            <h2
              id="contact-modal-title"
              className="text-sm sm:text-base font-bold text-[#0B132B] truncate"
            >
              Chi tiết &amp; Liên hệ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại liên hệ"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {isReturned ? (
            <div className="rounded-2xl bg-slate-100 border border-slate-200 p-5 text-center space-y-2">
              <i className="fa-solid fa-eye-slash text-2xl text-slate-400" />
              <p className="text-sm font-bold text-[#0B132B]">Món đồ đã được trao trả</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Hình ảnh, đặc điểm nhận dạng và thông tin liên hệ đã được ẩn để bảo mật sau khi
                hoàn tất trao trả.
              </p>
            </div>
          ) : (
            <>
              {item.isHighValue ? (
                <div className="rounded-2xl bg-gradient-to-r from-[#072C59] to-[#0B132B] text-white p-4 flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-vault text-lg text-amber-300" />
                  </div>
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold text-amber-200">
                      ĐỒ GIÁ TRỊ CAO · ẨN ẢNH CHỐNG ĐOÁN MÒ
                    </p>
                    <p className="text-slate-200 leading-relaxed">
                      Không công khai ảnh chụp và không tự trao tay riêng lẻ. Bắt buộc xác minh AI ≥
                      85% và bàn giao tại điểm trực có camera.
                    </p>
                  </div>
                </div>
              ) : (
                item.imageUrl && (
                  <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">#{item.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0B4182] font-semibold">Đang tìm</span>
                  {item.isHighValue && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
                      Giá trị cao
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-[#0B132B]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                  <span>
                    <i className="fa-solid fa-location-dot text-[#F37021] mr-1.5" />
                    {item.location}
                  </span>
                  <span>
                    <i className="fa-regular fa-calendar text-[#0B4182] mr-1.5" />
                    {formatViDateTime(item.occurredAt)}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/80 p-3.5">
                <p className="text-xs font-bold text-[#0B4182] mb-1">
                  <i className="fa-solid fa-fingerprint text-[#F37021] mr-1.5" />
                  Đặc điểm nhận dạng công khai
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{item.traits}</p>
              </div>

              {item.isHighValue ? (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 space-y-2.5 text-xs">
                  <p className="font-bold text-amber-950 flex items-center gap-1.5">
                    <i className="fa-solid fa-building-shield text-[#F37021]" />
                    Điểm tiếp nhận &amp; Bàn giao có giám sát (Bắt buộc)
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    Với đồ quý giá / đắt tiền, vui lòng đến trực tiếp{' '}
                    <strong>Phòng Bảo vệ cổng chính</strong> hoặc{' '}
                    <strong>Phòng Công tác học sinh (Tòa Alpha)</strong> để cán bộ niêm phong &amp;
                    kiểm chứng sở hữu (mở khóa thiết bị, Serial/IMEI hoặc CCCD/Thẻ HS).
                  </p>
                  <p className="text-slate-600">
                    Vị trí lưu giữ hiện tại:{' '}
                    <strong className="text-[#0B4182]">
                      {item.cabinetCode || 'Phòng Bảo vệ · Kệ 03'}
                    </strong>
                  </p>
                </div>
              ) : (
                /* Poster Contact Card */
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div>
                      <p className="text-xs text-slate-500">Người đăng tin</p>
                      <p className="text-sm font-bold text-[#0B132B]">{item.authorName}</p>
                      <p className="text-xs text-slate-600">
                        {item.authorRole} · Mã:{' '}
                        <span className="font-mono">{item.authorId}</span>
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-500">SĐT / Zalo</p>
                      <p className="text-base font-bold text-[#0B4182] tabular-nums">
                        {item.authorPhone}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className={`fa-solid ${copied ? 'fa-check text-[#00A651]' : 'fa-copy'}`} />
                      {copied ? 'Đã sao chép' : 'Sao chép SĐT'}
                    </button>
                    <a
                      href={`tel:${cleanPhone}`}
                      className="py-2.5 px-3 rounded-xl bg-[#00A651] hover:bg-[#008541] text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <i className="fa-solid fa-phone" />
                      Gọi điện
                    </a>
                    <a
                      href={`https://zalo.me/${cleanPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <i className="fa-solid fa-comment-dots" />
                      Nhắn Zalo
                    </a>
                  </div>
                </div>
              )}
            </>
          )}

          {!isReturned && (
            <div className="rounded-2xl bg-[#FFF7ED] border border-[#F37021]/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <p className="font-bold text-[#0B132B]">
                  Xác minh và Trao trả {item.isHighValue ? '(Ngưỡng ≥ 85%)' : ''}
                </p>
                <p className="text-[11px] text-slate-600">
                  Mở quy trình xác minh đối soát AI và xuất biên nhận trao trả đồ.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onVerify(item);
                }}
                className="px-4 py-2 rounded-xl bg-[#F37021] hover:bg-[#D95D14] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <i className="fa-solid fa-shield-check mr-1.5" />
                Xác minh và Trao trả
              </button>
            </div>
          )}

          {isOwner && (
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3">
              <span className="text-xs font-medium text-slate-700">
                Đây là bài đăng của bạn
              </span>
              <button
                type="button"
                onClick={() => onToggleStatus(item)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isReturned
                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                    : 'bg-[#00A651] hover:bg-[#008541] text-white'
                }`}
              >
                <i className={`fa-solid ${isReturned ? 'fa-rotate-left' : 'fa-circle-check'} mr-1.5`} />
                {isReturned ? 'Mở tìm lại' : 'Đánh dấu Đã trao trả'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
