import React from 'react';
import { Printer, X } from 'lucide-react';
import {
  Applicant,
  InstitutionSettings,
  PAYMENT_STATUS_LABELS,
  PaymentItem,
  STATUS_LABELS,
} from '../../types/ppdb';
import { formatDateId, formatDateTimeId, formatRupiah } from '../../utils/formatters';
import { BrandMark } from './BrandMark';

export type PrintableDocType =
  | { kind: 'bukti_pendaftaran'; applicant: Applicant }
  | { kind: 'kuitansi'; applicant: Applicant; payment: PaymentItem }
  | { kind: 'surat_kelulusan'; applicant: Applicant };

interface PrintableDocumentModalProps {
  doc: PrintableDocType | null;
  settings: InstitutionSettings;
  onClose: () => void;
}

export const PrintableDocumentModal: React.FC<PrintableDocumentModalProps> = ({
  doc,
  settings,
  onClose,
}) => {
  if (!doc) return null;

  const handlePrint = () => {
    window.print();
  };

  const titleMap = {
    bukti_pendaftaran: 'Bukti Pendaftaran Peserta Didik Baru',
    kuitansi: 'Kuitansi Pembayaran Resmi (Simulasi Demo)',
    surat_kelulusan: 'Surat Keputusan Hasil Seleksi PPDB',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto print-only-container">
        {/* Toolbar non-print */}
        <div className="no-print flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{titleMap[doc.kind]}</h3>
            <p className="text-xs text-slate-500">
              Dokumen Mode Demo · Siap dicetak pada kertas A4
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Printer className="h-4 w-4" />
              Cetak Dokumen
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="p-8 sm:p-10 bg-white text-slate-900 space-y-6">
          {/* Kop Surat Lembaga */}
          <div className="flex items-start justify-between gap-6 pb-5 border-b-2 border-slate-900">
            <div className="flex items-start gap-4">
              <BrandMark settings={settings} size="lg" />
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  PANITIA PENERIMAAN PESERTA DIDIK BARU · TP {settings.academicYear}
                </p>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5">
                  {settings.institutionName}
                </h1>
                <p className="text-xs text-slate-600 mt-1">{settings.address}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  WhatsApp: +{settings.whatsappNumber} · Email: {settings.email}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-semibold text-amber-700">MODE DEMO</p>
              <p className="text-xs font-mono-tabular text-slate-600 mt-1">
                {doc.applicant.registrationNumber}
              </p>
            </div>
          </div>

          {doc.kind === 'bukti_pendaftaran' && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-base font-bold text-slate-900">
                  BUKTI PENDAFTARAN PESERTA DIDIK BARU
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {doc.applicant.waveName} · Tahun Pelajaran {settings.academicYear}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Nomor Pendaftaran</p>
                  <p className="font-mono-tabular font-bold text-base text-slate-900">
                    {doc.applicant.registrationNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jenjang Tujuan / Status</p>
                  <p className="font-semibold text-slate-900">
                    {doc.applicant.targetLevel} · {STATUS_LABELS[doc.applicant.status]}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal Pendaftaran</p>
                  <p className="font-medium text-slate-800">
                    {formatDateTimeId(doc.applicant.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kunci Cek Status Aman</p>
                  <p className="font-mono-tabular font-medium text-slate-800">
                    No. Pendaftaran + Tgl Lahir ({doc.applicant.birthDate})
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <h3 className="font-semibold text-slate-900 pb-1 border-b border-slate-200">
                  A. Biodata Calon Peserta Didik
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 pt-1">
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Nama Lengkap</dt>
                    <dd className="font-semibold text-right">{doc.applicant.fullName}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">NISN</dt>
                    <dd className="font-mono-tabular text-right">{doc.applicant.nisn || '-'}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Jenis Kelamin</dt>
                    <dd className="text-right">{doc.applicant.gender}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Tempat, Tgl Lahir</dt>
                    <dd className="text-right">
                      {doc.applicant.birthPlace}, {formatDateId(doc.applicant.birthDate)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Asal Sekolah</dt>
                    <dd className="text-right">{doc.applicant.previousSchool || '-'}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Alamat</dt>
                    <dd className="text-right">{doc.applicant.address}</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2 text-sm">
                <h3 className="font-semibold text-slate-900 pb-1 border-b border-slate-200">
                  B. Data Orang Tua / Wali
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 pt-1">
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Nama Ayah</dt>
                    <dd className="font-medium text-right">{doc.applicant.fatherName}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Nama Ibu</dt>
                    <dd className="font-medium text-right">{doc.applicant.motherName}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">WhatsApp Aktif</dt>
                    <dd className="font-mono-tabular text-right">{doc.applicant.whatsappNumber}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="text-right">{doc.applicant.email}</dd>
                  </div>
                </dl>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 border-t border-slate-200 text-xs text-slate-600">
                <div className="max-w-md space-y-1">
                  <p className="font-semibold text-slate-800">Catatan Penting:</p>
                  <p>
                    1. Simpan bukti pendaftaran ini untuk keperluan verifikasi berkas dan pelaksanaan seleksi.
                  </p>
                  <p>
                    2. Gunakan Nomor Pendaftaran dan Tanggal Lahir pada menu Cek Status Pendaftaran.
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p>Dicetak pada {formatDateId(new Date().toISOString())}</p>
                  <p className="mt-8 font-semibold text-slate-900">
                    {settings.announcement.principalName}
                  </p>
                  <p>{settings.announcement.principalTitle}</p>
                </div>
              </div>
            </div>
          )}

          {doc.kind === 'kuitansi' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    KUITANSI PEMBAYARAN PPDB
                  </h2>
                  <p className="text-xs text-slate-500">
                    Nomor Kuitansi:{' '}
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {doc.payment.receiptNumber || 'BELUM DITERBITKAN'}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Status Verifikasi</p>
                  <p className="text-sm font-bold text-emerald-700">
                    {PAYMENT_STATUS_LABELS[doc.payment.status]}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 text-sm">
                <div className="grid grid-cols-3 p-3.5">
                  <span className="text-slate-500">Telah Diterima Dari</span>
                  <span className="col-span-2 font-semibold">
                    {doc.applicant.fatherName || doc.applicant.motherName} (Orang Tua/Wali dari{' '}
                    {doc.applicant.fullName})
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3.5">
                  <span className="text-slate-500">No. Pendaftaran / Jenjang</span>
                  <span className="col-span-2 font-mono-tabular">
                    {doc.applicant.registrationNumber} · Jenjang {doc.applicant.targetLevel}
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3.5">
                  <span className="text-slate-500">Untuk Pembayaran</span>
                  <span className="col-span-2 font-medium">
                    {doc.payment.type === 'pendaftaran'
                      ? `Biaya Pendaftaran PPDB Tahun Pelajaran ${settings.academicYear}`
                      : `Biaya Daftar Ulang Peserta Didik Baru TP ${settings.academicYear}`}
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3.5 bg-slate-50">
                  <span className="text-slate-700 font-semibold">Jumlah Nominal</span>
                  <span className="col-span-2 font-mono-tabular text-lg font-bold text-slate-900">
                    {formatRupiah(doc.payment.amount)}
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3.5">
                  <span className="text-slate-500">Metode & Bukti</span>
                  <span className="col-span-2">
                    {doc.payment.method} ({doc.payment.proofFileName || 'Tanpa lampiran'})
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3.5">
                  <span className="text-slate-500">Diverifikasi Oleh</span>
                  <span className="col-span-2">
                    {doc.payment.verifiedBy || '-'} · {formatDateTimeId(doc.payment.verifiedAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-end justify-between pt-4 text-xs text-slate-600">
                <p className="max-w-sm">
                  Kuitansi ini merupakan catatan verifikasi administrasi pada Mode Demo dan bukan
                  bukti transaksi gerbang pembayaran bank sungguhan.
                </p>
                <div className="text-right">
                  <p>Bendahara PPDB,</p>
                  <p className="mt-10 font-semibold text-slate-900">
                    {doc.payment.verifiedBy || 'Bendahara Lembaga'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {doc.kind === 'surat_kelulusan' && (
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <h2 className="text-base font-bold text-slate-900">
                  SURAT KEPUTUSAN HASIL SELEKSI PPDB
                </h2>
                <p className="text-xs font-mono-tabular text-slate-600">
                  Nomor: {settings.announcement.letterNumberPrefix}/
                  {doc.applicant.registrationNumber.slice(-4)}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">
                Berdasarkan hasil verifikasi berkas administrasi, penilaian seleksi akademik,
                kemampuan membaca Al-Qur&apos;an, dan wawancara Panitia Penerimaan Peserta Didik
                Baru {settings.institutionName} Tahun Pelajaran {settings.academicYear}, dengan ini
                memutuskan bahwa calon peserta didik berikut:
              </p>

              <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm bg-slate-50">
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Nomor Pendaftaran</span>
                  <span className="col-span-2 font-mono-tabular font-bold">
                    {doc.applicant.registrationNumber}
                  </span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Nama Lengkap</span>
                  <span className="col-span-2 font-semibold">{doc.applicant.fullName}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Asal Sekolah</span>
                  <span className="col-span-2">{doc.applicant.previousSchool || '-'}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Jenjang Tujuan</span>
                  <span className="col-span-2 font-semibold">{doc.applicant.targetLevel}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Nilai Akhir Seleksi</span>
                  <span className="col-span-2 font-mono-tabular font-semibold">
                    {doc.applicant.selection.finalScore.toFixed(1)} / 100
                  </span>
                </div>
              </div>

              <div className="text-center py-4 px-6 rounded-xl border-2 border-slate-900">
                <p className="text-xs text-slate-500">DINYATAKAN</p>
                <p className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
                  {doc.applicant.status === 'diterima' ||
                  doc.applicant.status === 'sudah_daftar_ulang'
                    ? 'LULUS / DITERIMA'
                    : doc.applicant.status === 'cadangan'
                    ? 'CADANGAN'
                    : 'BELUM DITERIMA'}
                </p>
              </div>

              {(doc.applicant.status === 'diterima' ||
                doc.applicant.status === 'sudah_daftar_ulang') && (
                <p className="text-sm leading-relaxed text-slate-700">
                  {settings.announcement.generalMessage} Batas akhir konfirmasi dan pelunasan daftar
                  ulang paling lambat tanggal{' '}
                  <span className="font-semibold text-slate-900">
                    {settings.announcement.reRegistrationDeadline}
                  </span>
                  .
                </p>
              )}

              <div className="flex justify-end pt-4 text-sm">
                <div className="text-right">
                  <p className="text-xs text-slate-500">
                    Ditetapkan pada {formatDateId(settings.announcement.publishAt)}
                  </p>
                  <p className="font-medium text-slate-700 mt-1">
                    {settings.announcement.principalTitle},
                  </p>
                  <p className="mt-12 font-bold text-slate-900">
                    {settings.announcement.principalName}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
