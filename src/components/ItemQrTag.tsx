import React from 'react';

interface ItemQrTagProps {
  itemId: string;
  size?: number;
}

/**
 * Tạo ma trận QR định danh trực quan (deterministic 9x9 matrix) từ mã Item ID
 * phục vụ gắn nhãn túi/phiếu lưu kho không dán đè lên bề mặt món đồ.
 */
export const ItemQrTag: React.FC<ItemQrTagProps> = ({ itemId, size = 48 }) => {
  const grid = 9;
  const cells: boolean[][] = Array.from({ length: grid }, () =>
    Array.from({ length: grid }, () => false)
  );

  // Corner finder patterns (top-left, top-right, bottom-left)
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
  for (let i = 0; i < itemId.length; i++) {
    hash ^= itemId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inFinder =
        (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
      if (inFinder) continue;
      hash ^= r * 31 + c * 17;
      hash = Math.imul(hash, 16777619);
      cells[r][c] = (Math.abs(hash) % 10) > 4;
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="rounded-md bg-white p-1 border border-slate-200 shrink-0"
      aria-label={`Mã QR định danh ${itemId}`}
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0B132B" />
          ) : null
        )
      )}
    </svg>
  );
};
