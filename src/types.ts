export type ItemType = 'lost' | 'found';
export type ItemStatus = 'searching' | 'returned';

export const ITEM_CATEGORIES = [
  'Đồng phục & Quần áo',
  'Thẻ & Giấy tờ',
  'Thiết bị & Máy tính',
  'Bình nước & Cá nhân',
  'Balo & Túi sách',
  'Khác',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CAMPUS_LOCATIONS = [
  'Tòa nhà Alpha',
  'Tòa nhà Beta',
  'Căng tin & Sảnh chính',
  'Sân bóng & Thể chất',
  'Thư viện & Lab',
  'Nhà xe & Cổng trường',
] as const;

export type CampusLocation = (typeof CAMPUS_LOCATIONS)[number];

export const CABINET_SLOTS = [
  'Tủ Alpha A1 · Ngăn 01',
  'Tủ Alpha A2 · Ngăn 04',
  'Tủ Beta B1 · Ngăn 02',
  'Phòng Bảo vệ · Kệ 03',
  'VP Đoàn · Khay Thẻ',
  'Chưa nhập kho (Người đăng giữ)',
] as const;

export type AccountType = 'student' | 'guest';

export const GUEST_RELATIONS = [
  'Phụ huynh học sinh',
  'Khách đến liên hệ công tác / tham quan',
  'Khách dự sự kiện / Hội thảo',
  'Đối tác / Giao nhận tại cổng',
  'Cựu học sinh / Khách ngoài trường',
] as const;

export interface StudentSession {
  studentId: string;
  fullName: string;
  className: string;
  phone: string;
  accountType?: AccountType;
  guestRelation?: string;
  guestNote?: string;
  guestIdCard?: string;
}

export interface RegisteredAccount extends StudentSession {
  passwordHash: string;
  createdAt: string;
}

export interface LostFoundItem {
  id: string;
  type: ItemType;
  title: string;
  category: ItemCategory | string;
  location: CampusLocation | string;
  occurredAt: string;
  traits: string;
  imageUrl: string;
  status: ItemStatus;
  authorId: string;
  authorName: string;
  authorClass: string;
  authorPhone: string;
  authorRole: string;
  createdAt: string;
  // Warehouse & Full Hidden Description for AI Percentage Matching
  cabinetCode?: string;
  conditionNotes?: string;
  fullFinderDescription?: string;
  isHighValue?: boolean;
}

export interface CreateItemPayload {
  type: ItemType;
  title: string;
  category: string;
  location: string;
  occurredAt: string;
  traits: string;
  imageUrl: string;
  cabinetCode?: string;
  conditionNotes?: string;
  fullFinderDescription?: string;
  isHighValue?: boolean;
}

export interface HandoverRecord {
  id: string;
  itemId: string;
  itemTitle: string;
  direction?: 'found_to_owner' | 'lost_to_owner';
  cabinetCode: string;
  claimantId: string;
  claimantName: string;
  claimantClass: string;
  claimantPhone: string;
  issuerId: string;
  issuerName: string;
  handoverAt: string;
  matchPercent: number;
  verdict: string;
  claimantDescription: string;
  matchedDetails: string[];
  aiReason: string;
  conditionAtHandover: string;
  otpCode: string;
  isHighValue?: boolean;
  ownershipProof?: string;
  witnessName?: string;
}

export interface AnalyzedItemImage {
  title: string;
  category: string;
  publicTraits: string;
  detailedDescription: string;
  conditionNotes: string;
  isHighValue: boolean;
}

export interface CrossMatchCandidate {
  itemId: string;
  matchPercent: number;
  reason: string;
}

