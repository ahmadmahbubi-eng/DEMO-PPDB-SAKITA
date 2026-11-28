import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import {
  Applicant,
  EducationLevelCode,
  PAYMENT_STATUS_LABELS,
  RegistrationStatus,
  STATUS_LABELS,
} from '../../types/ppdb';
import {
  downloadImportTemplateExcel,
  exportApplicantsToExcel,
  parseImportedExcelFile,
} from '../../utils/excelHelper';
import {
  formatDateId,
  formatRupiah,
  formatShortDate,
  getPaymentStatusTextClass,
  getStatusTextClass,
  isValidEmail,
  isValidIndonesianPhone,
} from '../../utils/formatters';
import { ConfirmModal } from '../shared/ConfirmModal';

interface ApplicantsModuleProps {
  onPrintBukti: (applicant: Applicant) => void;
}

const ALL_STATUSES: RegistrationStatus[] = [
  'menunggu_verifikasi',
  'berkas_belum_lengkap',
  'terverifikasi',
  'mengikuti_seleksi',
  'diterima',
  'cadangan',
  'tidak_diterima',
  'sudah_daftar_ulang',
];

const PAGE_SIZE = 8;

interface ApplicantFormDraft {
  id?: string;
  fullName: string;
  nisn: string;
  gender: 'Laki-laki' | 'Perempuan';
  birthPlace: string;
  birthDate: string;
  address: string;
  previousSchool: string;
  targetLevel: EducationLevelCode;
  status: RegistrationStatus;
  fatherName: string;
  motherName: string;
  guardianName: string;
  parentOccupation: string;
  whatsappNumber: string;
  email: string;
}

export const ApplicantsModule: React.FC<ApplicantsModuleProps> = ({ onPrintBukti }) => {
  const {
    applicants,
    settings,
    session,
    addApplicant,
    updateApplicant,
    deleteApplicant,
    importApplicantsBatch,
    notify,
  } = usePpdb();

  const perms = ROLE_DEFINITIONS[session.role];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  const [detailApplicant, setDetailApplicant] = useState<Applicant | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Applicant | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [draft, setDraft] = useState<ApplicantFormDraft>({
    fullName: '',
    nisn: '',
    gender: 'Laki-laki',
    birthPlace: '',
    birthDate: '2014-01-15',
    address: '',
    previousSchool: '',
    targetLevel: 'SD',
    status: 'menunggu_verifikasi',
    fatherName: '',
    motherName: '',
    guardianName: '',
    parentOccupation: '',
    whatsappNumber: '',
    email: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applicants.filter((a) => {
      if (levelFilter !== 'ALL' && a.targetLevel !== levelFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.registrationNumber.toLowerCase().includes(q) ||
        a.nisn.toLowerCase().includes(q) ||
        a.previousSchool.toLowerCase().includes(q) ||
        a.whatsappNumber.toLowerCase().includes(q)
      );
    });
  }, [applicants, levelFilter, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openCreateModal = () => {
    const firstActive = settings.levels.find((l) => l.active)?.code || 'SD';
    setDraft({
      fullName: '',
      nisn: '',
      gender: 'Laki-laki',
      birthPlace: '',
      birthDate: '2014-05-10',
      address: '',
      previousSchool: '',
      targetLevel: firstActive,
      status: 'menunggu_verifikasi',
      fatherName: '',
      motherName: '',
      guardianName: '',
      parentOccupation: '',
      whatsappNumber: '',
      email: '',
    });
    setFormErrors({});
    setModalMode('create');
  };

  const openEditModal = (a: Applicant) => {
    setDraft({
      id: a.id,
      fullName: a.fullName,
      nisn: a.nisn,
      gender: a.gender,
      birthPlace: a.birthPlace,
      birthDate: a.birthDate,
      address: a.address,
      previousSchool: a.previousSchool,
      targetLevel: a.targetLevel,
      status: a.status,
      fatherName: a.fatherName,
      motherName: a.motherName,
      guardianName: a.guardianName,
      parentOccupation: a.parentOccupation,
      whatsappNumber: a.whatsappNumber,
      email: a.email,
    });
    setFormErrors({});
    setModalMode('edit');
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (draft.fullName.trim().length < 3) errs.fullName = 'Nama lengkap minimal 3 karakter.';
    if (!draft.birthPlace.trim()) errs.birthPlace = 'Tempat lahir wajib diisi.';
    if (!draft.birthDate) errs.birthDate = 'Tanggal lahir wajib diisi.';
    if (!draft.fatherName.trim()) errs.fatherName = 'Nama ayah wajib diisi.';
    if (!isValidIndonesianPhone(draft.whatsappNumber))
      errs.whatsappNumber = 'Nomor WhatsApp tidak valid.';
    if (!isValidEmail(draft.email)) errs.email = 'Alamat email tidak valid.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (modalMode === 'create') {
      const levelCfg =
        settings.levels.find((l) => l.code === draft.targetLevel) || settings.levels[0];
      const activeWave = settings.waves.find((w) => w.active)?.name || 'Gelombang 1';
      const res = await addApplicant({
        waveName: activeWave,
        status: draft.status,
        fullName: draft.fullName.trim(),
        nisn: draft.nisn.trim(),
        gender: draft.gender,
        birthPlace: draft.birthPlace.trim(),
        birthDate: draft.birthDate,
        address: draft.address.trim() || '-',
        previousSchool: draft.previousSchool.trim() || '-',
        targetLevel: draft.targetLevel,
        fatherName: draft.fatherName.trim(),
        motherName: draft.motherName.trim() || '-',
        guardianName: draft.guardianName.trim(),
        parentOccupation: draft.parentOccupation.trim() || '-',
        whatsappNumber: draft.whatsappNumber.trim(),
        email: draft.email.trim(),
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
        verificationNotes: 'Ditambahkan manual oleh panitia.',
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
            id: `pay-reg-${Date.now()}`,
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
            id: `pay-du-${Date.now()}`,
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
        reRegistrationConfirmed: draft.status === 'sudah_daftar_ulang',
      });
      if (res.ok) {
        notify('success', 'Pendaftar Ditambahkan', `Nomor: ${res.data?.registrationNumber}`);
        setModalMode(null);
      }
    } else if (modalMode === 'edit' && draft.id) {
      const existing = applicants.find((a) => a.id === draft.id);
      if (!existing) return;
      const updated: Applicant = {
        ...existing,
        fullName: draft.fullName.trim(),
        nisn: draft.nisn.trim(),
        gender: draft.gender,
        birthPlace: draft.birthPlace.trim(),
        birthDate: draft.birthDate,
        address: draft.address.trim(),
        previousSchool: draft.previousSchool.trim(),
        targetLevel: draft.targetLevel,
        status: draft.status,
        fatherName: draft.fatherName.trim(),
        motherName: draft.motherName.trim(),
        guardianName: draft.guardianName.trim(),
        parentOccupation: draft.parentOccupation.trim(),
        whatsappNumber: draft.whatsappNumber.trim(),
        email: draft.email.trim(),
      };
      const res = await updateApplicant(updated, {
        action: 'Data Pendaftar Diperbarui',
        detail: `Perubahan profil ${updated.fullName} (${updated.registrationNumber}).`,
        category: 'pendaftaran',
      });
      if (res.ok) {
        notify('success', 'Perubahan Tersimpan', `Profil ${updated.fullName} diperbarui.`);
        setModalMode(null);
      }
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await parseImportedExcelFile(file, settings);
    e.target.value = '';
    if (!parsed.ok || !parsed.applicants) {
      notify('error', 'Gagal Membaca Excel', parsed.error);
      return;
    }
    await importApplicantsBatch(parsed.applicants);
  };

  return (
    <div className="space-y-6">
      {/* Header & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Data Pendaftar</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Menampilkan {filtered.length} dari {applicants.length} total pendaftar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadImportTemplateExcel()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Template Excel
          </button>

          {perms.canEditApplicants && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                Impor Excel
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={handleImportFile}
              />
            </>
          )}

          <button
            type="button"
            onClick={() => {
              exportApplicantsToExcel(filtered, settings.institutionName);
              notify('success', 'Ekspor Excel Selesai', 'Berkas .xlsx sedang diunduh.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor Excel
          </button>

          {perms.canEditApplicants && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Pendaftar
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama siswa, no. pendaftaran, NISN, asal sekolah..."
            className="w-full pl-10 pr-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter jenjang"
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">Semua Jenjang</option>
            {settings.levels.map((l) => (
              <option key={l.code} value={l.code}>
                Jenjang {l.code}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter status pendaftaran"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">Semua Status</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">No. Pendaftaran</th>
                <th className="py-3 px-4">Calon Peserta Didik</th>
                <th className="py-3 px-4 whitespace-nowrap">Jenjang</th>
                <th className="py-3 px-4 whitespace-nowrap">Tanggal Daftar</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-slate-500">
                    <p className="font-medium text-slate-700">
                      Tidak ada data pendaftar yang cocok dengan filter saat ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setLevelFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="mt-2 text-xs font-semibold text-slate-900 underline cursor-pointer"
                    >
                      Atur ulang filter pencarian
                    </button>
                  </td>
                </tr>
              ) : (
                paginated.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {a.registrationNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{a.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {a.previousSchool} · {a.whatsappNumber}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {a.targetLevel}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                      {formatShortDate(a.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span className={getStatusTextClass(a.status)}>
                        {STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailApplicant(a)}
                          title="Lihat detail profil"
                          className="p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintBukti(a)}
                          title="Cetak bukti pendaftaran"
                          className="p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        {perms.canEditApplicants && (
                          <button
                            type="button"
                            onClick={() => openEditModal(a)}
                            title="Edit data pendaftar"
                            className="p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                        {perms.canDeleteApplicants && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(a)}
                            title="Hapus data pendaftar"
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Halaman {safePage} dari {totalPages} ({filtered.length} pendaftar)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-medium disabled:opacity-40 hover:bg-slate-100 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-medium disabled:opacity-40 hover:bg-slate-100 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      {/* Detail Slide-Over Drawer */}
      {detailApplicant && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <p className="text-xs font-mono-tabular text-slate-500">
                  {detailApplicant.registrationNumber} · {detailApplicant.targetLevel}
                </p>
                <h3 className="text-base font-bold text-slate-900">{detailApplicant.fullName}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPrintBukti(detailApplicant)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak Bukti
                </button>
                <button
                  type="button"
                  onClick={() => setDetailApplicant(null)}
                  className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500">Status Pendaftaran</span>
                <span className={`text-sm ${getStatusTextClass(detailApplicant.status)}`}>
                  {STATUS_LABELS[detailApplicant.status]}
                </span>
              </div>

              <section className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500 border-b border-slate-200 pb-1.5">
                  Biodata Calon Siswa
                </h4>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">NISN</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                      {detailApplicant.nisn || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Jenis Kelamin</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">{detailApplicant.gender}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Tempat, Tanggal Lahir</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {detailApplicant.birthPlace}, {formatDateId(detailApplicant.birthDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Asal Sekolah</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {detailApplicant.previousSchool}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Alamat</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">{detailApplicant.address}</dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500 border-b border-slate-200 pb-1.5">
                  Orang Tua / Wali
                </h4>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Nama Ayah</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {detailApplicant.fatherName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Nama Ibu</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {detailApplicant.motherName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">WhatsApp</dt>
                    <dd className="font-mono-tabular font-medium text-slate-900 mt-0.5">
                      {detailApplicant.whatsappNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">{detailApplicant.email}</dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500 border-b border-slate-200 pb-1.5">
                  Ringkasan Seleksi &amp; Pembayaran
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200">
                    <p className="text-slate-500">Nilai Akhir Seleksi</p>
                    <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                      {detailApplicant.selection.finalScore.toFixed(1)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200">
                    <p className="text-slate-500">Biaya Pendaftaran</p>
                    <p className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                      {formatRupiah(detailApplicant.payments.pendaftaran.amount)}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${getPaymentStatusTextClass(
                        detailApplicant.payments.pendaftaran.status
                      )}`}
                    >
                      {PAYMENT_STATUS_LABELS[detailApplicant.payments.pendaftaran.status]}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'create' ? 'Tambah Data Pendaftar Baru' : 'Edit Data Pendaftar'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDraft} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap Calon Siswa *
                  </label>
                  <input
                    type="text"
                    value={draft.fullName}
                    onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {formErrors.fullName && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenjang Tujuan *
                  </label>
                  <select
                    value={draft.targetLevel}
                    onChange={(e) =>
                      setDraft({ ...draft, targetLevel: e.target.value as EducationLevelCode })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {settings.levels.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name} ({l.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Pendaftaran *
                  </label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({ ...draft, status: e.target.value as RegistrationStatus })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NISN</label>
                  <input
                    type="text"
                    value={draft.nisn}
                    onChange={(e) => setDraft({ ...draft, nisn: e.target.value.replace(/\D/g, '') })}
                    maxLength={10}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={draft.gender}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        gender: e.target.value as 'Laki-laki' | 'Perempuan',
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tempat Lahir *
                  </label>
                  <input
                    type="text"
                    value={draft.birthPlace}
                    onChange={(e) => setDraft({ ...draft, birthPlace: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {formErrors.birthPlace && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.birthPlace}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Lahir *
                  </label>
                  <input
                    type="date"
                    value={draft.birthDate}
                    onChange={(e) => setDraft({ ...draft, birthDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asal Sekolah
                  </label>
                  <input
                    type="text"
                    value={draft.previousSchool}
                    onChange={(e) => setDraft({ ...draft, previousSchool: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
                  <input
                    type="text"
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Ayah *
                  </label>
                  <input
                    type="text"
                    value={draft.fatherName}
                    onChange={(e) => setDraft({ ...draft, fatherName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {formErrors.fatherName && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.fatherName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Ibu
                  </label>
                  <input
                    type="text"
                    value={draft.motherName}
                    onChange={(e) => setDraft({ ...draft, motherName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. WhatsApp *
                  </label>
                  <input
                    type="text"
                    value={draft.whatsappNumber}
                    onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                  {formErrors.whatsappNumber && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.whatsappNumber}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Pendaftar?"
        description={
          deleteTarget
            ? `Data atas nama ${deleteTarget.fullName} (${deleteTarget.registrationNumber}) akan dihapus secara permanen dari penyimpanan demo.`
            : ''
        }
        confirmLabel="Hapus Pendaftar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteApplicant(deleteTarget.id, deleteTarget.fullName);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
