import React, { useState } from 'react';
import { LostFoundItem } from '../types';
import { ItemQrTag } from './ItemQrTag';

interface PostCardProps {
  item: LostFoundItem;
  currentUserId: string;
  onContact: (item: LostFoundItem) => void;
  onVerify: (item: LostFoundItem) => void;
  onToggleStatus: (item: LostFoundItem) => void;
  onShowQr?: (item: LostFoundItem) => void;
  onCrossMatch?: (item: LostFoundItem) => void;
}

export function formatViDateTime(raw: string): string {
  if (!raw) return 'Chưa rõ thời điểm';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, '0');
  const min = String(parsed.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} · ${hh}:${min}`;
}

export const PostCard: React.FC<PostCardProps> = ({
  item,
  currentUserId,
  onContact,
  onVerify,
  onToggleStatus,
  onShowQr,
  onCrossMatch,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';
  const isOwner = item.authorId.toUpperCase() === currentUserId.toUpperCase();

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col overflow-hidden">
      {/* Media frame (hidden for privacy when returned OR high-value item) */}
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
        {isReturned ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500 px-6 text-center">
            <i className="fa-solid fa-eye-slash text-3xl mb-2 text-slate-400" />
            <p className="text-xs font-semibold text-slate-600">
              Đã trao trả thành công
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Hình ảnh &amp; thông tin chi tiết đã được ẩn bảo mật
            </p>
          </div>
        ) : item.isHighValue ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#072C59] via-[#0B132B] to-[#1E293B] text-white px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center mb-2.5">
              <i className="fa-solid fa-vault text-xl text-amber-300" />
            </div>
            <p className="text-xs font-bold tracking-wide text-amber-200">
              ĐỒ GIÁ TRỊ CAO · ẨN ẢNH BẢO MẬT
            </p>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Bàn giao tại quầy trường có camera · Yêu cầu khớp AI ≥ 85%
            </p>
          </div>
        ) : item.imageUrl && !imgFailed ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-400 px-6 text-center">
            <i className="fa-regular fa-image text-3xl mb-2 text-slate-400" />
            <p className="text-xs font-medium text-slate-500 line-clamp-2">{item.title}</p>
          </div>
        )}

        {/* Top badges over soft gradient scrim */}
        <div className="absolute inset-x-0 top-0 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-1.5 bg-gradient-to-b from-black/35 via-black/10 to-transparent">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {isLost ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold tracking-wide bg-[#FFF1E8] text-[#C8430A] border border-[#F37021]/30 shadow-xs whitespace-nowrap">
                <i className="fa-solid fa-magnifying-glass text-[10px]" />
                BÁO MẤT
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold tracking-wide bg-[#E8F8EF] text-[#008541] border border-[#00A651]/30 shadow-xs whitespace-nowrap">
                <i className="fa-solid fa-hand-holding-heart text-[10px]" />
                NHẶT ĐƯỢC
              </span>
            )}
            {item.isHighValue && !isReturned && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 shadow-xs whitespace-nowrap">
                <i className="fa-solid fa-gem text-[10px]" />
                GIÁ TRỊ CAO
              </span>
            )}
          </div>

          {isReturned ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800/90 text-white border border-white/20 shadow-xs whitespace-nowrap">
              <i className="fa-solid fa-circle-check text-[#00A651]" />
              ĐÃ TRAO TRẢ
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-[#0B4182] border border-slate-200/80 shadow-xs whitespace-nowrap">
              <i className="fa-regular fa-clock text-[11px]" />
              Đang tìm
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Category & Unique Item ID + QR */}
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
          <button
            type="button"
            onClick={() => onShowQr?.(item)}
            title="Xem & tải tem QR lưu kho"
            aria-label={`Mở tem QR của ${item.id}`}
            className="rounded-lg hover:ring-2 hover:ring-[#0B4182]/30 transition-all cursor-pointer shrink-0"
          >
            <ItemQrTag itemId={item.id} size={30} />
          </button>
        </div>

        <h3 className="text-base font-bold text-[#0B132B] leading-snug line-clamp-2 mb-2.5">
          {item.title}
        </h3>

        {/* Time, Location & Cabinet */}
        <div className="space-y-1.5 text-xs text-slate-600 mb-3.5">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-location-dot w-3.5 text-center text-[#F37021]" />
            <span className="font-medium text-slate-700">{item.location}</span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <i className="fa-regular fa-calendar w-3.5 text-center text-[#0B4182]" />
            <span>{formatViDateTime(item.occurredAt)}</span>
          </div>
          {!isReturned && item.cabinetCode && (
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-box-archive w-3.5 text-center text-[#00A651]" />
              <span className="text-slate-600 truncate">{item.cabinetCode}</span>
            </div>
          )}
        </div>

        {/* Distinct Traits Box (Hidden if returned) */}
        <div className="rounded-xl bg-[#F5F7FA] border border-slate-200/70 p-3 mb-4 flex-1">
          <p className="text-[11px] font-bold text-[#0B4182] mb-1 flex items-center gap-1.5">
            <i className="fa-solid fa-fingerprint text-[#F37021]" />
            {isReturned ? 'Trạng thái bảo mật' : 'Đặc điểm nhận dạng riêng'}
          </p>
          <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
            {isReturned
              ? 'Món đồ này đã được xác minh và trao trả xong. Các chi tiết nhận dạng đã được ẩn để bảo vệ thông tin chủ sở hữu.'
              : item.traits}
          </p>
        </div>

        {/* Author + Action Footer */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 basis-[120px]">
            <p className="text-xs font-semibold text-[#0B132B] truncate">
              {isReturned ? 'Đã ẩn thông tin liên hệ' : item.authorName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {isReturned ? 'Hoàn tất trao trả' : item.authorRole}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0 ml-auto">
            {isOwner && (
              <button
                type="button"
                onClick={() => onToggleStatus(item)}
                title={isReturned ? 'Đánh dấu đang tìm lại' : 'Đánh dấu đã trao trả'}
                className="px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <i
                  className={`fa-solid ${
                    isReturned ? 'fa-rotate-left text-slate-500' : 'fa-check text-[#00A651]'
                  }`}
                />
              </button>
            )}
            {!isReturned && (
              <>
                {onCrossMatch && (
                  <button
                    type="button"
                    onClick={() => onCrossMatch(item)}
                    title="AI ghép cặp tự động với tin đối ứng"
                    aria-label="AI tìm tin đối ứng khớp"
                    className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0B4182] text-[#0B4182] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                  >
                    <i className="fa-solid fa-wand-magic-sparkles text-[11px]" />
                    <span className="hidden sm:inline">Ghép AI</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onVerify(item)}
                  title="Xác minh và Trao trả"
                  className="px-2.5 py-2 rounded-xl bg-[#FFF1E8] hover:bg-[#F37021] text-[#C8430A] hover:text-white border border-[#F37021]/25 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <i className="fa-solid fa-shield-check text-[11px]" />
                  Trao trả
                </button>
                <button
                  type="button"
                  onClick={() => onContact(item)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 bg-[#0B4182] hover:bg-[#072C59] text-white"
                >
                  <i className="fa-solid fa-phone-volume text-[11px]" />
                  Liên hệ
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
