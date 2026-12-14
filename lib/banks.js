export const VN_BANKS = [
  'Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'Techcombank', 'MBBank',
  'ACB', 'VPBank', 'Sacombank', 'TPBank', 'HDBank', 'VIB', 'SHB', 'SeABank',
  'OCB', 'MSB', 'Eximbank', 'LienVietPostBank', 'BacABank', 'NamABank',
  'VietABank', 'ABBank', 'PVcomBank', 'OceanBank', 'GPBank', 'DongABank',
  'KienLongBank', 'VietCapitalBank', 'NCB', 'BaoVietBank', 'PGBank',
  'SaigonBank', 'VietBank', 'CBBank', 'ShinhanBank', 'HSBC',
  'StandardChartered', 'Citibank', 'WooriBank', 'UOB', 'PublicBank',
  'HongLeongBank', 'CIMB',
];

export const RANKS = {
  none: { label: 'None', next: 'silver', orders: 5, days: 5 },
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
