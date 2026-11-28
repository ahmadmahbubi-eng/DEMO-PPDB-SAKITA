import React, { useMemo, useState } from 'react';
import { Check, Info, Printer, Save, Upload, XCircle } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import {
  Applicant,
  PAYMENT_STATUS_LABELS,
  PaymentItem,
  PaymentStatus,
  PaymentType,
} from '../../types/ppdb';
import {
  formatDateTimeId,
  formatRupiah,
  getPaymentStatusTextClass,
} from '../../utils/formatters';

interface PaymentModuleProps {
  onPrintKuitansi: (applicant: Applicant, payment: PaymentItem) => void;
}

export const PaymentModule: React.FC<PaymentModuleProps> = ({ onPrintKuitansi }) => {
  const { applicants, settings, session, updateApplicant, saveSettings, notify } = usePpdb();
  const perms = ROLE_DEFINITIONS[session.role];

  const [tab, setTab] = useState<'verifikasi' | 'tarif'>('verifikasi');
  const [typeFilter, setTypeFilter] = useState<PaymentType | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'ALL'>('ALL');
  const [feeDraft, setFeeDraft] = useState(
    settings.levels.map((l) => ({
      code: l.code,
      name: l.name,
      registrationFee: l.registrationFee,
      reRegistrationFee: l.reRegistrationFee,
    }))
  );

  const flatPayments = useMemo(() => {
    const items: { applicant: Applicant; payment: PaymentItem }[] = [];
    for (const a of applicants) {
      items.push({ applicant: a, payment: a.payments.pendaftaran });
      if (
        a.status === 'diterima' ||
        a.status === 'sudah_daftar_ulang' ||
        a.payments.daftar_ulang.status !== 'belum_bayar'
      ) {
        items.push({ applicant: a, payment: a.payments.daftar_ulang });
      }
    }
    return items.filter((row) => {
      if (typeFilter !== 'ALL' && row.payment.type !== typeFilter) return false;
      if (statusFilter !== 'ALL' && row.payment.status !== statusFilter) return false;
      return true;
    });
  }, [applicants, statusFilter, typeFilter]);

  const summary = useMemo(() => {
    let totalLunas = 0;
    let totalPendingCount = 0;
    let totalUnpaidCount = 0;
    for (const a of applicants) {
      for (const p of [a.payments.pendaftaran, a.payments.daftar_ulang]) {
        if (p.status === 'lunas') totalLunas += p.amount;
        if (p.status === 'menunggu_verifikasi') totalPendingCount += 1;
        if (
          p.status === 'belum_bayar' &&
          (p.type === 'pendaftaran' || a.status === 'diterima')
        ) {
          totalUnpaidCount += 1;
        }
      }
    }
    return { totalLunas, totalPendingCount, totalUnpaidCount };
  }, [applicants]);

  const handleUploadProof = async (applicant: Applicant, type: PaymentType) => {
    const fileName = `simulasi_bukti_${type}_${applicant.registrationNumber}.jpg`;
    const updated: Applicant = {
      ...applicant,
      payments: {
        ...applicant.payments,
        [type]: {
          ...applicant.payments[type],
          status: 'menunggu_verifikasi',
          method: 'Transfer Bank Syariah (Simulasi Manual)',
          proofFileName: fileName,
          uploadedAt: new Date().toISOString(),
          notes: 'Bukti simulasi dicatat dari dashboard untuk diverifikasi bendahara.',
        },
      },
    };
    const res = await updateApplicant(updated, {
      action: 'Unggah Bukti Pembayaran (Simulasi)',
      detail: `Bukti ${type === 'pendaftaran' ? 'biaya pendaftaran' : 'daftar ulang'} untuk ${applicant.fullName} menunggu verifikasi.`,
      category: 'pembayaran',
    });
    if (res.ok) {
      notify(
        'info',
        'Bukti Simulasi Tercatat',
        'Status kini Menunggu Verifikasi Bendahara.'
      );
    }
  };

  const handleVerifyPayment = async (
    applicant: Applicant,
    type: PaymentType,
    decision: 'lunas' | 'ditolak'
  ) => {
    if (!perms.canVerifyPayments) return;
    const prefix = type === 'pendaftaran' ? 'KW/PPDB/2026' : 'KW/DU/2026';
    const receiptNumber =
      decision === 'lunas'
        ? `${prefix}/${String(Date.now()).slice(-4)}`
        : null;

    const updated: Applicant = {
      ...applicant,
      status:
        decision === 'lunas' && type === 'daftar_ulang' && applicant.reRegistrationConfirmed
          ? 'sudah_daftar_ulang'
          : applicant.status,
      payments: {
        ...applicant.payments,
        [type]: {
          ...applicant.payments[type],
          status: decision,
          verifiedBy: session.userName,
          verifiedAt: new Date().toISOString(),
          receiptNumber,
          notes:
            decision === 'lunas'
              ? 'Diverifikasi lunas oleh bendahara (Mode Demo).'
              : 'Bukti transfer ditolak / nominal tidak sesuai, harap unggah ulang.',
        },
      },
    };

    const res = await updateApplicant(updated, {
      action:
        decision === 'lunas'
          ? 'Pembayaran Diverifikasi Lunas'
          : 'Bukti Pembayaran Ditolak',
      detail: `${type === 'pendaftaran' ? 'Biaya pendaftaran' : 'Daftar ulang'} ${applicant.fullName} (${formatRupiah(
        applicant.payments[type].amount
      )}).`,
      category: 'pembayaran',
    });

    if (res.ok) {
      notify(
        decision === 'lunas' ? 'success' : 'info',
        decision === 'lunas' ? 'Pembayaran Lunas Terverifikasi' : 'Bukti Ditolak',
        decision === 'lunas'
          ? `Kuitansi ${receiptNumber} siap dicetak.`
          : `Status pembayaran ${applicant.fullName} ditandai perlu revisi.`
      );
    }
  };

  const handleSaveFees = async () => {
    const nextLevels = settings.levels.map((lvl) => {
      const edited = feeDraft.find((f) => f.code === lvl.code);
      return edited
        ? {
            ...lvl,
            registrationFee: Number(edited.registrationFee) || 0,
            reRegistrationFee: Number(edited.reRegistrationFee) || 0,
          }
        : lvl;
    });
    await saveSettings({ ...settings, levels: nextLevels });
  };

  return (
    <div className="space-y-6">
      {/* Honest Demo Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        <p className="leading-relaxed">
          <strong>MODE DEMO — Pencatatan &amp; Verifikasi Manual:</strong> Modul ini mensimulasikan
          alur unggah bukti transfer dan verifikasi bendahara secara lokal. Aplikasi tidak
          terhubung ke gerbang pembayaran bank dan tidak memproses transaksi uang sungguhan.
        </p>
      </div>

      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Administrasi &amp; Verifikasi Pembayaran</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola biaya pendaftaran, biaya daftar ulang, verifikasi bendahara, dan penerbitan
            kuitansi.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('verifikasi')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'verifikasi'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Verifikasi &amp; Rekap
          </button>
          <button
            type="button"
            onClick={() => setTab('tarif')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'tarif'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pengaturan Tarif Biaya
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Pembayaran Terverifikasi (Demo)</p>
          <p className="text-2xl font-bold font-mono-tabular text-emerald-700 mt-1.5">
            {formatRupiah(summary.totalLunas)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Menunggu Verifikasi Bendahara</p>
          <p className="text-2xl font-bold font-mono-tabular text-amber-700 mt-1.5">
            {summary.totalPendingCount} transaksi
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Tagihan Belum Dibayar</p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1.5">
            {summary.totalUnpaidCount} tagihan
          </p>
        </div>
      </div>

      {tab === 'verifikasi' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter jenis pembayaran"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as PaymentType | 'ALL')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="ALL">Semua Jenis Biaya</option>
              <option value="pendaftaran">Biaya Pendaftaran</option>
              <option value="daftar_ulang">Biaya Daftar Ulang</option>
            </select>
            <select
              aria-label="Filter status pembayaran"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | 'ALL')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="ALL">Semua Status</option>
              <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
              <option value="lunas">Lunas Terverifikasi</option>
              <option value="belum_bayar">Belum Bayar</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Pendaftar</th>
                    <th className="py-3 px-4">Jenis Biaya</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4">Bukti / Unggah</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {flatPayments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        Tidak ada catatan pembayaran yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    flatPayments.map(({ applicant, payment }) => (
                      <tr key={payment.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{applicant.fullName}</p>
                          <p className="text-xs font-mono-tabular text-slate-500">
                            {applicant.registrationNumber} · {applicant.targetLevel}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {payment.type === 'pendaftaran'
                            ? 'Biaya Pendaftaran'
                            : 'Biaya Daftar Ulang'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(payment.amount)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {payment.proofFileName ? (
                            <div>
                              <p className="font-medium text-slate-800 truncate max-w-[200px]">
                                {payment.proofFileName}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {formatDateTimeId(payment.uploadedAt)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">Belum ada bukti</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span className={getPaymentStatusTextClass(payment.status)}>
                            {PAYMENT_STATUS_LABELS[payment.status]}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {payment.status === 'lunas' && (
                              <button
                                type="button"
                                onClick={() => onPrintKuitansi(applicant, payment)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Kuitansi
                              </button>
                            )}
                            {(payment.status === 'belum_bayar' || payment.status === 'ditolak') && (
                              <button
                                type="button"
                                onClick={() => handleUploadProof(applicant, payment.type)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                              >
                                <Upload className="h-3.5 w-3.5" />
                                Catat Bukti
                              </button>
                            )}
                            {payment.status === 'menunggu_verifikasi' && perms.canVerifyPayments && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVerifyPayment(applicant, payment.type, 'lunas')
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Verifikasi
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVerifyPayment(applicant, payment.type, 'ditolak')
                                  }
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 cursor-pointer"
                                  title="Tolak bukti"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'tarif' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Pengaturan Biaya Pendaftaran &amp; Daftar Ulang
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perubahan tarif akan langsung muncul pada halaman publik dan formulir pendaftar baru.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Jenjang</th>
                  <th className="py-3 px-4">Biaya Pendaftaran (Rp)</th>
                  <th className="py-3 px-4">Biaya Daftar Ulang (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {feeDraft.map((row) => (
                  <tr key={row.code}>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {row.name} ({row.code})
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        disabled={!perms.canVerifyPayments && !perms.canEditSettings}
                        value={row.registrationFee}
                        onChange={(e) =>
                          setFeeDraft((prev) =>
                            prev.map((item) =>
                              item.code === row.code
                                ? { ...item, registrationFee: Number(e.target.value) || 0 }
                                : item
                            )
                          )
                        }
                        className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 font-mono-tabular text-sm"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        disabled={!perms.canVerifyPayments && !perms.canEditSettings}
                        value={row.reRegistrationFee}
                        onChange={(e) =>
                          setFeeDraft((prev) =>
                            prev.map((item) =>
                              item.code === row.code
                                ? { ...item, reRegistrationFee: Number(e.target.value) || 0 }
                                : item
                            )
                          )
                        }
                        className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 font-mono-tabular text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(perms.canVerifyPayments || perms.canEditSettings) && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveFees}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <Save className="h-3.5 w-3.5" />
                Simpan Tarif Biaya
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
