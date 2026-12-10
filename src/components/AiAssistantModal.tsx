import React, { useState } from 'react';
import { LostFoundItem } from '../types';

interface AiMessage {
  role: 'user' | 'assistant';
  text: string;
  matchedItems?: LostFoundItem[];
  suggestedKeywords?: string[];
}

interface AiAssistantModalProps {
  isOpen: boolean;
  items: LostFoundItem[];
  onClose: () => void;
  onSelectMatchedItem: (item: LostFoundItem) => void;
  onApplySearchKeyword: (keyword: string) => void;
}

const STARTER_QUESTIONS = [
  'Mình bị rơi áo khoác cam FPT ở sân bóng, có ai nhặt được chưa?',
  'Có tin nào nhặt được thẻ học sinh ở căng tin hôm nay không?',
  'Mình mất máy tính Casio fx-580VN X thì cần kiểm tra những gì?',
];

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  items,
  onClose,
  onSelectMatchedItem,
  onApplySearchKeyword,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      role: 'assistant',
      text: 'Xin chào! Mình là Trợ lý AI Tìm Đồ Thất Lạc của FPT Schools Bắc Giang. Hãy mô tả món đồ bạn bị mất hoặc nhặt được (kèm khu vực, đặc điểm riêng), mình sẽ đối chiếu ngay với bảng tin hiện tại.',
    },
  ]);

  if (!isOpen) return null;

  const sendQuery = async (queryText: string) => {
    const clean = queryText.trim();
    if (!clean || loading) return;

    setError('');
    const userMsg: AiMessage = { role: 'user', text: clean };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: clean,
          items: items.map((i) => ({
            id: i.id,
            type: i.type,
            title: i.title,
            category: i.category,
            location: i.location,
            occurredAt: i.occurredAt,
            traits: i.status === 'returned' ? 'Đã trao trả · Ẩn chi tiết bảo mật' : i.traits,
            status: i.status,
            isHighValue: Boolean(i.isHighValue),
            authorName: i.status === 'returned' ? 'Đã ẩn' : i.authorName,
            authorClass: i.status === 'returned' ? '' : i.authorClass,
          })),
          history: nextMessages.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        matchedItemIds?: string[];
        suggestedSearchKeywords?: string[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Trợ lý AI đang bận, vui lòng thử lại sau.');
      }

      const matchedIds = new Set(data.matchedItemIds || []);
      const matchedItems = items.filter((item) => matchedIds.has(item.id));

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || 'Mình đã kiểm tra xong bảng tin.',
          matchedItems,
          suggestedKeywords: data.suggestedSearchKeywords || [],
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối tới Trợ lý AI lúc này.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuery(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0B132B]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-assistant-title"
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 h-[92dvh] sm:h-[85dvh] max-h-[700px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 fpt-hero-gradient text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <i className="fa-solid fa-robot text-base sm:text-lg" />
            </div>
            <div className="min-w-0">
              <h2 id="ai-assistant-title" className="text-sm sm:text-base font-bold truncate">
                Trợ lý AI Tìm Đồ · FPT Schools Bắc Giang
              </h2>
              <p className="text-[11px] sm:text-xs text-white/80 truncate">
                Đối chiếu thông minh theo đặc điểm nhận dạng &amp; khu vực
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trợ lý AI"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 bg-[#F5F7FA]">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[88%] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0B4182] text-white'
                    : 'bg-white border border-slate-200 text-[#0B132B] shadow-xs'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {/* Matched items */}
                {msg.matchedItems && msg.matchedItems.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs font-bold text-[#0B4182]">
                      Tin gợi ý khớp trên bảng tin:
                    </p>
                    {msg.matchedItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectMatchedItem(item);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-[#F5F7FA] hover:bg-slate-100 border border-slate-200/80 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0B132B] truncate">
                            {item.type === 'lost' ? '[BÁO MẤT]' : '[NHẶT ĐƯỢC]'} {item.title}
                          </p>
                          <p className="text-[11px] text-slate-600 truncate">
                            {item.location} ·{' '}
                            {item.status === 'returned'
                              ? 'Đã trao trả · Thông tin đã ẩn bảo mật'
                              : item.traits}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#F37021] shrink-0 whitespace-nowrap">
                          Xem &amp; Liên hệ
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Suggested search chips */}
                {msg.suggestedKeywords && msg.suggestedKeywords.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">Lọc nhanh:</span>
                    {msg.suggestedKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => {
                          onApplySearchKeyword(kw);
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#FFF1E8] hover:bg-[#F37021] text-[#C8430A] hover:text-white text-xs font-medium transition-colors cursor-pointer"
                      >
                        {kw}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs font-medium text-slate-600 flex items-center gap-2 shadow-xs">
                <i className="fa-solid fa-spinner fa-spin text-[#F37021]" />
                Trợ lý AI đang rà soát bảng tin...
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <i className="fa-solid fa-circle-exclamation shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Starter questions + Input */}
        <div className="p-3 sm:p-4 bg-white border-t border-slate-200 space-y-2.5 sm:space-y-3 shrink-0">
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendQuery(q)}
                  className="text-left px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Mô tả món đồ, màu sắc, khu vực hoặc đặt câu hỏi..."
              disabled={loading}
              className="flex-1 min-w-0 px-3.5 sm:px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#F37021] hover:bg-[#D95D14] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 whitespace-nowrap"
            >
              <i className="fa-solid fa-paper-plane" />
              Gửi
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
