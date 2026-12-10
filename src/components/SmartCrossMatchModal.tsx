import React, { useEffect, useState } from 'react';
import { CrossMatchCandidate, LostFoundItem } from '../types';
import { formatViDateTime } from './PostCard';

interface SmartCrossMatchModalProps {
  targetItem: LostFoundItem | null;
  allItems: LostFoundItem[];
  onClose: () => void;
  onContactItem: (item: LostFoundItem) => void;
  onVerifyItem: (item: LostFoundItem) => void;
}

export const SmartCrossMatchModal: React.FC<SmartCrossMatchModalProps> = ({
  targetItem,
  allItems,
  onClose,
  onContactItem,
  onVerifyItem,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [matches, setMatches] = useState<
    Array<{ item: LostFoundItem; matchPercent: number; reason: string }>
  >([]);

  useEffect(() => {
    if (!targetItem) return;

    const oppositeCandidates = allItems.filter(
      (i) =>
        i.id !== targetItem.id &&
        i.status === 'searching' &&
        i.type !== targetItem.type
    );

    if (oppositeCandidates.length === 0) {
      setMatches([]);
      setError('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError('');
      setMatches([]);
      try {
        const resp = await fetch('/api/smart-cross-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetItem,
            candidates: oppositeCandidates,
          }),
        });
        const data = (await resp.json()) as {
          matches?: CrossMatchCandidate[];
          error?: string;
        };
        if (!resp.ok) {
          throw new Error(data.error || 'Không thể chạy ghép cặp thông minh AI.');
        }

        if (!cancelled) {
          const itemMap = new Map(oppositeCandidates.map((c) => [c.id, c]));
          const hydrated = (data.matches || [])
            .map((m) => {
              const found = itemMap.get(m.itemId);
              if (!found) return null;
              return {
                item: found,
                matchPercent: m.matchPercent,
                reason: m.reason,
              };
            })
            .filter(
              (x): x is { item: LostFoundItem; matchPercent: number; reason: string } =>
                Boolean(x)
            );
          setMatches(hydrated);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI ghép cặp.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [targetItem, allItems]);

  if (!targetItem) return null;

  const isLost = targetItem.type === 'lost';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-cross-match-title"
    >
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 fpt-hero-gradient text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80 truncate">
              AI Ghép cặp Tự động · {isLost ? 'BÁO MẤT → NHẶT ĐƯỢC' : 'NHẶT ĐƯỢC → BÁO MẤT'}
            </p>
            <h2 id="smart-cross-match-title" className="text-sm sm:text-base font-bold truncate">
              Đối chiếu tin khớp cho: {targetItem.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ ghép cặp AI"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/80 p-3.5 text-xs">
            <p className="font-bold text-[#0B132B]">
              Tin gốc #{targetItem.id} · {targetItem.location}
            </p>
            <p className="text-slate-600 mt-0.5 line-clamp-2">{targetItem.traits}</p>
          </div>

          {loading ? (
            <div className="py-10 text-center space-y-2.5">
              <i className="fa-solid fa-spinner fa-spin text-2xl text-[#0B4182]" />
              <p className="text-sm font-semibold text-[#0B132B]">
                Gemini AI đang quét các tin {isLost ? 'NHẶT ĐƯỢC' : 'BÁO MẤT'} chưa trao trả...
              </p>
              <p className="text-xs text-slate-500">
                Đang đối chiếu loại vật dụng, khu vực và đặc điểm mô tả.
              </p>
            </div>
          ) : error ? (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              <i className="fa-solid fa-circle-exclamation mr-1.5" />
              {error}
            </div>
          ) : matches.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
              <i className="fa-regular fa-compass text-2xl text-slate-400" />
              <p className="text-sm font-bold text-[#0B132B]">
                Chưa phát hiện tin đối ứng khớp ≥ 45%
              </p>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                Tin của bạn đã được ghim lên đầu bảng tin Chưa trao trả để các bạn khác dễ dàng tìm
                thấy và liên hệ.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#0B4182]">
                Tìm thấy {matches.length} tin đối ứng tiềm năng:
              </p>
              {matches.map(({ item, matchPercent, reason }) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-2.5 hover:border-[#0B4182]/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-bold">
                        <span
                          className={
                            item.type === 'found' ? 'text-[#008541]' : 'text-[#C8430A]'
                          }
                        >
                          {item.type === 'found' ? 'NHẶT ĐƯỢC' : 'BÁO MẤT'}
                        </span>
                        <span className="font-mono text-slate-500">#{item.id}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0B132B] mt-0.5">{item.title}</h3>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {item.location} · {formatViDateTime(item.occurredAt)}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums shrink-0 ${
                        matchPercent >= 70
                          ? 'bg-[#E8F8EF] text-[#008541]'
                          : 'bg-[#FFF1E8] text-[#C8430A]'
                      }`}
                    >
                      Khớp ~{matchPercent}%
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed bg-[#F5F7FA] rounded-xl p-2.5">
                    {reason}
                  </p>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onContactItem(item);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B132B] cursor-pointer whitespace-nowrap"
                    >
                      Xem &amp; Liên hệ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onVerifyItem(item);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#00A651] hover:bg-[#008541] text-white text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                    >
                      <i className="fa-solid fa-shield-check text-[11px]" />
                      Xác minh &amp; Trao trả
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
