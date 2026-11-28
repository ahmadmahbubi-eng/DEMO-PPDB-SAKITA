import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Printer,
  Upload,
} from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { Applicant, DocumentItem, EducationLevelCode } from '../../types/ppdb';
import {
  formatDateId,
  formatRupiah,
  isValidEmail,
  isValidIndonesianPhone,
} from '../../utils/formatters';
import { BrandMark } from '../shared/BrandMark';

interface RegistrationWizardProps {
  preselectedLevel?: EducationLevelCode;
  onBack: () => void;
  onPrintApplicant: (applicant: Applicant) => void;
  onGoToStatusCheck: (regNumber?: string) => void;
}

interface FormState {
  fullName: string;
  nisn: string;
  gender: 'Laki-laki' | 'Perempuan';
  birthPlace: string;
  birthDate: string;
  address: string;
  previousSchool: string;
  targetLevel: EducationLevelCode;
  fatherName: string;
  motherName: string;
  guardianName: string;
  parentOccupation: string;
  whatsappNumber: string;
  email: string;
  documents: DocumentItem[];
  agreedPrivacy: boolean;
}

const STEP_LABELS = [
  'Data Calon Siswa',
  'Data Orang Tua / Wali',
  'Dokumen Persyaratan',
  'Konfirmasi',
];

function createInitialDocs(): DocumentItem[] {
  return [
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
      label: 'Ijazah atau Rapor Terakhir (jika diperlukan)',
      required: false,
      fileName: null,
      fileSizeKb: null,
      uploadedAt: null,
      status: 'belum_unggah',
    },
  ];
}

export const RegistrationWizard: React.FC<RegistrationWizardProps> = ({
  preselectedLevel,
  onBack,
  onPrintApplicant,
  onGoToStatusCheck,
}) => {
  const { settings, addApplicant, notify } = usePpdb();
  const activeLevels = useMemo(() => settings.levels.filter((l) => l.active), [settings.levels]);
  const defaultLevel =
    preselectedLevel && activeLevels.some((l) => l.code === preselectedLevel)
      ? preselectedLevel
      : activeLevels[0]?.code || 'SD';

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdApplicant, setCreatedApplicant] = useState<Applicant | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<FormState>({
    fullName: '',
    nisn: '',
    gender: 'Laki-laki',
    birthPlace: '',
    birthDate: '',
    address: '',
    previousSchool: '',
    targetLevel: defaultLevel,
    fatherName: '',
    motherName: '',
    guardianName: '',
    parentOccupation: '',
    whatsappNumber: '',
    email: '',
    documents: createInitialDocs(),
    agreedPrivacy: false,
  });

  const selectedLevelCfg = useMemo(
    () => settings.levels.find((l) => l.code === form.targetLevel) ?? activeLevels[0],
    [activeLevels, form.targetLevel, settings.levels]
  );

  const fillDemoSample = () => {
    setForm((prev) => ({
      ...prev,
      fullName: 'Muhammad Arkan Al-Faruq (Contoh)',
      nisn: '0145678921',
      gender: 'Laki-laki',
      birthPlace: 'Depok',
      birthDate: '2014-08-17',
      address: 'Jl. Contoh Keadilan No. 24, Pancoran Mas, Depok',
      previousSchool: 'SDIT Contoh Cendekia',
      fatherName: 'Bapak Fulan Pratama',
      motherName: 'Ibu Rahmah Hidayati',
      guardianName: '',
      parentOccupation: 'Pegawai Swasta',
      whatsappNumber: '081299008877',
      email: 'orangtua.contoh@contoh.id',
      documents: prev.documents.map((d) => ({
        ...d,
        fileName: `simulasi_${d.key}.${d.key === 'pas_foto' ? 'jpg' : 'pdf'}`,
        fileSizeKb: d.key === 'pas_foto' ? 210 : 540,
        uploadedAt: new Date().toISOString(),
        status: 'menunggu',
      })),
    }));
    setErrors({});
    notify('info', 'Data Contoh Diisikan', 'Gunakan data simulasi ini untuk menguji alur PPDB.');
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (form.fullName.trim().length < 3) {
        nextErrors.fullName = 'Nama lengkap calon siswa wajib diisi minimal 3 karakter.';
      }
      if (form.nisn.trim() && !/^\d{10}$/.test(form.nisn.trim())) {
        nextErrors.nisn = 'NISN harus berupa 10 digit angka apabila diisi.';
      }
      if (!form.birthPlace.trim()) {
        nextErrors.birthPlace = 'Tempat lahir wajib diisi.';
      }
      if (!form.birthDate) {
        nextErrors.birthDate = 'Tanggal lahir wajib diisi.';
      }
      if (form.address.trim().length < 8) {
        nextErrors.address = 'Alamat lengkap wajib diisi dengan jelas.';
      }
      if (!form.previousSchool.trim() && form.targetLevel !== 'TK') {
        nextErrors.previousSchool = 'Asal sekolah wajib diisi untuk jenjang ini.';
      }
    }

    if (targetStep === 2) {
      if (form.fatherName.trim().length < 2) {
        nextErrors.fatherName = 'Nama ayah wajib diisi.';
      }
      if (form.motherName.trim().length < 2) {
        nextErrors.motherName = 'Nama ibu wajib diisi.';
      }
      if (!form.parentOccupation.trim()) {
        nextErrors.parentOccupation = 'Pekerjaan orang tua / wali wajib diisi.';
      }
      if (!isValidIndonesianPhone(form.whatsappNumber)) {
        nextErrors.whatsappNumber =
          'Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890).';
      }
      if (!isValidEmail(form.email)) {
        nextErrors.email = 'Format alamat email tidak valid.';
      }
    }

    if (targetStep === 3) {
      const missingRequired = form.documents.filter((d) => d.required && !d.fileName);
      if (missingRequired.length > 0) {
        nextErrors.documents = `Harap lampirkan berkas simulasi wajib: ${missingRequired
          .map((d) => d.label)
          .join(', ')}.`;
      }
    }

    if (targetStep === 4) {
      if (!form.agreedPrivacy) {
        nextErrors.agreedPrivacy =
          'Anda harus menyetujui pernyataan kebenaran data & kebijakan privasi sebelum mengirim.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAttachDemoDoc = (key: DocumentItem['key'], customFile?: File) => {
    setForm((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.key === key
          ? {
              ...doc,
              fileName: customFile
                ? customFile.name
                : `simulasi_${key}_${Date.now().toString().slice(-4)}.${
                    key === 'pas_foto' ? 'jpg' : 'pdf'
                  }`,
              fileSizeKb: customFile ? Math.max(12, Math.round(customFile.size / 1024)) : 320,
              uploadedAt: new Date().toISOString(),
              status: 'menunggu',
            }
          : doc
      ),
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.documents;
      return copy;
    });
  };

  const handleAttachAllDemoDocs = () => {
    setForm((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) => ({
        ...doc,
        fileName: `simulasi_${doc.key}.${doc.key === 'pas_foto' ? 'jpg' : 'pdf'}`,
        fileSizeKb: doc.key === 'pas_foto' ? 215 : 512,
        uploadedAt: new Date().toISOString(),
        status: 'menunggu',
      })),
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.documents;
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(4)) return;

    setSubmitting(true);
    setSubmitError(null);

    const activeWave = settings.waves.find((w) => w.active)?.name || 'Gelombang 1';
    const regFee = selectedLevelCfg?.registrationFee ?? 300000;
    const reRegFee = selectedLevelCfg?.reRegistrationFee ?? 5000000;

    const result = await addApplicant(
      {
        waveName: activeWave,
        status: 'menunggu_verifikasi',
        fullName: form.fullName.trim(),
        nisn: form.nisn.trim(),
        gender: form.gender,
        birthPlace: form.birthPlace.trim(),
        birthDate: form.birthDate,
        address: form.address.trim(),
        previousSchool: form.previousSchool.trim() || '-',
        targetLevel: form.targetLevel,
        fatherName: form.fatherName.trim(),
        motherName: form.motherName.trim(),
        guardianName: form.guardianName.trim(),
        parentOccupation: form.parentOccupation.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        email: form.email.trim(),
        documents: form.documents,
        verificationNotes: '',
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
            amount: regFee,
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
            amount: reRegFee,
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
      },
      'Portal Pendaftaran Publik'
    );

    setSubmitting(false);

    if (!result.ok || !result.data) {
      setSubmitError(
        result.error || 'Pendaftaran gagal disimpan. Mohon periksa koneksi atau penyimpanan browser.'
      );
      return;
    }

    setCreatedApplicant(result.data);
    notify(
      'success',
      'Pendaftaran Berhasil Disimpan',
      `Nomor pendaftaran Anda: ${result.data.registrationNumber}`
    );
  };

  if (createdApplicant) {
    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div
            className="p-8 text-white space-y-3"
            style={{ backgroundColor: settings.primaryColor }}
          >
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4B77C]">
              <CheckCircle2 className="h-4 w-4" />
              PENDAFTARAN TERSIMPAN · MODE DEMO
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Terima Kasih, Pendaftaran Anda Berhasil Dicatat
            </h1>
            <p className="text-sm text-slate-300">
              Simpan nomor pendaftaran berikut untuk memantau verifikasi berkas, jadwal seleksi, dan
              pengumuman kelulusan.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Nomor Pendaftaran Unik</p>
                <p className="text-2xl font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {createdApplicant.registrationNumber}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-slate-500">Kunci Verifikasi Status</p>
                <p className="text-sm font-mono-tabular font-semibold text-slate-800 mt-0.5">
                  Tgl Lahir: {createdApplicant.birthDate}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="py-2 border-b border-slate-100">
                <dt className="text-xs text-slate-500">Nama Calon Siswa</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {createdApplicant.fullName}
                </dd>
              </div>
              <div className="py-2 border-b border-slate-100">
                <dt className="text-xs text-slate-500">Jenjang Tujuan</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {createdApplicant.targetLevel} · {createdApplicant.waveName}
                </dd>
              </div>
              <div className="py-2 border-b border-slate-100">
                <dt className="text-xs text-slate-500">Orang Tua / WhatsApp</dt>
                <dd className="font-medium text-slate-800 mt-0.5">
                  {createdApplicant.fatherName} ({createdApplicant.whatsappNumber})
                </dd>
              </div>
              <div className="py-2 border-b border-slate-100">
                <dt className="text-xs text-slate-500">Biaya Pendaftaran</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                  {formatRupiah(createdApplicant.payments.pendaftaran.amount)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onPrintApplicant(createdApplicant)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <Printer className="h-4 w-4" />
                Cetak Bukti Pendaftaran
              </button>
              <button
                type="button"
                onClick={() => onGoToStatusCheck(createdApplicant.registrationNumber)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Cek Status &amp; Unggah Pembayaran
              </button>
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark settings={settings} size="sm" />
            <span className="text-sm font-bold text-slate-900 truncate">
              Formulir PPDB · {settings.academicYear}
            </span>
          </div>
          <button
            type="button"
            onClick={fillDemoSample}
            className="text-xs font-semibold text-slate-700 hover:text-slate-950 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Isi Data Contoh
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Demo Mode Warning */}
        <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-4 py-3 text-xs text-amber-900 leading-relaxed">
          <strong>MODE DEMO:</strong> Formulir ini menyimpan data secara lokal di browser untuk
          keperluan demonstrasi. Mohon gunakan data contoh dan <strong>jangan mengunggah dokumen atau data pribadi sungguhan</strong>.
        </div>

        {/* Stepper Progress Indicator */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const isCompleted = step > num;
              const isActive = step === num;
              return (
                <div key={label} className="flex items-center gap-3">
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${
                      isCompleted
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : isActive
                        ? 'text-white border-transparent'
                        : 'bg-slate-50 border-slate-300 text-slate-500'
                    }`}
                    style={isActive ? { backgroundColor: settings.primaryColor } : undefined}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : num}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">Tahap {num}</p>
                    <p
                      className={`text-xs font-semibold truncate ${
                        isActive ? 'text-slate-950' : 'text-slate-600'
                      }`}
                    >
                      {label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6"
        >
          {submitError && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-600" />
              <span>{submitError}</span>
            </div>
          )}

          {/* TAHAP 1: Data Calon Siswa */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Tahap 1: Data Calon Siswa</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Lengkapi identitas calon peserta didik sesuai dokumen kependudukan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Jenjang Tujuan <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={form.targetLevel}
                    onChange={(e) =>
                      setForm({ ...form, targetLevel: e.target.value as EducationLevelCode })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  >
                    {activeLevels.map((lvl) => (
                      <option key={lvl.code} value={lvl.code}>
                        {lvl.name} ({lvl.subtitle}) — Biaya Daftar {formatRupiah(lvl.registrationFee)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Lengkap Calon Siswa <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Contoh: Muhammad Rayyan Pratama"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-rose-600 mt-1">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    NISN <span className="text-slate-400 font-normal">(opsional jika tersedia)</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value.replace(/\D/g, '') })}
                    placeholder="10 digit angka"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.nisn && <p className="text-xs text-rose-600 mt-1">{errors.nisn}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Jenis Kelamin <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['Laki-laki', 'Perempuan'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setForm({ ...form, gender: g })}
                        className={`py-2.5 px-3 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                          form.gender === g
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Tempat Lahir <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.birthPlace}
                    onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
                    placeholder="Contoh: Depok"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.birthPlace && (
                    <p className="text-xs text-rose-600 mt-1">{errors.birthPlace}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Tanggal Lahir <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.birthDate}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.birthDate && (
                    <p className="text-xs text-rose-600 mt-1">{errors.birthDate}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Asal Sekolah{' '}
                    {form.targetLevel === 'TK' ? (
                      <span className="text-slate-400 font-normal">(opsional untuk TK)</span>
                    ) : (
                      <span className="text-rose-600">*</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={form.previousSchool}
                    onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
                    placeholder="Contoh: SDIT Al-Hikmah Depok"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.previousSchool && (
                    <p className="text-xs text-rose-600 mt-1">{errors.previousSchool}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Alamat Lengkap Domisili <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan, kota"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.address && (
                    <p className="text-xs text-rose-600 mt-1">{errors.address}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAHAP 2: Data Orang Tua / Wali */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tahap 2: Data Orang Tua atau Wali
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Nomor WhatsApp dan email digunakan untuk informasi jadwal seleksi dan pengumuman.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Ayah <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.fatherName}
                    onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                    placeholder="Nama lengkap ayah"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.fatherName && (
                    <p className="text-xs text-rose-600 mt-1">{errors.fatherName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Ibu <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.motherName}
                    onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                    placeholder="Nama lengkap ibu"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.motherName && (
                    <p className="text-xs text-rose-600 mt-1">{errors.motherName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Wali <span className="text-slate-400 font-normal">(jika diperlukan)</span>
                  </label>
                  <input
                    type="text"
                    value={form.guardianName}
                    onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                    placeholder="Kosongkan jika tinggal bersama orang tua"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Pekerjaan Orang Tua / Wali <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.parentOccupation}
                    onChange={(e) => setForm({ ...form, parentOccupation: e.target.value })}
                    placeholder="Contoh: Pegawai Swasta / Wiraswasta / ASN"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.parentOccupation && (
                    <p className="text-xs text-rose-600 mt-1">{errors.parentOccupation}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nomor WhatsApp Aktif <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    placeholder="Contoh: 081234567890"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.whatsappNumber && (
                    <p className="text-xs text-rose-600 mt-1">{errors.whatsappNumber}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Alamat Email <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Contoh: orangtua@contoh.id"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
                </div>
              </div>
            </div>
          )}

          {/* TAHAP 3: Dokumen Persyaratan */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Tahap 3: Dokumen Persyaratan (Simulasi Demo)
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Gunakan tombol berkas simulasi di bawah ini — jangan mengunggah KTP/KK asli pada
                    Mode Demo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAttachAllDemoDocs}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap self-start"
                >
                  Lampirkan Semua Berkas Simulasi
                </button>
              </div>

              {errors.documents && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errors.documents}
                </div>
              )}

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {form.documents.map((doc) => (
                  <div
                    key={doc.key}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                  >
                    <div className="flex items-start gap-3">
                      <FileText className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {doc.label}{' '}
                          {doc.required ? (
                            <span className="text-rose-600">*</span>
                          ) : (
                            <span className="text-xs font-normal text-slate-400">(opsional)</span>
                          )}
                        </p>
                        {doc.fileName ? (
                          <p className="text-xs text-emerald-700 font-medium mt-0.5">
                            Terlampir: {doc.fileName} ({doc.fileSizeKb} KB)
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 mt-0.5">
                            Format JPG, PNG, atau PDF · Maks. 2 MB (Simulasi)
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAttachDemoDoc(doc.key)}
                        className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Pakai Berkas Simulasi
                      </button>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                        <Upload className="h-3.5 w-3.5" />
                        Pilih File
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleAttachDemoDoc(doc.key, f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAHAP 4: Konfirmasi */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tahap 4: Pemeriksaan &amp; Konfirmasi Data
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Periksa kembali seluruh data sebelum mengirim pendaftaran.
                </p>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Data Calon Siswa</h3>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-950 underline cursor-pointer"
                    >
                      Ubah
                    </button>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Nama Lengkap</dt>
                      <dd className="font-semibold text-slate-900">{form.fullName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Jenjang Tujuan</dt>
                      <dd className="font-semibold text-slate-900">
                        {selectedLevelCfg?.name} ({form.targetLevel})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Tempat, Tanggal Lahir</dt>
                      <dd className="text-slate-800">
                        {form.birthPlace}, {formatDateId(form.birthDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Jenis Kelamin / NISN</dt>
                      <dd className="text-slate-800">
                        {form.gender} · {form.nisn || 'Belum ada NISN'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500">Asal Sekolah &amp; Alamat</dt>
                      <dd className="text-slate-800">
                        {form.previousSchool || '-'} — {form.address}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Data Orang Tua / Wali</h3>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-950 underline cursor-pointer"
                    >
                      Ubah
                    </button>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Nama Ayah / Ibu</dt>
                      <dd className="font-medium text-slate-900">
                        {form.fatherName} / {form.motherName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Pekerjaan</dt>
                      <dd className="text-slate-800">{form.parentOccupation}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">WhatsApp &amp; Email</dt>
                      <dd className="text-slate-800 font-mono-tabular">
                        {form.whatsappNumber} · {form.email}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Dokumen Terlampir</dt>
                      <dd className="text-slate-800">
                        {form.documents.filter((d) => d.fileName).length} dari{' '}
                        {form.documents.length} berkas
                      </dd>
                    </div>
                  </dl>
                </div>

                <label className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.agreedPrivacy}
                    onChange={(e) => setForm({ ...form, agreedPrivacy: e.target.checked })}
                    className="mt-1 h-4 w-4 rounded border-slate-300 accent-slate-900"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    Saya menyatakan data yang diisikan sudah benar dan menyetujui kebijakan privasi
                    pengelolaan data PPDB {settings.institutionName}. Saya memahami aplikasi ini
                    berjalan pada <strong>MODE DEMO</strong> dengan penyimpanan lokal browser.
                  </span>
                </label>
                {errors.agreedPrivacy && (
                  <p className="text-xs text-rose-600">{errors.agreedPrivacy}</p>
                )}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" />
                Tahap Sebelumnya
              </button>
            ) : (
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batalkan
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: settings.primaryColor }}
              >
                Lanjutkan
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {submitting ? 'Menyimpan...' : 'Kirim Pendaftaran'}
                <Check className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
};
