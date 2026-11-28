import React, { useMemo } from 'react';
import { CheckCircle2, Printer } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import { Applicant, PAYMENT_STATUS_LABELS, STATUS_LABELS } from '../../types/ppdb';
import {
  formatDateTimeId,
  formatRupiah,
  getPaymentStatusTextClass,
  getStatusTextClass,
} from '../../utils/formatters';

interface ReRegistrationModuleProps {
  onPrintSurat: (applicant: Applicant) => void;
}

export const ReRegistrationModule: React.FC<ReRegistrationModuleProps> = ({ onPrintSurat }) => {
  const { applicants, settings, session, updateApplicant, notify } = usePpdb();
  const canConfirm = ROLE_DEFINITIONS[session.role].canConfirmReRegistration;

  const acceptedStudents = useMemo(
    () =>
      applicants.filter(
        (a) => a.status === 'diterima' || a.status === 'sudah_daftar_ulang'
      ),
    [applicants]
  );

  const levelSummary = useMemo(() => {
    return settings.levels
      .filter((l) => l.active)
      .map((lvl) => {
        const group = acceptedStudents.filter((a) => a.targetLevel === lvl.code);
        const done = group.filter((a) => a.status === 'sudah_daftar_ulang').length;
        return {
          code: lvl.code,
          name: lvl.name,
          quota: lvl.quota,
          accepted: group.length,
          done,
          remaining: Math.max(0, lvl.quota - done),
        };
      });
  }, [acceptedStudents, settings.levels]);

  const handleConfirm = async (a: Applicant) => {
    if (!canConfirm) return;
    const updated: Applicant = {
      ...a,
      status: 'sudah_daftar_ulang',
      reRegistrationConfirmed: true,
      reRegistrationDate: new Date().toISOString(),
      reRegistrationNotes: `Dikonfirmasi daftar ulang oleh ${session.userName}.`,
    };
    const res = await updateApplicant(updated, {
      action: 'Konfirmasi Daftar Ulang Selesai',
      detail: `${a.fullName} (${a.registrationNumber}) resmi tercatat Sudah Daftar Ulang pada jenjang ${a.targetLevel}.`,
      category: 'pengumuman',
    });
    if (res.ok) {
      notify(
        'success',
        'Daftar Ulang Dikonfirmasi',
        `${a.fullName} kini berstatus Sudah Daftar Ulang.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Manajemen Daftar Ulang</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Pantau konfirmasi peserta yang diterima, kelengkapan pembayaran daftar ulang, dan realisasi
          kursi per jenjang.
        </p>
      </div>

      {/* Per-Level Rekap Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {levelSummary.map((lvl) => (
          <div key={lvl.code} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-bold text-slate-500">{lvl.code}</p>
            <p className="text-xl font-bold font-mono-tabular text-slate-900 mt-1">
              {lvl.done}/{lvl.quota}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Diterima: {lvl.accepted} · Sisa {lvl.remaining}
            </p>
          </div>
        ))}
      </div>

      {/* Accepted List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">
            Rekap Peserta Diterima &amp; Daftar Ulang ({acceptedStudents.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Peserta</th>
                <th className="py-3 px-4">Jenjang</th>
                <th className="py-3 px-4">Biaya Daftar Ulang</th>
                <th className="py-3 px-4">Status Daftar Ulang</th>
                <th className="py-3 px-4">Tanggal Konfirmasi</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {acceptedStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Belum ada peserta berstatus Diterima.
                  </td>
                </tr>
              ) : (
                acceptedStudents.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{a.fullName}</p>
                      <p className="text-xs font-mono-tabular text-slate-500">
                        {a.registrationNumber} · {a.whatsappNumber}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-700">
                      {a.targetLevel}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-mono-tabular font-semibold text-slate-900">
                        {formatRupiah(a.payments.daftar_ulang.amount)}
                      </p>
                      <p className={getPaymentStatusTextClass(a.payments.daftar_ulang.status)}>
                        {PAYMENT_STATUS_LABELS[a.payments.daftar_ulang.status]}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={getStatusTextClass(a.status)}>
                        {STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                      {a.reRegistrationDate ? formatDateTimeId(a.reRegistrationDate) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPrintSurat(a)}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                          title="Cetak Surat Kelulusan"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        {a.status !== 'sudah_daftar_ulang' && canConfirm && (
                          <button
                            type="button"
                            onClick={() => handleConfirm(a)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
                            style={{ backgroundColor: settings.primaryColor }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Konfirmasi Daftar Ulang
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
      </div>
    </div>
  );
};
