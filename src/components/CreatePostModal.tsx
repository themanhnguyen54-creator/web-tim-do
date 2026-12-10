import React, { useEffect, useState } from 'react';
import {
  AnalyzedItemImage,
  CABINET_SLOTS,
  CAMPUS_LOCATIONS,
  CreateItemPayload,
  ITEM_CATEGORIES,
  ItemType,
  StudentSession,
} from '../types';
import { compressImageToBase64 } from '../utils/crypto';

interface CreatePostModalProps {
  isOpen: boolean;
  initialType: ItemType;
  session: StudentSession;
  onClose: () => void;
  onSubmit: (payload: CreateItemPayload) => Promise<void>;
}

function getDefaultDateTimeLocal(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  initialType,
  session,
  onClose,
  onSubmit,
}) => {
  const [postType, setPostType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [occurredAt, setOccurredAt] = useState(getDefaultDateTimeLocal());
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [traits, setTraits] = useState('');
  const [cabinetCode, setCabinetCode] = useState<string>(CABINET_SLOTS[0]);
  const [conditionNotes, setConditionNotes] = useState('');
  const [fullFinderDescription, setFullFinderDescription] = useState('');
  const [isHighValue, setIsHighValue] = useState(false);
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [aiAnalyzeNote, setAiAnalyzeNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPostType(initialType);
      setOccurredAt(getDefaultDateTimeLocal());
      setCabinetCode(
        initialType === 'found' ? CABINET_SLOTS[0] : 'Chưa nhập kho (Người đăng giữ)'
      );
      setIsHighValue(false);
      setAiAnalyzeNote('');
      setError('');
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  const runImageVisionAnalysis = async (imgSrc: string) => {
    if (!imgSrc.trim()) return;
    setError('');
    setAiAnalyzeNote('');
    setAnalyzingImage(true);
    try {
      const resp = await fetch('/api/analyze-item-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: imgSrc.trim(),
          postType,
        }),
      });
      const data = (await resp.json()) as Partial<AnalyzedItemImage> & { error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Không thể phân tích ảnh bằng AI.');
      }
      if (data.title && !title.trim()) setTitle(data.title);
      if (data.category) setCategory(data.category);
      if (data.publicTraits && !traits.trim()) setTraits(data.publicTraits);
      if (data.detailedDescription) {
        setFullFinderDescription((prev) =>
          prev.trim() ? prev : data.detailedDescription || ''
        );
      }
      if (data.conditionNotes && !conditionNotes.trim()) {
        setConditionNotes(data.conditionNotes);
      }
      if (data.isHighValue) {
        setIsHighValue(true);
        if (postType === 'found') {
          setCabinetCode('Phòng Bảo vệ · Kệ 03');
        }
      }
      setAiAnalyzeNote(
        data.isHighValue
          ? 'AI Thị giác nhận diện đây là ĐỒ GIÁ TRỊ CAO và đã tự bật chế độ bảo vệ nâng cao (ẩn ảnh trên bảng tin, ngưỡng đối chiếu ≥ 85%).'
          : 'AI Thị giác đã tự động trích xuất đặc điểm từ ảnh. Bạn hãy kiểm tra hoặc bổ sung thêm các chi tiết ẩn bên trong (nếu có).'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi phân tích ảnh AI.');
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setAiAnalyzeNote('');
    setCompressing(true);
    try {
      const compressedBase64 = await compressImageToBase64(file, 800, 0.7);
      setImageUrl(compressedBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xử lý ảnh tải lên.');
    } finally {
      setCompressing(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !traits.trim() || !occurredAt) {
      setError('Vui lòng nhập Tên vật dụng, Thời điểm và Mô tả đặc điểm.');
      return;
    }

    if (!fullFinderDescription.trim()) {
      setError(
        postType === 'found'
          ? 'Khi đăng tin Nhặt được đồ, vui lòng miêu tả đầy đủ toàn bộ chi tiết món đồ đang có để AI đối chiếu % khi trao trả.'
          : 'Khi đăng tin Báo mất đồ, vui lòng miêu tả đầy đủ chi tiết riêng tư của món đồ (ẩn khỏi bảng tin) để AI đối chiếu % khi có bạn nhặt được.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        type: postType,
        title: title.trim(),
        category,
        location,
        occurredAt,
        traits: traits.trim(),
        imageUrl: imageUrl.trim(),
        cabinetCode,
        conditionNotes: conditionNotes.trim(),
        fullFinderDescription: fullFinderDescription.trim() || traits.trim(),
        isHighValue,
      });
      setTitle('');
      setTraits('');
      setConditionNotes('');
      setFullFinderDescription('');
      setIsHighValue(false);
      setAiAnalyzeNote('');
      setImageUrl('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng tin. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-title"
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 max-h-[94dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="create-post-title" className="text-base sm:text-lg font-bold text-[#0B132B]">
              Đăng tin Tìm Đồ Thất Lạc
            </h2>
            <p className="text-xs text-slate-500">
              Miêu tả chi tiết giúp AI đối chiếu chính xác tỷ lệ % trùng khớp hai chiều khi trao trả.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ đăng tin"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Scrollable body */}
        <form onSubmit={handleFormSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* 2 Tabs: Báo mất | Nhặt được */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setPostType('lost');
                setCabinetCode('Chưa nhập kho (Người đăng giữ)');
              }}
              className={`py-2.5 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap ${
                postType === 'lost'
                  ? 'bg-[#F37021] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0B132B]'
              }`}
            >
              <i className="fa-solid fa-magnifying-glass" />
              Báo mất đồ
            </button>
            <button
              type="button"
              onClick={() => {
                setPostType('found');
                if (cabinetCode === 'Chưa nhập kho (Người đăng giữ)') {
                  setCabinetCode(CABINET_SLOTS[0]);
                }
              }}
              className={`py-2.5 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap ${
                postType === 'found'
                  ? 'bg-[#00A651] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0B132B]'
              }`}
            >
              <i className="fa-solid fa-hand-holding-heart" />
              Nhặt được đồ
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <i className="fa-solid fa-circle-exclamation shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tên vật dụng */}
          <div>
            <label
              htmlFor="post-item-title"
              className="block text-xs font-semibold text-[#0B132B] mb-1.5"
            >
              Tên vật dụng <span className="text-red-500">*</span>
            </label>
            <input
              id="post-item-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                postType === 'lost'
                  ? 'VD: Máy tính Casio fx-580VN X, Áo khoác cam FPT...'
                  : 'VD: Nhặt được bình nước xanh navy tại sân bóng...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm"
            />
          </div>

          {/* Phân loại, Khu vực, Thời điểm */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="post-category"
                className="block text-xs font-semibold text-[#0B132B] mb-1.5"
              >
                Phân loại <span className="text-red-500">*</span>
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm cursor-pointer"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-location"
                className="block text-xs font-semibold text-[#0B132B] mb-1.5"
              >
                Khu vực <span className="text-red-500">*</span>
              </label>
              <select
                id="post-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm cursor-pointer"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-time"
                className="block text-xs font-semibold text-[#0B132B] mb-1.5"
              >
                Thời điểm <span className="text-red-500">*</span>
              </label>
              <input
                id="post-time"
                type="datetime-local"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Phân loại mức độ giá trị & bảo mật */}
          <div className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5 bg-white">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0B132B] flex items-center gap-1.5">
                <i className="fa-solid fa-shield-halved text-[#F37021]" />
                Mức độ giá trị &amp; Bảo mật trao trả
              </span>
              {isHighValue && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                  Ngưỡng AI ≥ 85%
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsHighValue(false)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  !isHighValue
                    ? 'border-[#0B4182] bg-[#0B4182]/5'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-[#0B132B]">Đồ dùng thông thường</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Áo khoác, bình nước, máy tính… (AI khớp ≥ 70%)
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsHighValue(true);
                  if (postType === 'found') {
                    setCabinetCode('Phòng Bảo vệ · Kệ 03');
                  }
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isHighValue
                    ? 'border-[#F37021] bg-[#FFF7ED]'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-[#C8430A]">Đồ quý giá / Giá trị cao</p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Điện thoại, laptop, ví tiền, đồng hồ… (Ẩn ảnh &amp; AI ≥ 85%)
                </p>
              </button>
            </div>
            {isHighValue && (
              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
                Chế độ bảo vệ cao: Ảnh thật sẽ được ẩn trên bảng tin, không tự trao tay cá nhân và
                bắt buộc bàn giao tại Phòng Bảo vệ / Công tác học sinh kèm người chứng kiến.
              </p>
            )}
          </div>

          {/* Mô tả hiển thị công khai */}
          <div>
            <label
              htmlFor="post-traits"
              className="block text-xs font-semibold text-[#0B132B] mb-1.5"
            >
              Thông tin hiển thị công khai trên bảng tin <span className="text-red-500">*</span>
            </label>
            <textarea
              id="post-traits"
              rows={2}
              required
              value={traits}
              onChange={(e) => setTraits(e.target.value)}
              placeholder={
                postType === 'found'
                  ? 'Ghi tên loại đồ & khu vực nhặt được (không ghi hết chi tiết bí mật ở đây để tránh nhận nhầm)...'
                  : 'Ghi tên loại đồ, màu sắc & khu vực làm rơi (giữ lại các chi tiết bí mật ở ô bên dưới)...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm resize-y"
            />
          </div>

          {/* Miêu tả đầy đủ hiện trạng đồ đang có (dùng cho AI đối chiếu %) */}
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/80 p-3.5 space-y-3">
            <p className="text-xs font-bold text-[#0B4182] flex items-center gap-1.5">
              <i className="fa-solid fa-wand-magic-sparkles text-[#F37021]" />
              Miêu tả đầy đủ hiện trạng món đồ (ẩn khỏi bảng tin để AI đối chiếu %)
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {postType === 'found'
                  ? 'Miêu tả hết những gì món đồ nhặt được đang có ở hiện tại '
                  : 'Miêu tả chi tiết riêng tư của món đồ bạn làm mất '}
                <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={fullFinderDescription}
                onChange={(e) => setFullFinderDescription(e.target.value)}
                placeholder={
                  postType === 'found'
                    ? 'VD: Áo size M, cổ áo có ghi tên Minh Đức, khóa kéo màu đen, trong túi trái có 1 chun buộc tóc màu xanh và 1 vé xe...'
                    : 'VD: Máy Casio fx-580VN X mặt sau dán sticker mèo nhỏ, nắp trượt hơi xước góc phải, có khắc chữ MĐ ở pin...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:border-[#0B4182] text-xs outline-none resize-y"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                {postType === 'found'
                  ? 'Khi chủ nhân đến nhận viết lại mô tả món đồ, AI sẽ so sánh với đoạn mô tả kín này để tính chính xác tỷ lệ % trùng khớp.'
                  : 'Khi có bạn nhặt được món đồ và nhập mô tả hiện trạng để trả lại, AI sẽ đối chiếu % trùng khớp với mô tả kín này.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tủ / vị trí lưu giữ
                </label>
                <select
                  value={cabinetCode}
                  onChange={(e) => setCabinetCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none"
                >
                  {CABINET_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Hiện trạng ban đầu
                </label>
                <input
                  type="text"
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                  placeholder="VD: Nguyên vẹn, có vết xước góc dưới..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none"
                />
              </div>
            </div>
          </div>

          {/* Ảnh (Upload nén Canvas <= 800px JPEG 0.7 hoặc URL) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0B132B]">
                Ảnh minh họa (tự động nén tối đa 800px)
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    imageMode === 'upload'
                      ? 'bg-white text-[#0B4182] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Tải ảnh lên
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    imageMode === 'url'
                      ? 'bg-white text-[#0B4182] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Dán URL ảnh
                </button>
              </div>
            </div>

            {imageMode === 'upload' ? (
              <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FA] hover:bg-slate-100/80 transition-colors cursor-pointer text-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {compressing ? (
                  <span className="text-xs font-medium text-[#0B4182]">
                    <i className="fa-solid fa-spinner fa-spin mr-1.5" />
                    Đang nén ảnh (JPEG 0.7)...
                  </span>
                ) : (
                  <>
                    <i className="fa-solid fa-cloud-arrow-up text-lg text-[#0B4182]" />
                    <span className="text-xs font-medium text-slate-700">
                      Chọn ảnh từ máy hoặc chụp trực tiếp
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Nén tự động Canvas rộng tối đa 800px · JPEG 0.7
                    </span>
                  </>
                )}
              </label>
            ) : (
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/anh-vat-dung.jpg"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm"
              />
            )}

            {imageUrl && (
              <div className="space-y-2.5">
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-h-44 flex items-center justify-center">
                  <img
                    src={imageUrl}
                    alt="Xem trước ảnh vật dụng"
                    referrerPolicy="no-referrer"
                    className="max-h-44 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setAiAnalyzeNote('');
                    }}
                    aria-label="Xóa ảnh đã chọn"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center text-xs cursor-pointer"
                  >
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0B4182]/5 border border-[#0B4182]/20 px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-[#0B132B]">
                    Dùng Gemini Vision nhận diện vật dụng &amp; tự điền mô tả đối chiếu %:
                  </span>
                  <button
                    type="button"
                    disabled={analyzingImage}
                    onClick={() => void runImageVisionAnalysis(imageUrl)}
                    className="px-3 py-1.5 rounded-lg bg-[#0B4182] hover:bg-[#072C59] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {analyzingImage ? (
                      <>
                        <i className="fa-solid fa-spinner fa-spin" />
                        AI đang đọc ảnh...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-wand-magic-sparkles" />
                        AI Nhận diện ảnh &amp; Tự điền
                      </>
                    )}
                  </button>
                </div>

                {aiAnalyzeNote && (
                  <div className="p-2.5 rounded-xl bg-[#E8F8EF] border border-[#00A651]/30 text-[#008541] text-[11px] font-medium flex items-start gap-2">
                    <i className="fa-solid fa-circle-check mt-0.5 shrink-0" />
                    <span>{aiAnalyzeNote}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Thông tin người đăng tự điền từ tài khoản (chỉ đọc) */}
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200/80 p-3.5">
            <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
              <i className="fa-solid fa-user-check text-[#00A651]" />
              Thông tin người đăng (tự điền từ tài khoản · chỉ đọc)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">Họ tên</span>
                <input
                  type="text"
                  readOnly
                  value={session.fullName}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-200/60 text-slate-700 font-medium border border-slate-200 cursor-not-allowed"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  {session.accountType === 'guest' ? 'Vai trò khách' : 'Lớp'}
                </span>
                <input
                  type="text"
                  readOnly
                  value={session.className}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-200/60 text-slate-700 font-medium border border-slate-200 cursor-not-allowed"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  {session.accountType === 'guest' ? 'Mã khách' : 'Mã HS'}
                </span>
                <input
                  type="text"
                  readOnly
                  value={session.studentId}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-200/60 text-slate-700 font-mono font-medium border border-slate-200 cursor-not-allowed"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">SĐT / Zalo</span>
                <input
                  type="text"
                  readOnly
                  value={session.phone}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-200/60 text-slate-700 tabular-nums font-medium border border-slate-200 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className={`flex-1 sm:flex-none justify-center px-5 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                postType === 'lost'
                  ? 'bg-[#F37021] hover:bg-[#D95D14]'
                  : 'bg-[#00A651] hover:bg-[#008541]'
              }`}
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" />
                  Đang đăng...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-paper-plane" />
                  Đăng tin ngay
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
