import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;

interface BoardItemSummary {
  id: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  location: string;
  occurredAt: string;
  traits: string;
  status: 'searching' | 'returned';
  isHighValue?: boolean;
  authorName: string;
  authorClass: string;
}

interface AssistantRequestBody {
  query?: string;
  items?: BoardItemSummary[];
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai-assistant', async (req, res) => {
    try {
      if (!aiClient) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa trong phần Secrets của AI Studio.',
        });
        return;
      }

      const body = req.body as AssistantRequestBody;
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      if (!query) {
        res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc mô tả món đồ cần tìm.' });
        return;
      }

      const items = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
      const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

      const compactCatalog = items.map((item) => ({
        id: item.id,
        loai: item.type === 'lost' ? 'BÁO MẤT' : 'NHẶT ĐƯỢC',
        ten: item.title,
        phanLoai: item.category,
        khuVuc: item.location,
        thoiDiem: item.occurredAt,
        dacDiemRieng: item.traits,
        trangThai: item.status === 'returned' ? 'ĐÃ TRAO TRẢ' : 'ĐANG TÌM',
        giaTriCao: item.isHighValue ? 'ĐỒ GIÁ TRỊ CAO (ẨN ẢNH · BÀN GIAO TẠI PHÒNG BẢO VỆ)' : 'Thường',
        nguoiDang: `${item.authorName} (${item.authorClass})`,
      }));

      const historyText = history
        .map((m) => `${m.role === 'user' ? 'Học sinh' : 'Trợ lý AI'}: ${m.text}`)
        .join('\n');

      const prompt = `
Lịch sử hội thoại gần đây:
${historyText || '(Chưa có)'}

Danh sách tin đang có trên Cổng Tìm Đồ Thất Lạc FPT Schools Bắc Giang:
${JSON.stringify(compactCatalog, null, 2)}

Câu hỏi / yêu cầu mới của học sinh:
"${query}"
`.trim();

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là Trợ lý AI chính thức của "Cổng Tìm Đồ Thất Lạc – FPT Schools Bắc Giang | Lost & Found AI 2026". ' +
            'Hãy trả lời bằng tiếng Việt tự nhiên, thân thiện, ngắn gọn và hữu ích cho học sinh/giáo viên FPT Schools Bắc Giang. ' +
            'Nhiệm vụ của bạn: ' +
            '1) Đối chiếu mô tả của học sinh với danh sách tin hiện có (đặc biệt chú ý tin có trạng thái ĐANG TÌM và khớp loại ngược lại — ví dụ người dùng mất đồ thì ưu tiên tìm tin NHẶT ĐƯỢC, và ngược lại). ' +
            '2) Chỉ đưa vào matchedItemIds những ID thực sự có liên quan hợp lý từ danh sách được cung cấp, không tự bịa ID. ' +
            '3) Nhắc người dùng kiểm tra kỹ "đặc điểm nhận dạng riêng" (size, nhãn tên, sticker, vết xước...) để tránh nhầm đồ giống nhau như áo cam đồng phục hay máy tính Casio. ' +
            '4) Nếu chưa thấy tin khớp, gợi ý 2-3 từ khóa tìm kiếm ngắn gọn trong suggestedSearchKeywords và nhắc liên hệ Phòng Công tác học sinh / Bảo vệ cổng trường hoặc đăng tin mới lên cổng.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Câu trả lời tiếng Việt rõ ràng, thân thiện, có gạch đầu dòng ngắn gọn nếu cần.',
              },
              matchedItemIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Danh sách ID các tin trên cổng có khả năng trùng khớp với mô tả.',
              },
              suggestedSearchKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Tối đa 3 từ khóa ngắn giúp học sinh lọc nhanh trên thanh tìm kiếm.',
              },
            },
            required: ['reply', 'matchedItemIds', 'suggestedSearchKeywords'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Trợ lý AI không trả về nội dung. Vui lòng thử lại.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reply?: string;
        matchedItemIds?: string[];
        suggestedSearchKeywords?: string[];
      };

      const validIds = new Set(items.map((i) => i.id));
      const matchedItemIds = Array.isArray(parsed.matchedItemIds)
        ? parsed.matchedItemIds.filter((id) => validIds.has(id))
        : [];
      const suggestedSearchKeywords = Array.isArray(parsed.suggestedSearchKeywords)
        ? parsed.suggestedSearchKeywords.slice(0, 3)
        : [];

      res.json({
        reply: parsed.reply || 'Mình đã kiểm tra bảng tin nhưng chưa có phản hồi cụ thể.',
        matchedItemIds,
        suggestedSearchKeywords,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Lỗi kết nối tới dịch vụ Gemini AI.';
      console.error('AI assistant error:', error);
      res.status(500).json({ error: `Không thể xử lý yêu cầu AI lúc này: ${message}` });
    }
  });

  app.post('/api/verify-claim', async (req, res) => {
    try {
      if (!aiClient) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa trong phần Secrets của AI Studio.',
        });
        return;
      }

      const {
        itemTitle,
        itemType,
        isHighValue,
        finderDescription,
        claimantDescription,
        locationHint,
      } = req.body as {
        itemTitle?: string;
        itemType?: 'lost' | 'found';
        isHighValue?: boolean;
        finderDescription?: string;
        claimantDescription?: string;
        locationHint?: string;
      };

      const claimantText =
        typeof claimantDescription === 'string' ? claimantDescription.trim() : '';
      const finderText = typeof finderDescription === 'string' ? finderDescription.trim() : '';

      if (!claimantText) {
        res.status(400).json({ error: 'Vui lòng viết mô tả món đồ để AI đối chiếu.' });
        return;
      }
      if (!finderText) {
        res.status(400).json({ error: 'Tin này chưa có dữ liệu mô tả gốc để AI đối chiếu.' });
        return;
      }

      const requiredThreshold = isHighValue ? 85 : 70;
      const directionLabel =
        itemType === 'lost'
          ? 'TIN BÁO MẤT (So sánh mô tả món đồ người nhặt mang trả với mô tả gốc của người báo mất)'
          : 'TIN NHẶT ĐƯỢC (So sánh mô tả của người đến nhận với mô tả hiện trạng của người nhặt)';

      const prompt = `
Loại đối chiếu: ${directionLabel}
Mức độ bảo mật: ${isHighValue ? 'ĐỒ GIÁ TRỊ CAO / QUÝ GIÁ (Yêu cầu đối chiếu khắt khe, ngưỡng tối thiểu >= 85%)' : 'Đồ thông thường (Ngưỡng tối thiểu >= 70%)'}
Tên món đồ: ${itemTitle || 'Không rõ'}
Khu vực / thời điểm liên quan: ${locationHint || 'Không rõ'}

MÔ TẢ GỐC ĐẦY ĐỦ ĐƯỢC LƯU TRÊN HỆ THỐNG:
"${finderText}"

MÔ TẢ DO NGƯỜI ĐỐI CHIẾU VIẾT RA HIỆN TẠI:
"${claimantText}"
`.trim();

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là trợ lý AI đối chiếu thông tin cho Cổng Tìm Đồ Thất Lạc FPT Schools Bắc Giang. ' +
            'Nhiệm vụ: So sánh mô tả do người nhận (hoặc người nhặt đến trao trả) viết ra với mô tả đầy đủ hiện trạng món đồ đã lưu trên hệ thống, rồi tính chính xác tỷ lệ trùng khớp theo phần trăm (0% đến 100%). ' +
            `Quy tắc đánh giá tỷ lệ % nghiêm ngặt (ngưỡng mở khóa hiện tại là ${requiredThreshold}%): ` +
            `- ${requiredThreshold}%–100% (HIGH_MATCH): Người nhận mô tả đúng hầu hết các chi tiết đặc trưng (màu sắc/hãng/model/size, nhãn tên, vết xước/móp, sticker, hình nền/mật khẩu/serial hoặc đồ vật bên trong). ` +
            `- 45%–${requiredThreshold - 1}% (MEDIUM_MATCH): Khớp một phần đặc điểm chung nhưng còn thiếu chi tiết riêng quan trọng để đảm bảo an toàn trao trả. ` +
            '- 0%–44% (LOW_MATCH): Mô tả quá chung chung hoặc có chi tiết sai lệch rõ rệt so với hiện trạng thực tế. ' +
            'Nếu là ĐỒ GIÁ TRỊ CAO, hãy chấm cực kỳ chặt chẽ: không cho phép đạt >= 85% nếu thiếu các chi tiết định danh riêng (dòng máy, màu/ốp, dấu hiệu xước, vật bên trong ví/túi). ' +
            'Liệt kê matchedDetails (các ý đã trùng khớp) và missingOrMismatchDetails (các điểm còn thiếu/chưa khớp; tuyệt đối không đọc lộ nguyên văn bí mật của người nhặt nếu tỷ lệ chưa đạt ngưỡng). ' +
            'Viết toàn bộ bằng tiếng Việt tự nhiên, rõ ràng.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchPercent: {
                type: Type.INTEGER,
                description: 'Tỷ lệ trùng khớp từ 0 đến 100 (%).',
              },
              verdict: {
                type: Type.STRING,
                description: 'HIGH_MATCH (>=70%), MEDIUM_MATCH (45-69%), hoặc LOW_MATCH (<45%)',
              },
              matchedDetails: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Danh sách các chi tiết người nhận viết đúng hoặc gần đúng.',
              },
              missingOrMismatchDetails: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Các chi tiết còn thiếu hoặc sai lệch (không làm lộ đáp án nếu tỷ lệ thấp).',
              },
              reason: {
                type: Type.STRING,
                description: 'Nhận xét tổng quan ngắn gọn bằng tiếng Việt.',
              },
            },
            required: [
              'matchPercent',
              'verdict',
              'matchedDetails',
              'missingOrMismatchDetails',
              'reason',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI đối chiếu không trả về kết quả.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        matchPercent?: number;
        verdict?: string;
        matchedDetails?: string[];
        missingOrMismatchDetails?: string[];
        reason?: string;
      };

      const matchPercent = Math.max(0, Math.min(100, Math.round(Number(parsed.matchPercent) || 0)));
      const verdict =
        matchPercent >= requiredThreshold
          ? 'HIGH_MATCH'
          : matchPercent >= 45
            ? 'MEDIUM_MATCH'
            : 'LOW_MATCH';

      res.json({
        matchPercent,
        verdict,
        matchedDetails: Array.isArray(parsed.matchedDetails) ? parsed.matchedDetails : [],
        missingOrMismatchDetails: Array.isArray(parsed.missingOrMismatchDetails)
          ? parsed.missingOrMismatchDetails
          : [],
        reason: parsed.reason || 'Đã hoàn tất đối chiếu tỷ lệ trùng khớp.',
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Lỗi kết nối dịch vụ AI đối chiếu.';
      console.error('Verify claim error:', error);
      res.status(500).json({ error: `Không thể đối chiếu AI lúc này: ${message}` });
    }
  });

  app.post('/api/analyze-item-image', async (req, res) => {
    try {
      if (!aiClient) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa trong phần Secrets của AI Studio.',
        });
        return;
      }

      const { imageDataUrl, postType } = req.body as {
        imageDataUrl?: string;
        postType?: 'lost' | 'found';
      };

      const raw = typeof imageDataUrl === 'string' ? imageDataUrl.trim() : '';
      if (!raw) {
        res.status(400).json({ error: 'Vui lòng tải ảnh lên trước khi phân tích AI.' });
        return;
      }

      let base64Data = '';
      let mimeType = 'image/jpeg';

      const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(raw);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1];
        base64Data = dataUrlMatch[2];
      } else if (/^https?:\/\//i.test(raw)) {
        const imgResp = await fetch(raw);
        if (!imgResp.ok) {
          res.status(400).json({ error: 'Không thể tải ảnh từ URL đã nhập để phân tích.' });
          return;
        }
        const contentType = imgResp.headers.get('content-type') || 'image/jpeg';
        mimeType = contentType.split(';')[0].trim();
        const buf = Buffer.from(await imgResp.arrayBuffer());
        base64Data = buf.toString('base64');
      } else {
        res.status(400).json({ error: 'Định dạng ảnh không hợp lệ để AI phân tích.' });
        return;
      }

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text:
              `Phân tích bức ảnh vật dụng (${postType === 'lost' ? 'đồ bị mất' : 'đồ nhặt được'}) tại trường học FPT Schools Bắc Giang. ` +
              'Trích xuất thông tin chính xác bằng tiếng Việt: ' +
              '1) title: tên vật dụng ngắn gọn, rõ loại/màu sắc; ' +
              '2) category: CHỌN ĐÚNG 1 trong 6 giá trị sau: "Đồng phục & Quần áo", "Thẻ & Giấy tờ", "Thiết bị & Máy tính", "Bình nước & Cá nhân", "Balo & Túi sách", "Khác"; ' +
              '3) publicTraits: mô tả khái quát công khai (1 câu ngắn, tránh lộ quá sâu chi tiết riêng tư nếu là đồ nhặt được); ' +
              '4) detailedDescription: miêu tả kỹ toàn bộ đặc điểm nhìn thấy trong ảnh (màu sắc, chất liệu, logo/sticker, chữ viết, vết xước, phụ kiện kèm theo) để phục vụ AI đối chiếu % sau này; ' +
              '5) conditionNotes: nhận xét hiện trạng bề mặt (mới/cũ/xước/nguyên vẹn); ' +
              '6) isHighValue: true nếu đây là đồ quý giá/giá trị cao (điện thoại, iPad, laptop, đồng hồ thông minh, máy ảnh, tai nghe đắt tiền, ví tiền, CCCD/giấy tờ quan trọng, trang sức, chìa khóa xe), ngược lại false.',
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              publicTraits: { type: Type.STRING },
              detailedDescription: { type: Type.STRING },
              conditionNotes: { type: Type.STRING },
              isHighValue: { type: Type.BOOLEAN },
            },
            required: [
              'title',
              'category',
              'publicTraits',
              'detailedDescription',
              'conditionNotes',
              'isHighValue',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI thị giác không trả về kết quả.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        title?: string;
        category?: string;
        publicTraits?: string;
        detailedDescription?: string;
        conditionNotes?: string;
        isHighValue?: boolean;
      };

      const allowedCategories = new Set([
        'Đồng phục & Quần áo',
        'Thẻ & Giấy tờ',
        'Thiết bị & Máy tính',
        'Bình nước & Cá nhân',
        'Balo & Túi sách',
        'Khác',
      ]);

      res.json({
        title: (parsed.title || '').trim(),
        category: allowedCategories.has(parsed.category || '') ? parsed.category : 'Khác',
        publicTraits: (parsed.publicTraits || '').trim(),
        detailedDescription: (parsed.detailedDescription || '').trim(),
        conditionNotes: (parsed.conditionNotes || '').trim(),
        isHighValue: Boolean(parsed.isHighValue),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Lỗi phân tích ảnh bằng Gemini AI.';
      console.error('Analyze image error:', error);
      res.status(500).json({ error: `Không thể phân tích ảnh lúc này: ${message}` });
    }
  });

  app.post('/api/smart-cross-match', async (req, res) => {
    try {
      if (!aiClient) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa trong phần Secrets của AI Studio.',
        });
        return;
      }

      const { targetItem, candidates } = req.body as {
        targetItem?: BoardItemSummary & { fullFinderDescription?: string };
        candidates?: Array<BoardItemSummary & { fullFinderDescription?: string }>;
      };

      if (!targetItem || !Array.isArray(candidates) || candidates.length === 0) {
        res.json({ matches: [] });
        return;
      }

      const compactCandidates = candidates.slice(0, 30).map((c) => ({
        id: c.id,
        loai: c.type === 'lost' ? 'BÁO MẤT' : 'NHẶT ĐƯỢC',
        ten: c.title,
        phanLoai: c.category,
        khuVuc: c.location,
        thoiDiem: c.occurredAt,
        moTaCongKhai: c.traits,
        moTaChiTiet: c.fullFinderDescription || c.traits,
      }));

      const prompt = `
TIN CẦN TÌM CẶP ĐỐI ỨNG:
- ID: ${targetItem.id}
- Loại: ${targetItem.type === 'lost' ? 'BÁO MẤT (cần tìm tin NHẶT ĐƯỢC khớp)' : 'NHẶT ĐƯỢC (cần tìm tin BÁO MẤT khớp)'}
- Tên: ${targetItem.title}
- Phân loại: ${targetItem.category}
- Khu vực: ${targetItem.location}
- Mô tả: ${targetItem.fullFinderDescription || targetItem.traits}

DANH SÁCH CÁC TIN ĐỐI ỨNG ĐANG TÌM:
${JSON.stringify(compactCandidates, null, 2)}
`.trim();

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là hệ thống ghép cặp thông minh BÁO MẤT ↔ NHẶT ĐƯỢC của FPT Schools Bắc Giang. ' +
            'Hãy đánh giá mức độ tương đồng (%) giữa tin mục tiêu và từng tin đối ứng. ' +
            'Chỉ trả về tối đa 3 cặp có matchPercent >= 45% (sắp xếp giảm dần). ' +
            'QUAN TRỌNG VỀ BẢO MẬT: Trong trường reason, chỉ giải thích khái quát sự trùng hợp về loại đồ, màu sắc, khu vực hoặc thời gian; KHÔNG tiết lộ nguyên văn các chi tiết bí mật/nhãn tên riêng từ moTaChiTiet của tin đối ứng.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    itemId: { type: Type.STRING },
                    matchPercent: { type: Type.INTEGER },
                    reason: { type: Type.STRING },
                  },
                  required: ['itemId', 'matchPercent', 'reason'],
                },
              },
            },
            required: ['matches'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.json({ matches: [] });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        matches?: Array<{ itemId?: string; matchPercent?: number; reason?: string }>;
      };

      const validIds = new Set(candidates.map((c) => c.id));
      const matches = Array.isArray(parsed.matches)
        ? parsed.matches
            .filter((m) => m.itemId && validIds.has(m.itemId))
            .map((m) => ({
              itemId: String(m.itemId),
              matchPercent: Math.max(0, Math.min(100, Math.round(Number(m.matchPercent) || 0))),
              reason: String(m.reason || 'Khớp về loại vật dụng và khu vực liên quan.'),
            }))
            .filter((m) => m.matchPercent >= 45)
            .sort((a, b) => b.matchPercent - a.matchPercent)
            .slice(0, 3)
        : [];

      res.json({ matches });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Lỗi ghép cặp thông minh AI.';
      console.error('Smart cross-match error:', error);
      res.status(500).json({ error: `Không thể ghép cặp AI lúc này: ${message}` });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
