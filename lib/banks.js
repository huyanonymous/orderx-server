// Full list of 68+ Vietnamese Banks, Digital Banks & E-Wallets
export const VN_BANKS = [
  // Nhóm Big4 & Ngân hàng TMCP phổ biến nhất
  'Vietcombank (VCB)',
  'VietinBank (CTG)',
  'BIDV',
  'Agribank',
  'Techcombank (TCB)',
  'MBBank (MB)',
  'ACB',
  'VPBank',
  'TPBank',
  'Sacombank (STB)',
  'HDBank',
  'VIB',
  'SHB',
  'OCB',
  'MSB (Maritime Bank)',
  'SeABank',
  'Eximbank (EIB)',
  'LPBank (LienVietPostBank)',
  'Nam A Bank',
  'Bac A Bank',
  'ABBank',
  'PVcomBank',
  'VietBank',
  'VietABank',
  'BVBank (VietCapitalBank / Bản Việt)',
  'NCB (Quốc Dân)',
  'KienlongBank',
  'PGBank',
  'SaigonBank',
  'BaoVietBank',
  'MBV (OceanBank)',
  'GPBank',
  'Vikki Bank (DongA Bank)',
  'VCBNeo (CBBank)',
  // Ngân hàng số phổ biến
  'Cake by VPBank',
  'Timo by BVBank',
  'Ubank by VPBank',
  'TNEX (MSB)',
  'Liobank by OCB',
  'KPlus (KBank)',
  // Ngân hàng nước ngoài & Liên doanh tại Việt Nam
  'Shinhan Bank Vietnam',
  'Woori Bank Vietnam',
  'HSBC Vietnam',
  'Standard Chartered Vietnam',
  'Citibank Vietnam',
  'UOB Vietnam',
  'CIMB Vietnam',
  'Public Bank Vietnam',
  'Hong Leong Bank Vietnam',
  'Indovina Bank (IVB)',
  'VRB (Ngân hàng Liên doanh Việt - Nga)',
  'KBank (Kasikornbank)',
  'DBS Bank Vietnam',
  'IBK (Industrial Bank of Korea)',
  'Kookmin Bank Vietnam',
  'KEB Hana Bank Vietnam',
  'NongHyup Bank Vietnam',
  'Mega ICBC Vietnam',
  'ANZ Vietnam',
  'Cathay United Bank Vietnam',
  'Bangkok Bank Vietnam',
  'Maybank Vietnam',
  // Ngân hàng Chính sách & Hợp tác xã
  'Co-opBank (Ngân hàng Hợp tác xã)',
  'VBSP (Ngân hàng Chính sách Xã hội)',
  // Ví điện tử phổ biến tại Việt Nam
  'Ví MoMo',
  'Ví ZaloPay',
  'Viettel Money',
  'VNPT Money',
];

// Legacy short names accepted for backwards compatibility with existing user profiles
export const LEGACY_BANK_ALIASES = new Set([
  'Vietcombank', 'VietinBank', 'Techcombank', 'MBBank', 'Sacombank', 'MSB',
  'Eximbank', 'LienVietPostBank', 'BacABank', 'NamABank', 'DongABank',
  'KienLongBank', 'VietCapitalBank', 'OceanBank', 'CBBank', 'ShinhanBank',
  'HSBC', 'StandardChartered', 'Citibank', 'WooriBank', 'UOB', 'PublicBank',
  'HongLeongBank', 'CIMB',
]);

export function isValidBankName(name) {
  const n = String(name || '').trim();
  return VN_BANKS.includes(n) || LEGACY_BANK_ALIASES.has(n);
}

export const RANKS = {
  none: { label: 'Thành viên', next: 'silver', orders: 5, days: 5 },
  silver: { label: 'Silver', next: 'gold', orders: 15, days: 15 },
  gold: { label: 'Gold', next: 'diamond', orders: 30, days: 30 },
  diamond: { label: 'Diamond', next: null, orders: null, days: null },
  team_leader: { label: 'Team Leader', next: null, orders: null, days: null },
};

export const BUSINESS = {
  MIN_WITHDRAWAL: 20001,
  REFERRAL_ACTIVATION_BONUS: 10000,
  REFERRAL_COMMISSION_RATE: 0.05,
};
