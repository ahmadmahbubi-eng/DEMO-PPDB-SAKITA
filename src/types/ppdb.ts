export type RoleId =
  | 'super_admin'
  | 'admin_lembaga'
  | 'panitia_ppdb'
  | 'tim_seleksi'
  | 'bendahara'
  | 'pimpinan'
  | 'pendaftar';

export type AdminMenuKey =
  | 'dashboard'
  | 'pendaftar'
  | 'verifikasi'
  | 'seleksi'
  | 'pembayaran'
  | 'pengumuman'
  | 'daftar_ulang'
  | 'laporan'
  | 'pengguna'
  | 'pengaturan';

export type RegistrationStatus =
  | 'menunggu_verifikasi'
  | 'berkas_belum_lengkap'
  | 'terverifikasi'
  | 'mengikuti_seleksi'
  | 'diterima'
  | 'cadangan'
  | 'tidak_diterima'
  | 'sudah_daftar_ulang';

export type EducationLevelCode =
  | 'TK'
  | 'SD'
  | 'SMP'
  | 'SMA'
  | 'Madrasah'
  | 'Pesantren';

export type PaymentStatus =
  | 'belum_bayar'
  | 'menunggu_verifikasi'
  | 'lunas'
  | 'ditolak';

export type PaymentType = 'pendaftaran' | 'daftar_ulang';

export type DocumentItemStatus = 'belum_unggah' | 'menunggu' | 'valid' | 'perlu_perbaikan';

export interface DocumentItem {
  key: 'pas_foto' | 'kartu_keluarga' | 'akta_kelahiran' | 'ijazah_rapor';
  label: string;
  required: boolean;
  fileName: string | null;
  fileSizeKb: number | null;
  uploadedAt: string | null;
  status: DocumentItemStatus;
  note?: string;
}

export interface SelectionComponent {
  id: string;
  name: string;
  weight: number; // percentage, sum must equal 100
  description: string;
  active: boolean;
}

export interface SelectionRecord {
  selectionSchedule: string; // YYYY-MM-DD HH:mm
  interviewSchedule: string; // YYYY-MM-DD HH:mm
  room: string;
  scores: Record<string, number>; // componentId -> 0..100
  finalScore: number;
  notes: string;
  evaluatedBy?: string;
  evaluatedAt?: string;
}

export interface PaymentItem {
  id: string;
  type: PaymentType;
  amount: number;
  status: PaymentStatus;
  method: string;
  proofFileName: string | null;
  uploadedAt: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  receiptNumber: string | null;
  notes: string;
}

export interface Applicant {
  id: string;
  registrationNumber: string; // e.g. SKT-2026-0001
  createdAt: string; // ISO string
  waveName: string;
  status: RegistrationStatus;

  // Tahap 1: Data calon siswa
  fullName: string;
  nisn: string;
  gender: 'Laki-laki' | 'Perempuan';
  birthPlace: string;
  birthDate: string; // YYYY-MM-DD
  address: string;
  previousSchool: string;
  targetLevel: EducationLevelCode;

  // Tahap 2: Data orang tua / wali
  fatherName: string;
  motherName: string;
  guardianName: string;
  parentOccupation: string;
  whatsappNumber: string;
  email: string;

  // Tahap 3: Dokumen persyaratan
  documents: DocumentItem[];
  verificationNotes: string;
  verifiedBy?: string;
  verifiedAt?: string;

  // Seleksi & Wawancara
  selection: SelectionRecord;

  // Pembayaran
  payments: {
    pendaftaran: PaymentItem;
    daftar_ulang: PaymentItem;
  };

  // Daftar Ulang
  reRegistrationConfirmed: boolean;
  reRegistrationDate?: string;
  reRegistrationNotes?: string;
}

export interface LevelConfig {
  code: EducationLevelCode;
  name: string;
  subtitle: string;
  description: string;
  active: boolean;
  quota: number;
  registrationFee: number;
  reRegistrationFee: number;
  monthlyFeeEstimate: number;
  highlights: string[];
}

export interface RegistrationWave {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  selectionDate: string;
  announcementDate: string;
  active: boolean;
}

export interface ScheduleItem {
  id: string;
  stage: string;
  dateRange: string;
  description: string;
}

export interface AdvantageItem {
  id: string;
  title: string;
  description: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface AnnouncementConfig {
  isPublished: boolean;
  publishAt: string; // YYYY-MM-DDTHH:mm
  letterNumberPrefix: string;
  principalName: string;
  principalTitle: string;
  reRegistrationDeadline: string;
  generalMessage: string;
}

export interface InstitutionSettings {
  whiteLabelMode: boolean; // true = sembunyikan atribusi SAKITA pada halaman publik
  institutionName: string;
  institutionSubtitle: string;
  tagline: string;
  logoDataUrl: string | null;
  logoInitials: string;
  address: string;
  whatsappNumber: string;
  email: string;
  academicYear: string;
  primaryColor: string;
  accentColor: string;

  // Konten Landing Page
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  profileTitle: string;
  profileDescription: string;
  profileVision: string;
  accreditationLabel: string;
  establishedYear: string;

  levels: LevelConfig[];
  waves: RegistrationWave[];
  schedules: ScheduleItem[];
  requirements: string[];
  advantages: AdvantageItem[];
  faqs: FaqItem[];
  selectionComponents: SelectionComponent[];
  announcement: AnnouncementConfig;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  active: boolean;
  department: string;
  lastActive: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: RoleId;
  action: string;
  detail: string;
  category: 'pendaftaran' | 'verifikasi' | 'seleksi' | 'pembayaran' | 'pengumuman' | 'pengaturan';
}

export interface PpdbDataset {
  applicants: Applicant[];
  settings: InstitutionSettings;
  users: SystemUser[];
  activities: ActivityLog[];
}

export interface RepositoryResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  menunggu_verifikasi: 'Menunggu Verifikasi',
  berkas_belum_lengkap: 'Berkas Belum Lengkap',
  terverifikasi: 'Terverifikasi',
  mengikuti_seleksi: 'Mengikuti Seleksi',
  diterima: 'Diterima',
  cadangan: 'Cadangan',
  tidak_diterima: 'Tidak Diterima',
  sudah_daftar_ulang: 'Sudah Daftar Ulang',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  belum_bayar: 'Belum Bayar',
  menunggu_verifikasi: 'Menunggu Verifikasi',
  lunas: 'Lunas Terverifikasi',
  ditolak: 'Ditolak / Perlu Revisi',
};
