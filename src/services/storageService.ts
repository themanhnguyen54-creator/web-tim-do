import {
  CreateItemPayload,
  HandoverRecord,
  ItemStatus,
  LostFoundItem,
  RegisteredAccount,
  StudentSession,
} from '../types';
import { sha256Hex } from '../utils/crypto';

const SESSION_KEY = 'fpt_lf_session';
const ACCOUNTS_KEY = 'fpt_lf_accounts_v1';
const ITEMS_KEY = 'fpt_lf_items_v4';
const HANDOVERS_KEY = 'fpt_lf_handovers_v2';
const GAS_URL_KEY = 'fpt_lf_gas_url';

const DEFAULT_ENV_GAS_URL = (import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined)?.trim() || '';

const INITIAL_SEED_ITEMS: LostFoundItem[] = [
  {
    id: 'LF-2026-001',
    type: 'found',
    title: 'Áo khoác gió đồng phục cam FPT Schools',
    category: 'Đồng phục & Quần áo',
    location: 'Sân bóng & Thể chất',
    occurredAt: '2026-12-06T10:15',
    traits:
      'Áo khoác đồng phục màu cam FPT tìm thấy tại ghế đá sân bóng. Chi tiết nhãn tên & vật trong túi được giữ kín để AI đối chiếu %.',
    imageUrl: '/src/assets/images/fpt_orange_jacket_1796623273641.jpg',
    status: 'searching',
    authorId: 'FSBG1024',
    authorName: 'Nguyễn Minh Anh',
    authorClass: '11A2',
    authorPhone: '0912345678',
    authorRole: 'Học sinh · 11A2',
    createdAt: '2026-12-06T10:25:00.000Z',
    cabinetCode: 'Tủ Alpha A2 · Ngăn 04',
    conditionNotes: 'Áo sạch, khóa kéo hoạt động bình thường, không rách.',
    fullFinderDescription:
      'Áo khoác gió đồng phục cam FPT Schools size M, cổ áo bên trong có viết chữ "Minh Đức" bằng bút lông đen, khóa kéo trơn, trong túi áo bên trái có 1 chiếc chun buộc tóc màu xanh dương.',
  },
  {
    id: 'LF-2026-002',
    type: 'lost',
    title: 'Máy tính cầm tay Casio fx-580VN X',
    category: 'Thiết bị & Máy tính',
    location: 'Tòa nhà Beta',
    occurredAt: '2026-12-06T09:30',
    traits:
      'Mặt sau nắp trượt có vết xước nhỏ ở góc dưới bên phải, bên trong nắp ghi số "11A1 - Kiên", màn hình có 1 chấm xước mảnh.',
    imageUrl: '/src/assets/images/casio_calculator_desk_1796623275037.jpg',
    status: 'searching',
    authorId: 'FSBG1105',
    authorName: 'Trần Trung Kiên',
    authorClass: '11A1',
    authorPhone: '0987654321',
    authorRole: 'Học sinh · 11A1',
    createdAt: '2026-12-06T09:45:00.000Z',
    cabinetCode: 'Chưa nhập kho (Người đăng giữ)',
    conditionNotes: 'Pin còn tốt, nắp trượt có vết xước góc dưới phải.',
    fullFinderDescription:
      'Máy tính Casio fx-580VN X màu đen, mặt sau nắp trượt có vết xước nhỏ góc dưới bên phải, bên trong nắp trượt ghi "11A1 - Kiên", màn hình có 1 chấm xước mảnh.',
  },
  {
    id: 'LF-2026-003',
    type: 'found',
    title: 'Thẻ học sinh & dây đeo cam FPT',
    category: 'Thẻ & Giấy tờ',
    location: 'Căng tin & Sảnh chính',
    occurredAt: '2026-12-06T12:05',
    traits:
      'Bao thẻ nhựa mờ hơi xước nhẹ, dây đeo vải dệt màu cam FPT, móc khóa kim loại xoay tròn. Thông tin trên thẻ được giữ kín để AI đối chiếu %.',
    imageUrl: '/src/assets/images/orange_lanyard_holder_1796623275394.jpg',
    status: 'searching',
    authorId: 'FSBG0918',
    authorName: 'Phạm Thảo Vy',
    authorClass: '10A3',
    authorPhone: '0965112233',
    authorRole: 'Học sinh · 10A3',
    createdAt: '2026-12-06T12:15:00.000Z',
    cabinetCode: 'VP Đoàn · Khay Thẻ',
    conditionNotes: 'Bao thẻ hơi mờ, móc kim loại nguyên vẹn.',
    fullFinderDescription:
      'Thẻ học sinh của Lê Bảo Nam, lớp 10A2, mã học sinh FSBG1042, nằm trong bao thẻ nhựa mờ gắn dây đeo vải dệt màu cam FPT, móc khóa kim loại, góc bao nhựa có dán sticker ngôi sao nhỏ.',
  },
  {
    id: 'LF-2026-004',
    type: 'lost',
    title: 'Bình nước giữ nhiệt xanh navy 600ml',
    category: 'Bình nước & Cá nhân',
    location: 'Thư viện & Lab',
    occurredAt: '2026-12-05T15:40',
    traits:
      'Thân bình màu xanh navy nhám 600ml, đáy bình có một vết móp nhẹ bằng hạt đậu, nắp quai xách màu xanh đậm trùng màu thân.',
    imageUrl: '/src/assets/images/navy_water_bottle_1796623275445.jpg',
    status: 'searching',
    authorId: 'FSBG1209',
    authorName: 'Hoàng Gia Huy',
    authorClass: '12A1',
    authorPhone: '0974223344',
    authorRole: 'Học sinh · 12A1',
    createdAt: '2026-12-05T16:00:00.000Z',
    cabinetCode: 'Chưa nhập kho (Người đăng giữ)',
    conditionNotes: 'Có 1 vết móp nhỏ ở đáy bình bên trái.',
    fullFinderDescription:
      'Bình giữ nhiệt thân màu xanh navy nhám dung tích 600ml, đáy bình có vết móp nhẹ bằng hạt đậu, nắp quai xách màu xanh đậm trùng màu thân.',
  },
  {
    id: 'LF-2026-005',
    type: 'found',
    title: 'Balo vải canvas xanh đậm có tag cam',
    category: 'Balo & Túi sách',
    location: 'Tòa nhà Alpha',
    occurredAt: '2026-12-04T16:45',
    traits:
      'Balo vải dày màu xanh đen, mặt trước có tag da màu cam góc dưới bên phải. Bên trong có vở Toán và hộp bút vải màu xám.',
    imageUrl: '/src/assets/images/navy_school_backpack_1796623274951.jpg',
    status: 'returned',
    authorId: 'FSBG0888',
    authorName: 'Cô Nguyễn Thu Hà',
    authorClass: 'VP Đoàn',
    authorPhone: '0815925564',
    authorRole: 'Giáo viên / Cán bộ',
    createdAt: '2026-12-04T17:00:00.000Z',
    cabinetCode: 'Tủ Alpha A1 · Ngăn 01',
    conditionNotes: 'Balo nguyên vẹn, đủ 2 vở và 1 hộp bút khi nhập kho.',
    fullFinderDescription:
      'Balo vải canvas màu xanh đen, mặt trước có tag da màu cam ở góc dưới bên phải, bên trong có 2 quyển vở Toán ghi tên Đỗ Quang Minh 11A3 và 1 hộp bút vải màu xám.',
  },
  {
    id: 'LF-2026-006',
    type: 'found',
    title: 'Đồng hồ thông minh mặt vuông dây đen (Đồ giá trị cao)',
    category: 'Thiết bị & Máy tính',
    location: 'Tòa nhà Alpha',
    occurredAt: '2026-12-09T07:50',
    traits:
      'Đồng hồ thông minh nhặt được tại hành lang tầng 2 tòa Alpha. Đã ký gửi niêm phong tại Phòng Bảo vệ cổng chính; ảnh & chi tiết màn hình được ẩn bảo mật.',
    imageUrl: '',
    status: 'searching',
    isHighValue: true,
    authorId: 'FSBG0888',
    authorName: 'Thầy Nguyễn Văn Hùng',
    authorClass: 'Phòng Bảo vệ',
    authorPhone: '0815925564',
    authorRole: 'Cán bộ Bảo vệ / Trực trường',
    createdAt: '2026-12-09T08:00:00.000Z',
    cabinetCode: 'Phòng Bảo vệ · Kệ 03',
    conditionNotes: 'Màn hình còn sáng, không nứt vỡ, pin 42%, đã cho vào túi niêm phong.',
    fullFinderDescription:
      'Đồng hồ thông minh Apple Watch mặt vuông viền đen size 41mm, dây cao su màu đen đục lỗ thể thao, mặt dưới thân máy có vết xước mảnh gần cảm biến, hình nền khóa là ảnh chú mèo trắng và đặt mật khẩu 4 số.',
  },
];

const INITIAL_HANDOVER_RECORDS: HandoverRecord[] = [
  {
    id: 'BN-2026-0001',
    itemId: 'LF-2026-005',
    itemTitle: 'Balo vải canvas xanh đậm có tag cam',
    cabinetCode: 'Tủ Alpha A1 · Ngăn 01',
    claimantId: 'FSBG1130',
    claimantName: 'Đỗ Quang Minh',
    claimantClass: '11A3',
    claimantPhone: '0934556677',
    issuerId: 'FSBG0888',
    issuerName: 'Cô Nguyễn Thu Hà (VP Đoàn)',
    handoverAt: '2026-12-05T08:15:00.000Z',
    matchPercent: 95,
    verdict: 'HIGH_MATCH',
    claimantDescription:
      'Balo canvas xanh đen có tag da cam góc dưới bên phải, bên trong có 2 quyển vở Toán ghi tên Đỗ Quang Minh 11A3 và 1 hộp bút vải màu xám.',
    matchedDetails: [
      'Màu xanh đen vải canvas & tag da cam góc dưới bên phải',
      '2 quyển vở Toán ghi tên Đỗ Quang Minh 11A3',
      'Hộp bút vải màu xám bên trong balo',
    ],
    aiReason:
      'Mô tả của người nhận khớp 95% toàn bộ đặc điểm bên ngoài lẫn đồ vật bên trong balo.',
    conditionAtHandover: 'Nguyên vẹn, đầy đủ đồ bên trong theo biên bản nhập kho.',
    otpCode: 'FPT-8492',
  },
];

export function getGasWebAppUrl(): string {
  const custom = localStorage.getItem(GAS_URL_KEY)?.trim() || '';
  return custom || DEFAULT_ENV_GAS_URL;
}

export function setGasWebAppUrl(url: string): void {
  const clean = url.trim();
  if (clean) {
    localStorage.setItem(GAS_URL_KEY, clean);
  } else {
    localStorage.removeItem(GAS_URL_KEY);
  }
}

export function isGasConfigured(): boolean {
  return Boolean(getGasWebAppUrl());
}

export function getSavedSession(): StudentSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudentSession>;
    if (!parsed.studentId || !parsed.fullName) return null;
    return {
      studentId: String(parsed.studentId).toUpperCase(),
      fullName: String(parsed.fullName),
      className: String(parsed.className || ''),
      phone: String(parsed.phone || ''),
      accountType: parsed.accountType === 'guest' ? 'guest' : 'student',
      guestRelation: parsed.guestRelation ? String(parsed.guestRelation) : undefined,
      guestNote: parsed.guestNote ? String(parsed.guestNote) : undefined,
      guestIdCard: parsed.guestIdCard ? String(parsed.guestIdCard) : undefined,
    };
  } catch {
    return null;
  }
}

export function saveSession(session: StudentSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function loginAsGuest(params: {
  fullName: string;
  phone: string;
  guestRelation: string;
  guestNote?: string;
  guestIdCard?: string;
}): StudentSession {
  const cleanPhone = params.phone.replace(/\s+/g, '').trim();
  const suffix = cleanPhone.slice(-4).padStart(4, '0');
  const guestCode = `KH-${suffix}`;
  const session: StudentSession = {
    studentId: guestCode,
    fullName: params.fullName.trim(),
    className: params.guestRelation.trim() || 'Khách ngoài trường',
    phone: cleanPhone,
    accountType: 'guest',
    guestRelation: params.guestRelation.trim() || 'Khách ngoài trường',
    guestNote: params.guestNote?.trim() || undefined,
    guestIdCard: params.guestIdCard?.trim() || undefined,
  };
  saveSession(session);
  return session;
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

async function ensureSeededAccounts(): Promise<RegisteredAccount[]> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      return JSON.parse(raw) as RegisteredAccount[];
    }
  } catch {
    // ignore parse error and reseed
  }
  const demoHash = await sha256Hex('123456');
  const seeded: RegisteredAccount[] = [
    {
      studentId: 'FSBG2026',
      fullName: 'Nguyễn Thế Mạnh',
      className: '11A1',
      phone: '0815925564',
      passwordHash: demoHash,
      createdAt: '2026-12-01T08:00:00.000Z',
    },
  ];
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(seeded));
  return seeded;
}

function getLocalItems(): LostFoundItem[] {
  try {
    const raw = localStorage.getItem(ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LostFoundItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  localStorage.setItem(ITEMS_KEY, JSON.stringify(INITIAL_SEED_ITEMS));
  return INITIAL_SEED_ITEMS;
}

function saveLocalItems(items: LostFoundItem[]): void {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

export function fetchHandoverRecords(): HandoverRecord[] {
  try {
    const raw = localStorage.getItem(HANDOVERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HandoverRecord[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  localStorage.setItem(HANDOVERS_KEY, JSON.stringify(INITIAL_HANDOVER_RECORDS));
  return INITIAL_HANDOVER_RECORDS;
}

export function saveHandoverRecord(record: HandoverRecord): HandoverRecord[] {
  const current = fetchHandoverRecords();
  const updated = [record, ...current];
  localStorage.setItem(HANDOVERS_KEY, JSON.stringify(updated));
  return updated;
}

async function callGasApi<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const url = getGasWebAppUrl();
  if (!url) {
    throw new Error('GAS_NOT_CONFIGURED');
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...payload }),
  });

  if (!response.ok) {
    throw new Error(`Lỗi kết nối Google Apps Script (${response.status})`);
  }

  const data = (await response.json()) as { ok?: boolean; error?: string } & T;
  if (data && data.ok === false) {
    throw new Error(data.error || 'Yêu cầu tới Google Apps Script thất bại.');
  }
  return data;
}

export async function checkStudentIdExists(studentIdRaw: string): Promise<boolean> {
  const studentId = studentIdRaw.trim().toUpperCase();
  if (!studentId) return false;

  if (isGasConfigured()) {
    try {
      const res = await callGasApi<{ exists: boolean }>('check', { studentId });
      return Boolean(res.exists);
    } catch (err) {
      console.warn('GAS check fallback to localStorage:', err);
    }
  }

  const accounts = await ensureSeededAccounts();
  return accounts.some((acc) => acc.studentId.toUpperCase() === studentId);
}

export async function registerStudent(params: {
  fullName: string;
  className: string;
  studentId: string;
  phone: string;
  passwordHash: string;
}): Promise<{ ok: true; session: StudentSession } | { ok: false; duplicate?: boolean; error: string }> {
  const studentId = params.studentId.trim().toUpperCase();
  const fullName = params.fullName.trim();
  const className = params.className.trim().toUpperCase();
  const phone = params.phone.trim();

  if (isGasConfigured()) {
    try {
      const res = await callGasApi<{ duplicate?: boolean; user?: StudentSession }>('register', {
        studentId,
        fullName,
        className,
        phone,
        passwordHash: params.passwordHash,
      });
      if (res.duplicate) {
        return {
          ok: false,
          duplicate: true,
          error: 'Mã học sinh đã tồn tại, vui lòng đăng nhập',
        };
      }
      const session: StudentSession = res.user || {
        studentId,
        fullName,
        className,
        phone,
      };
      saveSession(session);
      return { ok: true, session };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi đăng ký tài khoản.';
      if (msg.toLowerCase().includes('tồn tại') || msg.toLowerCase().includes('duplicate')) {
        return {
          ok: false,
          duplicate: true,
          error: 'Mã học sinh đã tồn tại, vui lòng đăng nhập',
        };
      }
      console.warn('GAS register fallback to localStorage:', err);
    }
  }

  const accounts = await ensureSeededAccounts();
  if (accounts.some((acc) => acc.studentId.toUpperCase() === studentId)) {
    return {
      ok: false,
      duplicate: true,
      error: 'Mã học sinh đã tồn tại, vui lòng đăng nhập',
    };
  }

  const newAccount: RegisteredAccount = {
    studentId,
    fullName,
    className,
    phone,
    passwordHash: params.passwordHash,
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]));
  const session: StudentSession = { studentId, fullName, className, phone };
  saveSession(session);
  return { ok: true, session };
}

export async function loginStudent(params: {
  studentId: string;
  passwordHash: string;
}): Promise<{ ok: true; session: StudentSession } | { ok: false; error: string }> {
  const studentId = params.studentId.trim().toUpperCase();

  if (isGasConfigured()) {
    try {
      const res = await callGasApi<{ user?: StudentSession }>('login', {
        studentId,
        passwordHash: params.passwordHash,
      });
      if (res.user) {
        saveSession(res.user);
        return { ok: true, session: res.user };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg && msg !== 'GAS_NOT_CONFIGURED') {
        return { ok: false, error: msg };
      }
    }
  }

  const accounts = await ensureSeededAccounts();
  const found = accounts.find((acc) => acc.studentId.toUpperCase() === studentId);
  if (!found) {
    return {
      ok: false,
      error: 'Không tìm thấy Mã học sinh này. Vui lòng kiểm tra lại hoặc đăng ký mới.',
    };
  }
  if (found.passwordHash !== params.passwordHash) {
    return {
      ok: false,
      error: 'Mật khẩu chưa chính xác. Vui lòng thử lại.',
    };
  }

  const session: StudentSession = {
    studentId: found.studentId,
    fullName: found.fullName,
    className: found.className,
    phone: found.phone,
  };
  saveSession(session);
  return { ok: true, session };
}

export async function fetchLostFoundItems(): Promise<LostFoundItem[]> {
  if (isGasConfigured()) {
    try {
      const res = await callGasApi<{ items: LostFoundItem[] }>('list');
      if (Array.isArray(res.items)) {
        saveLocalItems(res.items);
        return res.items;
      }
    } catch (err) {
      console.warn('GAS list fallback to localStorage:', err);
    }
  }
  return getLocalItems();
}

export async function createLostFoundItem(
  payload: CreateItemPayload,
  author: StudentSession
): Promise<LostFoundItem> {
  const newItem: LostFoundItem = {
    id: `LF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    type: payload.type,
    title: payload.title.trim(),
    category: payload.category,
    location: payload.location,
    occurredAt: payload.occurredAt,
    traits: payload.traits.trim(),
    imageUrl: payload.imageUrl.trim(),
    status: 'searching',
    authorId: author.studentId,
    authorName: author.fullName,
    authorClass: author.className,
    authorPhone: author.phone,
    authorRole:
      author.accountType === 'guest'
        ? `Khách · ${author.guestRelation || 'Ngoài trường'}`
        : author.className
          ? `Học sinh · ${author.className}`
          : 'Học sinh FPT Schools',
    createdAt: new Date().toISOString(),
    cabinetCode: payload.cabinetCode?.trim() || 'Chưa nhập kho (Người đăng giữ)',
    conditionNotes: payload.conditionNotes?.trim() || 'Nguyên vẹn theo mô tả ban đầu.',
    fullFinderDescription: payload.fullFinderDescription?.trim() || payload.traits.trim(),
    isHighValue: Boolean(payload.isHighValue),
  };

  if (isGasConfigured()) {
    try {
      const res = await callGasApi<{ item?: LostFoundItem }>('create', { item: newItem });
      if (res.item) {
        const current = getLocalItems();
        saveLocalItems([res.item, ...current]);
        return res.item;
      }
    } catch (err) {
      console.warn('GAS create fallback to localStorage:', err);
    }
  }

  const current = getLocalItems();
  const updated = [newItem, ...current];
  saveLocalItems(updated);
  return newItem;
}

export async function updateLostFoundStatus(
  itemId: string,
  status: ItemStatus
): Promise<LostFoundItem[]> {
  if (isGasConfigured()) {
    try {
      await callGasApi('updateStatus', { id: itemId, status });
    } catch (err) {
      console.warn('GAS updateStatus fallback to localStorage:', err);
    }
  }

  const current = getLocalItems();
  const updated = current.map((item) => (item.id === itemId ? { ...item, status } : item));
  saveLocalItems(updated);
  return updated;
}
