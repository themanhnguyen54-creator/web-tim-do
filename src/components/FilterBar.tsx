import React from 'react';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../types';

export interface FilterState {
  keyword: string;
  type: 'all' | 'lost' | 'found';
  category: string;
  location: string;
  status: 'all' | 'searching' | 'returned';
  highValueOnly?: boolean;
}

interface FilterBarProps {
  filters: FilterState;
  totalVisible: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

const QUICK_KEYWORDS = ['áo cam', 'thẻ học sinh', 'Casio', 'bình nước', 'balo'];

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  totalVisible,
  onChange,
  onReset,
}) => {
  const hasActiveFilter =
    Boolean(filters.keyword.trim()) ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.location !== 'all' ||
    filters.status !== 'searching' ||
    Boolean(filters.highValueOnly);

  return (
    <section
      aria-label="Tìm kiếm và lọc đồ thất lạc"
      className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4"
    >
      {/* Search + 4 Filters (Responsive Mobile -> Tablet -> Desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-2.5 sm:gap-3">
        {/* Keyword Search */}
        <div className="col-span-2 sm:col-span-4 lg:col-span-4 relative">
          <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="search"
            value={filters.keyword}
            onChange={(e) => onChange({ ...filters, keyword: e.target.value })}
            placeholder="Tìm theo tên đồ, đặc điểm, lớp, mã tin..."
            aria-label="Tìm theo từ khóa"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] focus:ring-2 focus:ring-[#0B4182]/15 outline-none text-sm transition-all"
          />
        </div>

        {/* Filter 1: Loại */}
        <div className="col-span-1 lg:col-span-2">
          <select
            aria-label="Lọc theo loại tin"
            value={filters.type}
            onChange={(e) =>
              onChange({ ...filters, type: e.target.value as FilterState['type'] })
            }
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-xs sm:text-sm font-medium text-[#0B132B] cursor-pointer"
          >
            <option value="all">Loại: Tất cả</option>
            <option value="lost">Báo mất</option>
            <option value="found">Nhặt được</option>
          </select>
        </div>

        {/* Filter 2: Phân loại */}
        <div className="col-span-1 lg:col-span-2">
          <select
            aria-label="Lọc theo phân loại"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-xs sm:text-sm font-medium text-[#0B132B] cursor-pointer"
          >
            <option value="all">Phân loại: Tất cả</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Filter 3: Khu vực */}
        <div className="col-span-1 lg:col-span-2">
          <select
            aria-label="Lọc theo khu vực"
            value={filters.location}
            onChange={(e) => onChange({ ...filters, location: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-xs sm:text-sm font-medium text-[#0B132B] cursor-pointer"
          >
            <option value="all">Khu vực: Tất cả</option>
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Filter 4: Trạng thái */}
        <div className="col-span-1 lg:col-span-2">
          <select
            aria-label="Lọc theo trạng thái"
            value={filters.status}
            onChange={(e) =>
              onChange({ ...filters, status: e.target.value as FilterState['status'] })
            }
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-xs sm:text-sm font-medium text-[#0B132B] cursor-pointer"
          >
            <option value="searching">Chưa trao trả</option>
            <option value="all">Trạng thái: Tất cả</option>
            <option value="returned">Đã trao trả</option>
          </select>
        </div>
      </div>

      {/* Quick Keyword Chips + Item Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">Tìm nhanh:</span>
          {QUICK_KEYWORDS.map((kw) => {
            const isActive = filters.keyword.trim().toLowerCase() === kw.toLowerCase();
            return (
              <button
                key={kw}
                type="button"
                onClick={() =>
                  onChange({
                    ...filters,
                    keyword: isActive ? '' : kw,
                  })
                }
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#F37021] text-white'
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                }`}
              >
                {kw}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                highValueOnly: !filters.highValueOnly,
              })
            }
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              filters.highValueOnly
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            <i className="fa-solid fa-gem text-[10px]" />
            Đồ giá trị cao
          </button>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold text-[#0B4182] hover:bg-[#0B4182]/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-xmark mr-1" />
              Xóa lọc
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm font-semibold text-slate-700 tabular-nums whitespace-nowrap">
          Hiển thị <span className="text-[#0B4182] font-bold">{totalVisible}</span> tin
        </p>
      </div>
    </section>
  );
};
