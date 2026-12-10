import React, { useState } from 'react';
import { getGasWebAppUrl, setGasWebAppUrl } from '../services/storageService';

interface GasSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const GasSyncModal: React.FC<GasSyncModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const [url, setUrl] = useState(getGasWebAppUrl());

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setGasWebAppUrl(url);
    onSaved();
    onClose();
  };

  const handleUseLocalFallback = () => {
    setUrl('');
    setGasWebAppUrl('');
    onSaved();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gas-sync-title"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <h2 id="gas-sync-title" className="text-sm sm:text-base font-bold text-[#0B132B] truncate">
            Cấu hình Đồng bộ Google Apps Script
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Dán URL <strong>Google Apps Script Web App</strong> (<code>.../exec</code>) để đồng bộ
            tài khoản và bảng tin trực tiếp lên Google Sheets của nhà trường. Khi để trống, hệ
            thống tự động sử dụng chế độ dự phòng <code>localStorage</code> trên trình duyệt.
          </p>

          <div>
            <label
              htmlFor="gas-url-input"
              className="block text-xs font-semibold text-[#0B132B] mb-1.5"
            >
              URL Google Apps Script Web App
            </label>
            <input
              id="gas-url-input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleUseLocalFallback}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Dùng chế độ localStorage
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0B4182] hover:bg-[#072C59] text-white text-xs font-semibold cursor-pointer"
              >
                Lưu cấu hình
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
