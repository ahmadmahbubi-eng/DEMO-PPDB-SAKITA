import { AdminMenuKey, RoleId } from '../types/ppdb';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  description: string;
  allowedMenus: AdminMenuKey[];
  canEditApplicants: boolean;
  canDeleteApplicants: boolean;
  canVerifyDocuments: boolean;
  canScoreSelection: boolean;
  canDecideSelection: boolean;
  canVerifyPayments: boolean;
  canManageAnnouncements: boolean;
  canConfirmReRegistration: boolean;
  canExportReports: boolean;
  canManageUsers: boolean;
  canEditSettings: boolean;
}

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description:
      'Akses penuh ke seluruh modul, pengaturan white-label lembaga, manajemen pengguna, dan rekapitulasi sistem.',
    allowedMenus: [
      'dashboard',
      'pendaftar',
      'verifikasi',
      'seleksi',
      'pembayaran',
      'pengumuman',
      'daftar_ulang',
      'laporan',
      'pengguna',
      'pengaturan',
    ],
    canEditApplicants: true,
    canDeleteApplicants: true,
    canVerifyDocuments: true,
    canScoreSelection: true,
    canDecideSelection: true,
    canVerifyPayments: true,
    canManageAnnouncements: true,
    canConfirmReRegistration: true,
    canExportReports: true,
    canManageUsers: true,
    canEditSettings: true,
  },
  admin_lembaga: {
    id: 'admin_lembaga',
    label: 'Administrator Lembaga',
    shortLabel: 'Admin Lembaga',
    description:
      'Mengelola operasional PPDB lembaga, data pendaftar, pengumuman kelulusan, pengguna internal, dan pengaturan lembaga.',
    allowedMenus: [
      'dashboard',
      'pendaftar',
      'verifikasi',
      'seleksi',
      'pembayaran',
      'pengumuman',
      'daftar_ulang',
      'laporan',
      'pengguna',
      'pengaturan',
    ],
    canEditApplicants: true,
    canDeleteApplicants: true,
    canVerifyDocuments: true,
    canScoreSelection: true,
    canDecideSelection: true,
    canVerifyPayments: true,
    canManageAnnouncements: true,
    canConfirmReRegistration: true,
    canExportReports: true,
    canManageUsers: true,
    canEditSettings: true,
  },
  panitia_ppdb: {
    id: 'panitia_ppdb',
    label: 'Panitia PPDB',
    shortLabel: 'Panitia PPDB',
    description:
      'Bertanggung jawab atas pendataan pendaftar, verifikasi kelengkapan berkas, serta proses daftar ulang siswa.',
    allowedMenus: ['dashboard', 'pendaftar', 'verifikasi', 'daftar_ulang', 'laporan'],
    canEditApplicants: true,
    canDeleteApplicants: false,
    canVerifyDocuments: true,
    canScoreSelection: false,
    canDecideSelection: false,
    canVerifyPayments: false,
    canManageAnnouncements: false,
    canConfirmReRegistration: true,
    canExportReports: true,
    canManageUsers: false,
    canEditSettings: false,
  },
  tim_seleksi: {
    id: 'tim_seleksi',
    label: 'Tim Seleksi',
    shortLabel: 'Tim Seleksi',
    description:
      'Mengatur jadwal tes & wawancara, menginput nilai akademik, Al-Qur\'an, wawancara, serta menyusun rekap hasil seleksi.',
    allowedMenus: ['dashboard', 'pendaftar', 'seleksi', 'pengumuman'],
    canEditApplicants: false,
    canDeleteApplicants: false,
    canVerifyDocuments: false,
    canScoreSelection: true,
    canDecideSelection: true,
    canVerifyPayments: false,
    canManageAnnouncements: false,
    canConfirmReRegistration: false,
    canExportReports: false,
    canManageUsers: false,
    canEditSettings: false,
  },
  bendahara: {
    id: 'bendahara',
    label: 'Bendahara',
    shortLabel: 'Bendahara',
    description:
      'Memverifikasi bukti pembayaran biaya pendaftaran dan daftar ulang, menerbitkan kuitansi, serta memantau rekap keuangan.',
    allowedMenus: ['dashboard', 'pembayaran', 'daftar_ulang', 'laporan'],
    canEditApplicants: false,
    canDeleteApplicants: false,
    canVerifyDocuments: false,
    canScoreSelection: false,
    canDecideSelection: false,
    canVerifyPayments: true,
    canManageAnnouncements: false,
    canConfirmReRegistration: true,
    canExportReports: true,
    canManageUsers: false,
    canEditSettings: false,
  },
  pimpinan: {
    id: 'pimpinan',
    label: 'Pimpinan',
    shortLabel: 'Pimpinan',
    description:
      'Memantau statistik real-time penerimaan, penetapan pengumuman kelulusan, serta mengekspor laporan eksekutif.',
    allowedMenus: ['dashboard', 'pendaftar', 'seleksi', 'pembayaran', 'pengumuman', 'daftar_ulang', 'laporan'],
    canEditApplicants: false,
    canDeleteApplicants: false,
    canVerifyDocuments: false,
    canScoreSelection: false,
    canDecideSelection: true,
    canVerifyPayments: false,
    canManageAnnouncements: true,
    canConfirmReRegistration: false,
    canExportReports: true,
    canManageUsers: false,
    canEditSettings: false,
  },
  pendaftar: {
    id: 'pendaftar',
    label: 'Pendaftar',
    shortLabel: 'Pendaftar',
    description:
      'Akses portal publik untuk mengisi formulir pendaftaran, memeriksa status kelulusan, dan mengunggah bukti pembayaran.',
    allowedMenus: [],
    canEditApplicants: false,
    canDeleteApplicants: false,
    canVerifyDocuments: false,
    canScoreSelection: false,
    canDecideSelection: false,
    canVerifyPayments: false,
    canManageAnnouncements: false,
    canConfirmReRegistration: false,
    canExportReports: false,
    canManageUsers: false,
    canEditSettings: false,
  },
};

export const ADMIN_MENU_LABELS: Record<AdminMenuKey, string> = {
  dashboard: 'Dashboard',
  pendaftar: 'Data Pendaftar',
  verifikasi: 'Verifikasi Berkas',
  seleksi: 'Seleksi & Wawancara',
  pembayaran: 'Pembayaran',
  pengumuman: 'Pengumuman Kelulusan',
  daftar_ulang: 'Daftar Ulang',
  laporan: 'Laporan',
  pengguna: 'Manajemen Pengguna',
  pengaturan: 'Pengaturan Lembaga',
};

export function hasMenuAccess(role: RoleId, menu: AdminMenuKey): boolean {
  return ROLE_DEFINITIONS[role]?.allowedMenus.includes(menu) ?? false;
}
