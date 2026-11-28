import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Printer,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import {
  Applicant,
  PAYMENT_STATUS_LABELS,
  PaymentItem,
  PaymentType,
  STATUS_LABELS,
} from '../../types/ppdb';
import {
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  getPaymentStatusTextClass,
  getStatusTextClass,
} from '../../utils/formatters';
import { BrandMark } from '../shared/BrandMark';

interface StatusCheckViewProps {
  initialRegNumber?: string;
  onBack: () => void;
  onPrintBukti: (applicant: Applicant) => void;
  onPrintSurat: (applicant: Applicant) => void;
  onPrintKuitansi: (applicant: Applicant, payment: PaymentItem) => void;
}

export const StatusCheckView: React.FC<StatusCheckViewProps> = ({
  initialRegNumber = '',
  onBack,
  onPrintBukti,
  onPrintSurat,
  onPrintKuitansi,
}) => {
  const { applicants, settings, updateApplicant, notify } = usePpdb();
  const [regNumber, setRegNumber] = useState(initialRegNumber);
  const [birthDate, setBirthDate] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [verifiedApplicantId, setVerifiedApplicantId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Transfer Bank Syariah Indonesia (Simulasi)');

  const matchedApplicant = verifiedApplicantId
    ? applicants.find((a) => a.id === verifiedApplicantId) ?? null
    : null;

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);

    const cleanReg = regNumber.trim().toUpperCase();
    if (!cleanReg || !birthDate) {
      setSearchError(
        'Masukkan Nomor Pendaftaran dan Tanggal Lahir calon siswa secara lengkap untuk verifikasi keamanan.'
      );
      return;
    }

    const found = applicants.find(
      (a) =>
        a.registrationNumber.toUpperCase() === cleanReg && a.birthDate === birthDate
    );

    if (!found) {
      setVerifiedApplicantId(null);
      setSearchError(
        'Data tidak cocok. Pastikan Nomor Pendaftaran dan Tanggal Lahir sesuai dengan bukti pendaftaran.'
      );
      return;
    }

    setVerifiedApplicantId(found.id);
  };

  const quickFillDemo = (applicant: Applicant) => {
    setRegNumber(applicant.registrationNumber);
    setBirthDate(applicant.birthDate);
    setVerifiedApplicantId(applicant.id);
    setSearchError(null);
  };

  const handleUploadSimulatedPayment = async (type: PaymentType, customFile?: File) => {
    if (!matchedApplicant) return;
    const fileName =
      customFile?.name ||
      `simulasi_bukti_${type}_${matchedApplicant.registrationNumber}.jpg`;
    const updated: Applicant = {
      ...matchedApplicant,
      payments: {
        ...matchedApplicant.payments,
        [type]: {
          ...matchedApplicant.payments[type],
          status: 'menunggu_verifikasi',
          method: paymentMethod,
          proofFileName: fileName,
          uploadedAt: new Date().toISOString(),
          notes:
            'Bukti pembayaran simulasi diunggah oleh orang tua melalui portal Cek Status. Menunggu verifikasi Bendahara.',
        },
      },
    };
    const res = await updateApplicant(updated, {
      action:
        type === 'pendaftaran'
          ? 'Bukti Pembayaran Pendaftaran Diunggah'
          : 'Bukti Pembayaran Daftar Ulang Diunggah',
      detail: `${matchedApplicant.fullName} (${matchedApplicant.registrationNumber}) mengunggah bukti simulasi ${fileName}.`,
      category: 'pembayaran',
    });
    if (res.ok) {
      notify(
        'success',
        'Bukti Pembayaran Terkirim',
        'Status kini Menunggu Verifikasi Bendahara (bukan pelunasan otomatis).'
      );
    }
  };

  const handleConfirmReRegistration = async () => {
    if (!matchedApplicant) return;
    const updated: Applicant = {
      ...matchedApplicant,
      reRegistrationConfirmed: true,
      reRegistrationDate: new Date().toISOString(),
      status:
        matchedApplicant.payments.daftar_ulang.status === 'lunas'
          ? 'sudah_daftar_ulang'
          : matchedApplicant.status,
      reRegistrationNotes: 'Dikonfirmasi oleh orang tua melalui portal Cek Status.',
    };
    const res = await updateApplicant(updated, {
      action: 'Konfirmasi Daftar Ulang dari Portal',
      detail: `${matchedApplicant.fullName} (${matchedApplicant.registrationNumber}) mengonfirmasi kesediaan daftar ulang.`,
      category: 'pengumuman',
    });
    if (res.ok) {
      notify(
        'success',
        'Konfirmasi Daftar Ulang Tercatat',
        'Terima kasih. Panitia & Bendahara akan memproses tahap akhir daftar ulang.'
      );
    }
  };

  const demoShortcuts = applicants.slice(0, 4);

  const canSeeOutcome =
    settings.announcement.isPublished ||
    new Date(settings.announcement.publishAt).getTime() <= Date.now();

  const isOutcomeStatus =
    matchedApplicant &&
    ['diterima', 'cadangan', 'tidak_diterima', 'sudah_daftar_ulang'].includes(
      matchedApplicant.status
    );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            Beranda
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark settings={settings} size="sm" />
            <span className="text-sm font-bold text-slate-900 truncate">
              Cek Status Pendaftaran
            </span>
          </div>
          <span className="text-xs font-semibold text-amber-700 whitespace-nowrap">MODE DEMO</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Verification Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 text-slate-900 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Verifikasi Status Pendaftaran &amp; Kelulusan
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Demi melindungi privasi data calon peserta didik, pengecekan status mewajibkan
                kombinasi <strong>Nomor Pendaftaran</strong> dan <strong>Tanggal Lahir</strong>.
              </p>
            </div>
          </div>

          <form onSubmit={handleVerify} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor Pendaftaran
              </label>
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                placeholder="Contoh: SKT-2026-0001"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular uppercase focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Lahir Calon Siswa
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <Search className="h-4 w-4" />
                Periksa Status
              </button>
            </div>
          </form>

          {searchError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{searchError}</span>
            </div>
          )}

          {/* Quick Demo Tester */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-xs font-medium text-slate-500">
              Uji Cepat Mode Demo (klik untuk mengisi otomatis):
            </p>
            <div className="flex flex-wrap gap-2">
              {demoShortcuts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => quickFillDemo(item)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer transition-colors"
                >
                  <span className="font-mono-tabular font-semibold">{item.registrationNumber}</span>{' '}
                  · {item.fullName.split(' ')[0]} ({STATUS_LABELS[item.status]})
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Verified Result */}
        {matchedApplicant && (
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div
                className="p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <div>
                  <p className="text-xs font-mono-tabular text-[#D4B77C]">
                    {matchedApplicant.registrationNumber} · Jenjang {matchedApplicant.targetLevel}
                  </p>
                  <h2 className="text-xl font-bold mt-1">{matchedApplicant.fullName}</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {matchedApplicant.waveName} · Terdaftar {formatDateId(matchedApplicant.createdAt)}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-slate-300">Status Saat Ini</p>
                  <p className="text-base font-bold text-[#D4B77C] mt-0.5">
                    {isOutcomeStatus && !canSeeOutcome
                      ? 'Menunggu Publikasi Pengumuman'
                      : STATUS_LABELS[matchedApplicant.status]}
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Pengumuman & Surat Kelulusan */}
                {isOutcomeStatus && (
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    {!canSeeOutcome ? (
                      <p className="text-sm text-slate-700">
                        Hasil seleksi telah diproses dan akan dipublikasikan resmi pada{' '}
                        <strong>{formatDateTimeId(settings.announcement.publishAt)}</strong>.
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              Keputusan Hasil Seleksi
                            </p>
                            <p className={`text-lg mt-0.5 ${getStatusTextClass(matchedApplicant.status)}`}>
                              {STATUS_LABELS[matchedApplicant.status]}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onPrintSurat(matchedApplicant)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
                              style={{ backgroundColor: settings.primaryColor }}
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Cetak Surat Kelulusan
                            </button>
                            {matchedApplicant.status === 'diterima' &&
                              !matchedApplicant.reRegistrationConfirmed && (
                                <button
                                  type="button"
                                  onClick={handleConfirmReRegistration}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Konfirmasi Daftar Ulang
                                </button>
                              )}
                          </div>
                        </div>
                        {matchedApplicant.status === 'diterima' && (
                          <p className="text-xs text-slate-600">
                            {settings.announcement.generalMessage} Batas daftar ulang:{' '}
                            <strong>{settings.announcement.reRegistrationDeadline}</strong>.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Verifikasi & Jadwal Seleksi */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <FileCheck2 className="h-4 w-4 text-slate-500" />
                      Status Berkas &amp; Catatan Panitia
                    </div>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
                      {matchedApplicant.documents.map((doc) => (
                        <div key={doc.key} className="p-3 flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-800">{doc.label}</span>
                          <span
                            className={
                              doc.status === 'valid'
                                ? 'text-emerald-700 font-semibold'
                                : doc.status === 'perlu_perbaikan'
                                ? 'text-rose-700 font-semibold'
                                : 'text-slate-500'
                            }
                          >
                            {doc.status === 'valid'
                              ? 'Valid'
                              : doc.status === 'perlu_perbaikan'
                              ? 'Perlu Perbaikan'
                              : doc.fileName
                              ? 'Menunggu Verifikasi'
                              : 'Belum Unggah'}
                          </span>
                        </div>
                      ))}
                    </div>
                    {matchedApplicant.verificationNotes && (
                      <p className="text-xs text-slate-600">
                        Catatan: {matchedApplicant.verificationNotes}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <CreditCard className="h-4 w-4 text-slate-500" />
                      Administrasi Pembayaran (Simulasi Demo)
                    </div>

                    <div className="space-y-3">
                      {(['pendaftaran', 'daftar_ulang'] as PaymentType[]).map((payType) => {
                        const item = matchedApplicant.payments[payType];
                        const isReRegBlocked =
                          payType === 'daftar_ulang' &&
                          matchedApplicant.status !== 'diterima' &&
                          matchedApplicant.status !== 'sudah_daftar_ulang';

                        return (
                          <div
                            key={payType}
                            className="p-4 rounded-xl border border-slate-200 space-y-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {payType === 'pendaftaran'
                                  ? 'Biaya Pendaftaran'
                                  : 'Biaya Daftar Ulang'}
                              </span>
                              <span className="font-mono-tabular font-bold text-slate-900">
                                {formatRupiah(item.amount)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Status</span>
                              <span className={getPaymentStatusTextClass(item.status)}>
                                {PAYMENT_STATUS_LABELS[item.status]}
                              </span>
                            </div>

                            {item.status === 'lunas' ? (
                              <button
                                type="button"
                                onClick={() => onPrintKuitansi(matchedApplicant, item)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 underline underline-offset-4 cursor-pointer"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Cetak Kuitansi ({item.receiptNumber})
                              </button>
                            ) : isReRegBlocked ? (
                              <p className="text-slate-400">
                                Tersedia setelah peserta dinyatakan Diterima.
                              </p>
                            ) : (
                              <div className="pt-1 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleUploadSimulatedPayment(payType)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
                                >
                                  <Upload className="h-3.5 w-3.5" />
                                  Unggah Bukti Simulasi
                                </button>
                                <select
                                  aria-label="Metode transfer simulasi"
                                  value={paymentMethod}
                                  onChange={(e) => setPaymentMethod(e.target.value)}
                                  className="rounded-lg border border-slate-300 px-2 py-1.5 text-[11px] bg-white"
                                >
                                  <option>Transfer Bank Syariah Indonesia (Simulasi)</option>
                                  <option>Transfer Bank Mandiri (Simulasi)</option>
                                  <option>Virtual Account Lembaga (Simulasi)</option>
                                </select>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Actions footer */}
                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onPrintBukti(matchedApplicant)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak Bukti Pendaftaran
                  </button>
                  <p className="text-xs text-slate-500">
                    Jadwal Seleksi:{' '}
                    <strong className="font-mono-tabular text-slate-800">
                      {matchedApplicant.selection.selectionSchedule || 'Belum dijadwalkan'}
                    </strong>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
