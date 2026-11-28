import * as XLSX from 'xlsx';
import {
  Applicant,
  EducationLevelCode,
  InstitutionSettings,
  PAYMENT_STATUS_LABELS,
  STATUS_LABELS,
} from '../types/ppdb';
import { formatDateId, formatRupiah } from './formatters';

const VALID_LEVELS: EducationLevelCode[] = ['TK', 'SD', 'SMP', 'SMA', 'Madrasah', 'Pesantren'];

export function exportApplicantsToExcel(
  applicants: Applicant[],
  institutionName: string
): void {
  const rows = applicants.map((a, index) => ({
    No: index + 1,
    'Nomor Pendaftaran': a.registrationNumber,
    'Tanggal Daftar': formatDateId(a.createdAt),
    'Nama Lengkap': a.fullName,
    NISN: a.nisn || '-',
    'Jenis Kelamin': a.gender,
    'Tempat Lahir': a.birthPlace,
    'Tanggal Lahir': a.birthDate,
    'Asal Sekolah': a.previousSchool,
    'Jenjang Tujuan': a.targetLevel,
    Gelombang: a.waveName,
    Status: STATUS_LABELS[a.status],
    'Nama Ayah': a.fatherName,
    'Nama Ibu': a.motherName,
    'No. WhatsApp': a.whatsappNumber,
    Email: a.email,
    'Nilai Akhir Seleksi': a.selection.finalScore,
    'Pembayaran Pendaftaran': PAYMENT_STATUS_LABELS[a.payments.pendaftaran.status],
    'Pembayaran Daftar Ulang': PAYMENT_STATUS_LABELS[a.payments.daftar_ulang.status],
    'Daftar Ulang': a.reRegistrationConfirmed ? 'Sudah' : 'Belum',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Pendaftar');
  const safeName = institutionName.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 28);
  XLSX.writeFile(workbook, `Data_Pendaftar_${safeName}.xlsx`);
}

export function exportFullReportExcel(
  applicants: Applicant[],
  settings: InstitutionSettings
): void {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Ringkasan per Jenjang
  const summaryRows = settings.levels
    .filter((l) => l.active)
    .map((level) => {
      const group = applicants.filter((a) => a.targetLevel === level.code);
      const accepted = group.filter(
        (a) => a.status === 'diterima' || a.status === 'sudah_daftar_ulang'
      ).length;
      const reReg = group.filter((a) => a.status === 'sudah_daftar_ulang').length;
      const regRevenue = group
        .filter((a) => a.payments.pendaftaran.status === 'lunas')
        .reduce((sum, a) => sum + a.payments.pendaftaran.amount, 0);
      const duRevenue = group
        .filter((a) => a.payments.daftar_ulang.status === 'lunas')
        .reduce((sum, a) => sum + a.payments.daftar_ulang.amount, 0);
      return {
        Jenjang: level.name,
        Kuota: level.quota,
        'Total Pendaftar': group.length,
        Terverifikasi: group.filter(
          (a) =>
            a.status !== 'menunggu_verifikasi' && a.status !== 'berkas_belum_lengkap'
        ).length,
        Diterima: accepted,
        'Sudah Daftar Ulang': reReg,
        'Sisa Kuota': Math.max(0, level.quota - reReg),
        'Realisasi Biaya Pendaftaran': formatRupiah(regRevenue),
        'Realisasi Biaya Daftar Ulang': formatRupiah(duRevenue),
      };
    });
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(summaryRows),
    'Ringkasan Jenjang'
  );

  // Sheet 2: Data Pendaftar
  const applicantRows = applicants.map((a, idx) => ({
    No: idx + 1,
    'No. Pendaftaran': a.registrationNumber,
    'Nama Lengkap': a.fullName,
    Jenjang: a.targetLevel,
    'Asal Sekolah': a.previousSchool,
    Status: STATUS_LABELS[a.status],
    'Nilai Akhir': a.selection.finalScore,
    'No. WhatsApp': a.whatsappNumber,
  }));
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(applicantRows),
    'Data Pendaftar'
  );

  // Sheet 3: Rekap Pembayaran
  const paymentRows = applicants.map((a) => ({
    'No. Pendaftaran': a.registrationNumber,
    'Nama Siswa': a.fullName,
    Jenjang: a.targetLevel,
    'Biaya Pendaftaran': a.payments.pendaftaran.amount,
    'Status Pendaftaran': PAYMENT_STATUS_LABELS[a.payments.pendaftaran.status],
    'No. Kuitansi Pendaftaran': a.payments.pendaftaran.receiptNumber || '-',
    'Biaya Daftar Ulang': a.payments.daftar_ulang.amount,
    'Status Daftar Ulang': PAYMENT_STATUS_LABELS[a.payments.daftar_ulang.status],
    'No. Kuitansi Daftar Ulang': a.payments.daftar_ulang.receiptNumber || '-',
  }));
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(paymentRows),
    'Rekap Pembayaran'
  );

  XLSX.writeFile(workbook, `Laporan_PPDB_${settings.academicYear.replace('/', '-')}.xlsx`);
}

export function downloadImportTemplateExcel(): void {
  const sampleRows = [
    {
      'Nama Lengkap': 'Contoh Siswa Pertama',
      NISN: '0139988771',
      'Jenis Kelamin': 'Laki-laki',
      'Tempat Lahir': 'Depok',
      'Tanggal Lahir': '2014-05-10',
      Alamat: 'Jl. Contoh Pendidikan No. 10, Depok',
      'Asal Sekolah': 'SDIT Contoh Nusantara',
      'Jenjang Tujuan': 'SMP',
      'Nama Ayah': 'Bapak Contoh',
      'Nama Ibu': 'Ibu Contoh',
      Pekerjaan: 'Karyawan Swasta',
      'No. WhatsApp': '081200001122',
      Email: 'contoh.ortu@contoh.id',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Impor PPDB');
  XLSX.writeFile(wb, 'Template_Impor_Pendaftar_SAKITA.xlsx');
}

export async function parseImportedExcelFile(
  file: File,
  settings: InstitutionSettings
): Promise<{
  ok: boolean;
  applicants?: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>[];
  error?: string;
}> {
  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { ok: false, error: 'File Excel tidak memiliki lembar kerja (sheet).' };
    }
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[firstSheetName]
    );
    if (rawRows.length === 0) {
      return { ok: false, error: 'File Excel kosong. Gunakan template impor yang tersedia.' };
    }

    const activeWave = settings.waves.find((w) => w.active)?.name || 'Gelombang 1';
    const parsed: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>[] = [];

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const fullName = String(row['Nama Lengkap'] ?? row['nama_lengkap'] ?? '').trim();
      if (!fullName) continue;

      const rawLevel = String(row['Jenjang Tujuan'] ?? row['jenjang'] ?? 'SD').trim();
      const targetLevel: EducationLevelCode = VALID_LEVELS.includes(
        rawLevel as EducationLevelCode
      )
        ? (rawLevel as EducationLevelCode)
        : 'SD';

      const levelCfg =
        settings.levels.find((l) => l.code === targetLevel) || settings.levels[0];

      const rawGender = String(row['Jenis Kelamin'] ?? 'Laki-laki').trim();
      const gender: 'Laki-laki' | 'Perempuan' =
        rawGender.toLowerCase().includes('perempuan') || rawGender.toLowerCase() === 'p'
          ? 'Perempuan'
          : 'Laki-laki';

      parsed.push({
        waveName: activeWave,
        status: 'menunggu_verifikasi',
        fullName,
        nisn: String(row['NISN'] ?? '').trim(),
        gender,
        birthPlace: String(row['Tempat Lahir'] ?? 'Jakarta').trim(),
        birthDate: String(row['Tanggal Lahir'] ?? '2014-01-01').trim(),
        address: String(row['Alamat'] ?? 'Alamat simulasi dari impor Excel').trim(),
        previousSchool: String(row['Asal Sekolah'] ?? '-').trim(),
        targetLevel,
        fatherName: String(row['Nama Ayah'] ?? '-').trim(),
        motherName: String(row['Nama Ibu'] ?? '-').trim(),
        guardianName: String(row['Nama Wali'] ?? '').trim(),
        parentOccupation: String(row['Pekerjaan'] ?? '-').trim(),
        whatsappNumber: String(row['No. WhatsApp'] ?? '081200000000').trim(),
        email: String(row['Email'] ?? 'impor@contoh.id').trim(),
        documents: [
          {
            key: 'pas_foto',
            label: 'Pas Foto 3×4',
            required: true,
            fileName: null,
            fileSizeKb: null,
            uploadedAt: null,
            status: 'belum_unggah',
          },
          {
            key: 'kartu_keluarga',
            label: 'Kartu Keluarga (KK)',
            required: true,
            fileName: null,
            fileSizeKb: null,
            uploadedAt: null,
            status: 'belum_unggah',
          },
          {
            key: 'akta_kelahiran',
            label: 'Akta Kelahiran',
            required: true,
            fileName: null,
            fileSizeKb: null,
            uploadedAt: null,
            status: 'belum_unggah',
          },
          {
            key: 'ijazah_rapor',
            label: 'Ijazah / Rapor Terakhir',
            required: false,
            fileName: null,
            fileSizeKb: null,
            uploadedAt: null,
            status: 'belum_unggah',
          },
        ],
        verificationNotes: 'Diimpor dari berkas Excel. Dokumen persyaratan belum diunggah.',
        selection: {
          selectionSchedule: '',
          interviewSchedule: '',
          room: '',
          scores: {},
          finalScore: 0,
          notes: '',
        },
        payments: {
          pendaftaran: {
            id: `pay-imp-reg-${Date.now()}-${i}`,
            type: 'pendaftaran',
            amount: levelCfg?.registrationFee ?? 300000,
            status: 'belum_bayar',
            method: '-',
            proofFileName: null,
            uploadedAt: null,
            verifiedBy: null,
            verifiedAt: null,
            receiptNumber: null,
            notes: '',
          },
          daftar_ulang: {
            id: `pay-imp-du-${Date.now()}-${i}`,
            type: 'daftar_ulang',
            amount: levelCfg?.reRegistrationFee ?? 5000000,
            status: 'belum_bayar',
            method: '-',
            proofFileName: null,
            uploadedAt: null,
            verifiedBy: null,
            verifiedAt: null,
            receiptNumber: null,
            notes: '',
          },
        },
        reRegistrationConfirmed: false,
      });
    }

    if (parsed.length === 0) {
      return {
        ok: false,
        error: 'Tidak ada baris valid yang ditemukan. Pastikan kolom "Nama Lengkap" terisi.',
      };
    }

    return { ok: true, applicants: parsed };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Gagal membaca berkas Excel: ${err.message}`
          : 'Format berkas tidak valid. Gunakan .xlsx atau .csv.',
    };
  }
}
