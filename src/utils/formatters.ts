import { PaymentStatus, RegistrationStatus } from '../types/ppdb';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDateId(dateInput: string | null | undefined): string {
  if (!dateInput) return '-';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTimeId(dateInput: string | null | undefined): string {
  if (!dateInput) return '-';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function formatShortDate(dateInput: string | null | undefined): string {
  if (!dateInput) return '-';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function buildWhatsappLink(rawNumber: string, message: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function isValidIndonesianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^(\+62|62|0)8[1-9][0-9]{6,10}$/.test(cleaned);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Gaya teks semantik tanpa kapsul pil berlebih (Zero-Pill Discipline).
 * Selalu dipasangkan dengan teks eksplisit agar tidak bergantung pada warna semata.
 */
export function getStatusTextClass(status: RegistrationStatus): string {
  switch (status) {
    case 'sudah_daftar_ulang':
    case 'diterima':
      return 'text-emerald-700 font-semibold';
    case 'terverifikasi':
    case 'mengikuti_seleksi':
      return 'text-sky-700 font-semibold';
    case 'menunggu_verifikasi':
    case 'cadangan':
      return 'text-amber-700 font-semibold';
    case 'berkas_belum_lengkap':
    case 'tidak_diterima':
      return 'text-rose-700 font-semibold';
    default:
      return 'text-slate-700 font-medium';
  }
}

export function getPaymentStatusTextClass(status: PaymentStatus): string {
  switch (status) {
    case 'lunas':
      return 'text-emerald-700 font-semibold';
    case 'menunggu_verifikasi':
      return 'text-amber-700 font-semibold';
    case 'ditolak':
      return 'text-rose-700 font-semibold';
    default:
      return 'text-slate-500 font-medium';
  }
}

export function isSameDayIso(isoA: string, isoB: string): boolean {
  return isoA.slice(0, 10) === isoB.slice(0, 10);
}
