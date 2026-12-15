export const COLORS = {
  navy: '#0B2545',
  navyLight: '#13315C',
  primary: '#1D4ED8',
  primarySoft: '#EFF6FF',
  success: '#059669',
  successSoft: '#ECFDF5',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
  white: '#FFFFFF',
} as const;

export const ALLOWED_MOBILE_ROLES = new Set([
  'petugas',
  'pengawas_rekap',
  'admin',
  'superadmin',
]);

export function normalizeRole(role?: string | null): string {
  return (role || '').trim().toLowerCase();
}

export function isAllowedMobileRole(role?: string | null): boolean {
  return ALLOWED_MOBILE_ROLES.has(normalizeRole(role));
}

export function getAssetLabel(
  asset?: { nama_aset?: string; name?: string; kode_aset?: string } | null
): string {
  return asset?.nama_aset || asset?.name || asset?.kode_aset || 'Fasilitas';
}

export function getTenantLabel(
  tenant?: { nama_perusahaan?: string; company_name?: string; name?: string } | null
): string {
  return tenant?.nama_perusahaan || tenant?.company_name || tenant?.name || '-';
}
