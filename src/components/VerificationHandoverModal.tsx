import React, { useEffect, useState } from 'react';
import { HandoverRecord, LostFoundItem, StudentSession } from '../types';
import { ItemQrTag } from './ItemQrTag';

interface VerificationHandoverModalProps {
  item: LostFoundItem | null;
  session: StudentSession;
  onClose: () => void;
  onCompleted: (record: HandoverRecord) => void;
}

function generateOtpCode(): string {
  return `FPT-${Math.floor(1000 + Math.random() * 9000)}`;
}

export const VerificationHandoverModal: React.FC<VerificationHandoverModalProps> = ({
  item,
  session,
  onClose,
  onCompleted,
}) => {
  const [claimantDescription, setClaimantDescription] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [matchResult, setMatchResult] = useState<{
    matchPercent: number;
    verdict: string;
    matchedDetails: string[];
    missingOrMismatchDetails: string[];
    reason: string;
  } | null>(null);

  const [issuerName, setIssuerName] = useState('');
  const [conditionAtHandover, setConditionAtHandover] = useState('');
  const [ownershipProof, setOwnershipProof] = useState('');
  const [witnessName, setWitnessName] = useState('');
  const [otpCode, setOtpCode] = useState(generateOtpCode);
  const [confirmedCheck1, setConfirmedCheck1] = useState(false);
  const [confirmedCheck2, setConfirmedCheck2] = useState(false);
  const [confirmedCheck3, setConfirmedCheck3] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (item) {
      setClaimantDescription('');
      setAiError('');
      setMatchResult(null);
      setIssuerName(
        item.type === 'lost'
          ? `${session.fullName} (${session.className || session.studentId})`
          : `${item.authorName} / Ban Quản lý FPT Schools`
      );
      setConditionAtHandover(item.conditionNotes || 'Nguyên vẹn theo mô tả lúc tiếp nhận.');
      setOwnershipProof('');
      setWitnessName('');
      setOtpCode(generateOtpCode());
      setConfirmedCheck1(false);
      setConfirmedCheck2(false);
      setConfirmedCheck3(false);
      setSubmitError('');
    }
  }, [item, session]);

  if (!item) return null;

  const isLostPost = item.type === 'lost';
  const isHighValue = Boolean(item.isHighValue);
  const requiredPercent = isHighValue ? 85 : 70;
  const cabinetLabel = item.cabinetCode || 'Chưa nhập kho (Người đăng giữ)';
  const matchPercent = matchResult ? matchResult.matchPercent : 0;
  const isEnoughPercent = matchPercent >= requiredPercent;
  const highValueReady =
    !isHighValue ||
    (ownershipProof.trim().length > 0 && witnessName.trim().length > 0 && confirmedCheck3);
  const canHandover =
    isEnoughPercent &&
    confirmedCheck1 &&
    confirmedCheck2 &&
    highValueReady &&
    issuerName.trim().length > 0;

  // Receiver & Giver roles adapt automatically to both directions ("nhận đồ" & "ngược lại")
  const receiverInfo = isLostPost
    ? {
        id: item.authorId,
        name: item.authorName,
        className: item.authorClass,
        phone: item.authorPhone,
      }
    : {
        id: session.studentId,
        name: session.fullName,
        className: session.className,
        phone: session.phone,
      };

  const handleRunAiMatch = async () => {
    const clean = claimantDescription.trim();
    if (!clean) {
      setAiError('Vui lòng viết mô tả chi tiết món đồ trước khi đối chiếu.');
      return;
    }

    setAiError('');
    setAiLoading(true);
    try {
      const response = await fetch('/api/verify-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemTitle: item.title,
          itemType: item.type,
          isHighValue,
          finderDescription: item.fullFinderDescription || item.traits,
          claimantDescription: clean,
          locationHint: `${item.location} (${item.occurredAt})`,
        }),
      });

      const data = (await response.json()) as {
        matchPercent?: number;
        verdict?: string;
        matchedDetails?: string[];
        missingOrMismatchDetails?: string[];
        reason?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Không thể đối chiếu AI lúc này.');
      }

      setMatchResult({
        matchPercent: Number(data.matchPercent) || 0,
        verdict: data.verdict || 'LOW_MATCH',
        matchedDetails: Array.isArray(data.matchedDetails) ? data.matchedDetails : [],
        missingOrMismatchDetails: Array.isArray(data.missingOrMismatchDetails)
          ? data.missingOrMismatchDetails
          : [],
        reason: data.reason || 'Đã hoàn tất đối chiếu tỷ lệ trùng khớp.',
      });
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI đối chiếu.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitHandover = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!matchResult) {
      setSubmitError('Vui lòng bấm "AI Đối chiếu độ trùng khớp (%)" trước khi trao trả.');
      return;
    }

    if (!isEnoughPercent) {
      setSubmitError(
        `Tỷ lệ trùng khớp hiện tại là ${matchPercent}% (chưa đạt ngưỡng tối thiểu ${requiredPercent}% để trao trả). Vui lòng bổ sung chi tiết đúng của món đồ và đối chiếu lại.`
      );
      return;
    }

    if (!confirmedCheck1 || !confirmedCheck2) {
      setSubmitError('Vui lòng xác nhận đủ các mục kiểm tra trước khi xuất biên nhận.');
      return;
    }

    if (isHighValue && (!ownershipProof.trim() || !witnessName.trim() || !confirmedCheck3)) {
      setSubmitError(
        'Với ĐỒ GIÁ TRỊ CAO, vui lòng nhập Bằng chứng sở hữu thực tế, Tên Cán bộ/GV chứng kiến và tích xác nhận bàn giao 3 bên tại điểm trực.'
      );
      return;
    }

    const record: HandoverRecord = {
      id: `BN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      itemId: item.id,
      itemTitle: item.title,
      direction: isLostPost ? 'lost_to_owner' : 'found_to_owner',
      cabinetCode: cabinetLabel,
      claimantId: receiverInfo.id,
      claimantName: receiverInfo.name,
      claimantClass: receiverInfo.className,
      claimantPhone: receiverInfo.phone,
      issuerId: isLostPost ? session.studentId : item.authorId,
      issuerName: issuerName.trim(),
      handoverAt: new Date().toISOString(),
      matchPercent: matchResult.matchPercent,
      verdict: matchResult.verdict,
      claimantDescription: claimantDescription.trim(),
      matchedDetails: matchResult.matchedDetails,
      aiReason: matchResult.reason,
      conditionAtHandover: conditionAtHandover.trim(),
      otpCode,
      isHighValue,
      ownershipProof: isHighValue ? ownershipProof.trim() : undefined,
      witnessName: isHighValue ? witnessName.trim() : undefined,
    };

    onCompleted(record);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B132B]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-handover-title"
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 max-h-[94dvh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 bg-[#F5F7FA] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ItemQrTag itemId={item.id} size={46} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`font-bold ${isLostPost ? 'text-[#C8430A]' : 'text-[#008541]'}`}
                >
                  {isLostPost ? 'TRẢ ĐỒ CHO NGƯỜI BÁO MẤT' : 'NHẬN ĐỒ TỪ NGƯỜI NHẶT ĐƯỢC'}
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono font-bold text-[#0B4182]">{item.id}</span>
                {isHighValue && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                    GIÁ TRỊ CAO · ≥ 85%
                  </span>
                )}
              </div>
              <h2
                id="verify-handover-title"
                className="text-base sm:text-lg font-bold text-[#0B132B] truncate"
              >
                Xác minh và Trao trả: {item.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xác minh"
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Percentage Match Meter */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-slate-100 space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">
              Tỷ lệ trùng khớp thông tin do AI đối chiếu (Ngưỡng ≥ {requiredPercent}%)
            </span>
            <span
              className={`text-base sm:text-lg font-extrabold tabular-nums whitespace-nowrap ${
                matchResult === null
                  ? 'text-slate-400'
                  : matchPercent >= requiredPercent
                    ? 'text-[#00A651]'
                    : matchPercent >= 45
                      ? 'text-[#F37021]'
                      : 'text-red-600'
              }`}
            >
              {matchResult === null ? 'Chưa đối chiếu' : `${matchPercent}% trùng khớp`}
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                matchPercent >= requiredPercent
                  ? 'bg-[#00A651]'
                  : matchPercent >= 45
                    ? 'bg-[#F37021]'
                    : 'bg-red-500'
              }`}
              style={{ width: `${matchResult ? Math.max(matchPercent, 3) : 0}%` }}
            />
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmitHandover} className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5">
          {/* 1. Viết mô tả đối chiếu */}
          <section className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B132B] flex items-center gap-2">
                <i className="fa-solid fa-pen-to-square text-[#F37021]" />
                {isLostPost
                  ? 'Người nhặt được viết mô tả món đồ vừa tìm thấy'
                  : 'Người nhận viết mô tả món đồ của mình'}
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                Người nhận lại đồ: {receiverInfo.name} ({receiverInfo.id})
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {isLostPost
                ? 'Hãy viết rõ hiện trạng món đồ bạn đang giữ (màu sắc, kích thước, tên ghi bên trong, vết xước, phụ kiện...). AI sẽ đối chiếu với tin báo mất của chủ nhân để xác nhận trùng khớp trước khi trao trả.'
                : 'Hãy viết đầy đủ những đặc điểm món đồ bạn nhớ (màu sắc, kích thước, nhãn tên bên trong, vết xước, sticker, đồ vật bên trong túi hoặc phụ kiện đi kèm). AI sẽ đối chiếu với mô tả hiện trạng của người nhặt để tính % trùng khớp.'}
            </p>

            <textarea
              rows={3}
              required
              value={claimantDescription}
              onChange={(e) => setClaimantDescription(e.target.value)}
              placeholder="VD: Áo khoác cam FPT size M, bên trong cổ áo có viết tên Minh Đức bằng bút đen, trong túi trái có 1 chun buộc tóc màu xanh..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] focus:bg-white focus:border-[#0B4182] outline-none text-sm resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[11px] text-slate-500">
                Ngưỡng trao trả an toàn:{' '}
                <strong>
                  ≥ {requiredPercent}% {isHighValue ? '(Đồ giá trị cao)' : ''}
                </strong>
              </span>
              <button
                type="button"
                disabled={aiLoading || !claimantDescription.trim()}
                onClick={() => void handleRunAiMatch()}
                className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-[#0B4182] hover:bg-[#072C59] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {aiLoading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" />
                    AI đang đối chiếu %...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-wand-magic-sparkles" />
                    AI Đối chiếu độ trùng khớp (%)
                  </>
                )}
              </button>
            </div>

            {aiError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <i className="fa-solid fa-circle-exclamation mr-1.5" />
                {aiError}
              </div>
            )}

            {matchResult && (
              <div
                className={`rounded-2xl border p-4 space-y-2.5 text-xs ${
                  matchPercent >= requiredPercent
                    ? 'bg-[#E8F8EF] border-[#00A651]/30 text-[#0B132B]'
                    : matchPercent >= 45
                      ? 'bg-amber-50 border-amber-200 text-[#0B132B]'
                      : 'bg-red-50 border-red-200 text-[#0B132B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">
                    {matchPercent >= requiredPercent
                      ? 'Trùng khớp cao · Đủ điều kiện trao trả'
                      : matchPercent >= 45
                        ? 'Khớp một phần · Cần bổ sung thêm chi tiết'
                        : 'Tỷ lệ khớp thấp · Chưa đủ cơ sở trao trả'}
                  </span>
                  <span className="font-mono text-base font-extrabold tabular-nums">
                    {matchPercent}%
                  </span>
                </div>

                <p className="text-slate-700 leading-relaxed">{matchResult.reason}</p>

                {matchResult.matchedDetails.length > 0 && (
                  <div>
                    <p className="font-bold text-[#008541] mb-1">Chi tiết trùng khớp:</p>
                    <ul className="space-y-0.5 text-slate-700">
                      {matchResult.matchedDetails.map((d, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <i className="fa-solid fa-check text-[#00A651] mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {matchResult.missingOrMismatchDetails.length > 0 && (
                  <div>
                    <p className="font-bold text-slate-700 mb-1">
                      Điểm còn thiếu / chưa khớp:
                    </p>
                    <ul className="space-y-0.5 text-slate-600">
                      {matchResult.missingOrMismatchDetails.map((d, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <i className="fa-solid fa-circle-info text-slate-500 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Đồng kiểm trực tiếp & Biên nhận trao trả */}
          <section className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#0B132B] flex items-center gap-2">
              <i className="fa-solid fa-handshake text-[#00A651]" />
              Kiểm tra hiện trạng &amp; Xuất biên nhận trao trả
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center rounded-xl bg-[#F5F7FA] p-3">
              {item.imageUrl && (
                <div className="sm:col-span-4 relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-all duration-300 ${
                      (!isLostPost || isHighValue) && !isEnoughPercent ? 'blur-md scale-105' : ''
                    }`}
                  />
                  {(!isLostPost || isHighValue) && !isEnoughPercent && (
                    <div className="absolute inset-0 bg-[#0B132B]/55 flex flex-col items-center justify-center p-2 text-center text-white">
                      <i className="fa-solid fa-lock text-sm mb-1 text-[#F37021]" />
                      <span className="text-[10px] font-semibold leading-tight">
                        Mở khóa ảnh đồng kiểm khi đạt ≥ {requiredPercent}%
                      </span>
                    </div>
                  )}
                </div>
              )}
              <div className="sm:col-span-8 space-y-1 text-xs">
                <p className="font-bold text-[#0B132B]">
                  Hiện trạng ban đầu: {item.conditionNotes || 'Nguyên vẹn'}
                </p>
                <p className="text-slate-600">
                  Vị trí lưu giữ: <span className="font-semibold">{cabinetLabel}</span>
                </p>
                <p className="text-slate-600">
                  Mã OTP/QR biên nhận:{' '}
                  <span className="font-mono font-bold text-[#0B4182] bg-white px-2 py-0.5 rounded border border-slate-200">
                    {otpCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(generateOtpCode())}
                    className="ml-2 text-[#F37021] hover:underline cursor-pointer font-medium"
                  >
                    Đổi mã
                  </button>
                </p>
              </div>
            </div>

            {session.accountType === 'guest' && (
              <div className="rounded-xl border border-[#00A651]/30 bg-[#E8F8EF]/70 p-3 text-xs text-slate-700 flex items-start gap-2.5">
                <i className="fa-solid fa-id-badge text-[#008541] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-[#0B132B]">
                    Lưu ý dành cho Tài khoản Khách ({session.studentId} · {session.guestRelation})
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    Khi nhận lại đồ tại Phòng Bảo vệ cổng chính, khách vui lòng xuất trình CCCD hoặc
                    giấy tờ tùy thân khớp SĐT <strong className="tabular-nums">{session.phone}</strong>
                    {session.guestIdCard ? ` (4 số cuối ${session.guestIdCard})` : ''}.
                  </p>
                </div>
              </div>
            )}

            {isHighValue && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3.5 space-y-3">
                <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <i className="fa-solid fa-building-shield text-[#F37021]" />
                  Xác thực bắt buộc cho Đồ giá trị cao (Kiểm chứng sở hữu &amp; Cán bộ chứng kiến)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Bằng chứng sở hữu thực tế <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required={isHighValue}
                      value={ownershipProof}
                      onChange={(e) => setOwnershipProof(e.target.value)}
                      placeholder="VD: Mở khóa PIN/Face ID trực tiếp, khớp Thẻ HS..."
                      className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Cán bộ / Giáo viên chứng kiến <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required={isHighValue}
                      value={witnessName}
                      onChange={(e) => setWitnessName(e.target.value)}
                      placeholder="VD: Thầy Hùng (Phòng Bảo vệ) / Cô Hà (VP Đoàn)"
                      className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-700">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedCheck1}
                  onChange={(e) => setConfirmedCheck1(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#00A651]"
                />
                <span>
                  Đã đối chiếu đúng mã món đồ <strong>{item.id}</strong> và xác nhận người nhận
                  lại đồ ({receiverInfo.name} · {receiverInfo.id}).
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedCheck2}
                  onChange={(e) => setConfirmedCheck2(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#00A651]"
                />
                <span>
                  Hai bên đã kiểm tra trực tiếp tình trạng món đồ thực tế và đồng ý hoàn tất trao
                  trả (sau khi trao trả, thông tin chi tiết món đồ sẽ được ẩn khỏi bảng tin).
                </span>
              </label>
              {isHighValue && (
                <label className="flex items-start gap-2.5 cursor-pointer text-amber-950 font-medium">
                  <input
                    type="checkbox"
                    checked={confirmedCheck3}
                    onChange={(e) => setConfirmedCheck3(e.target.checked)}
                    className="mt-0.5 rounded border-amber-400 text-[#F37021]"
                  />
                  <span>
                    Xác nhận bàn giao 3 bên trực tiếp tại điểm trực có camera (Phòng Bảo vệ / Phòng
                    Công tác học sinh) và đã kiểm tra chứng cứ sở hữu thực tế.
                  </span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isLostPost ? 'Người nhặt trao trả đồ' : 'Người giao / xác nhận bàn giao'}
                </label>
                <input
                  type="text"
                  required
                  value={issuerName}
                  onChange={(e) => setIssuerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F5F7FA] text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tình trạng ghi nhận lúc trao trả
                </label>
                <input
                  type="text"
                  required
                  value={conditionAtHandover}
                  onChange={(e) => setConditionAtHandover(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F5F7FA] text-xs outline-none"
                />
              </div>
            </div>
          </section>

          {submitError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              <i className="fa-solid fa-circle-exclamation mr-1.5" />
              {submitError}
            </div>
          )}

          {/* Footer Submit */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Hoàn tất sẽ chuyển trạng thái ĐÃ TRAO TRẢ và tự động ẩn tin khỏi bảng tin mặc định.
            </p>
            <div className="w-full sm:w-auto flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                className={`flex-1 sm:flex-none justify-center px-4 sm:px-5 py-2.5 rounded-xl text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                  canHandover
                    ? 'bg-[#00A651] hover:bg-[#008541]'
                    : 'bg-slate-400 hover:bg-slate-500'
                }`}
              >
                <i className="fa-solid fa-file-signature" />
                Xác nhận Trao trả &amp; Lưu biên nhận
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
