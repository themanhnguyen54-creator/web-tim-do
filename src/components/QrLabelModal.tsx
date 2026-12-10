import React from 'react';
import { LostFoundItem } from '../types';
import { ItemQrTag } from './ItemQrTag';
import { formatViDateTime } from './PostCard';

interface QrLabelModalProps {
  item: LostFoundItem | null;
  onClose: () => void;
}

function buildQrSvgString(item: LostFoundItem): string {
  const grid = 9;
  const cells: boolean[][] = Array.from({ length: grid }, () =>
    Array.from({ length: grid }, () => false)
  );
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        cells[r0 + r][c0 + c] = r === 0 || r === 2 || c === 0 || c === 2 || (r === 1 && c === 1);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, grid - 3);
  drawFinder(grid - 3, 0);

  let hash = 2166136261;
  for (let i = 0; i < item.id.length; i++) {
    hash ^= item.id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inFinder =
        (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
      if (inFinder) continue;
      hash ^= r * 31 + c * 17;
      hash = Math.imul(hash, 16777619);
      cells[r][c] = Math.abs(hash) % 10 > 4;
    }
  }

  const rects = cells
    .flatMap((row, r) =>
      row.map((filled, c) =>
        filled
          ? `<rect x="${20 + c * 14}" y="${20 + r * 14}" width="14" height="14" fill="#0B132B" />`
          : ''
      )
    )
    .join('');

  const safeTitle = item.title.replace(/[<>&"]/g, '');
  const safeCabinet = (item.cabinetCode || 'Chưa nhập kho').replace(/[<>&"]/g, '');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="180" viewBox="0 0 420 180">
  <rect width="420" height="180" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="14" y="14" width="138" height="138" rx="10" fill="#F8FAFC" stroke="#E2E8F0"/>
  ${rects}
  <text x="170" y="38" font-family="sans-serif" font-size="12" font-weight="700" fill="#F37021">FPT SCHOOLS BẮC GIANG · LOST &amp; FOUND</text>
  <text x="170" y="66" font-family="monospace" font-size="20" font-weight="800" fill="#0B4182">#${item.id}</text>
  <text x="170" y="94" font-family="sans-serif" font-size="13" font-weight="700" fill="#0B132B">${safeTitle.slice(0, 32)}</text>
  <text x="170" y="120" font-family="sans-serif" font-size="12" fill="#475569">Khu vực: ${item.location}</text>
  <text x="170" y="142" font-family="sans-serif" font-size="12" fill="#008541">Lưu giữ: ${safeCabinet}</text>
</svg>`;
}

export const QrLabelModal: React.FC<QrLabelModalProps> = ({ item, onClose }) => {
  if (!item) return null;

  const handleDownloadSvg = () => {
    const svg = buildQrSvgString(item);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nhan-qr-${item.id}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-label-title"
    >
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-[#0B4182]">#{item.id}</p>
            <h2 id="qr-label-title" className="text-sm sm:text-base font-bold text-[#0B132B] truncate">
              Tem QR Định danh Túi Lưu Kho
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tem QR"
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-[#F5F7FA] p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
            <ItemQrTag itemId={item.id} size={104} />
            <div className="space-y-1 text-center sm:text-left min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F37021]">
                {item.isHighValue ? 'NIÊM PHONG GIÁ TRỊ CAO' : 'FPT Schools Bắc Giang'}
              </p>
              <p className="font-mono text-base font-extrabold text-[#0B4182]">{item.id}</p>
              <p className="text-sm font-bold text-[#0B132B] line-clamp-2">{item.title}</p>
              <p className="text-xs text-slate-600">{item.location}</p>
              {item.status === 'searching' && item.cabinetCode && (
                <p className="text-xs font-semibold text-[#008541]">{item.cabinetCode}</p>
              )}
              <p className="text-[11px] text-slate-500 tabular-nums">
                {formatViDateTime(item.occurredAt)}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Dán tem QR này lên túi đựng hoặc phiếu tiếp nhận tại Phòng Bảo vệ / VP Đoàn (không dán
            trực tiếp lên bề mặt vật dụng) để tránh nhầm lẫn các món đồ giống nhau.
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <i className="fa-solid fa-print" />
              In nhãn
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <i className="fa-solid fa-download" />
              Tải tem QR (.SVG)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
