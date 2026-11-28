import React, { useMemo, useState } from 'react';
import { Calendar, Megaphone, Printer, Save } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import { Applicant, STATUS_LABELS } from '../../types/ppdb';
import { formatDateTimeId, getStatusTextClass } from '../../utils/formatters';

interface AnnouncementModuleProps {
  onPrintSurat: (applicant: Applicant) => void;
}

export const AnnouncementModule: React.FC<AnnouncementModuleProps> = ({ onPrintSurat }) => {
  const { applicants, settings, session, saveSettings } = usePpdb();
  const canManage = ROLE_DEFINITIONS[session.role].canManageAnnouncements;

  const [config, setConfig] = useState(settings.announcement);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'diterima' | 'cadangan' | 'tidak_diterima'>('ALL');

  const decidedList = useMemo(() => {
    return applicants.filter((a) => {
      const isDecided =
        a.status === 'diterima' ||
        a.status === 'sudah_daftar_ulang' ||
        a.status === 'cadangan' ||
        a.status === 'tidak_diterima';
      if (!isDecided) return false;
      if (statusFilter === 'diterima') {
        return a.status === 'diterima' || a.status === 'sudah_daftar_ulang';
      }
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      return true;
    });
  }, [applicants, statusFilter]);

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    await saveSettings({
      ...settings,
      announcement: config,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Pengumuman Kelulusan &amp; Surat Keputusan</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Atur jadwal publikasi pengumuman kelulusan dan cetak Surat Kelulusan resmi bagi peserta.
        </p>
      </div>

      {/* Publication Controls */}
      <form
        onSubmit={handleSaveAnnouncement}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-start gap-3">
            <Megaphone className="h-5 w-5 text-slate-700 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Kontrol Publikasi Portal Cek Status
              </h3>
              <p className="text-xs text-slate-500">
                Saat publikasi aktif, pendaftar yang lolos verifikasi Nomor Pendaftaran + Tanggal
                Lahir dapat melihat hasil kelulusan dan mengunduh surat.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={config.isPublished}
              onChange={(e) => setConfig({ ...config, isPublished: e.target.checked })}
              className="h-4 w-4 accent-slate-900"
            />
            <span className="text-sm font-semibold text-slate-900">
              {config.isPublished ? 'Publikasi Aktif' : 'Draft / Belum Dipublikasikan'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jadwal Publikasi Otomatis
            </label>
            <input
              type="datetime-local"
              disabled={!canManage}
              value={config.publishAt}
              onChange={(e) => setConfig({ ...config, publishAt: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Batas Akhir Daftar Ulang
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={config.reRegistrationDeadline}
              onChange={(e) => setConfig({ ...config, reRegistrationDeadline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Awalan Surat SK
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={config.letterNumberPrefix}
              onChange={(e) => setConfig({ ...config, letterNumberPrefix: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Penandatangan SK
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={config.principalName}
              onChange={(e) => setConfig({ ...config, principalName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pesan Pengumuman bagi Peserta Diterima
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={config.generalMessage}
              onChange={(e) => setConfig({ ...config, generalMessage: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        </div>

        {canManage && (
          <div className="flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              Jadwal terpasang: {formatDateTimeId(config.publishAt)}
            </span>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Save className="h-3.5 w-3.5" />
              Simpan Pengaturan Pengumuman
            </button>
          </div>
        )}
      </form>

      {/* Decided Applicants Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Daftar Peserta yang Sudah Ditetapkan ({decidedList.length})
            </h3>
            <p className="text-xs text-slate-500">
              Cetak surat keputusan kelulusan untuk diserahkan atau diarsipkan panitia.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'diterima', label: 'Diterima' },
              { id: 'cadangan', label: 'Cadangan' },
              { id: 'tidak_diterima', label: 'Tidak Diterima' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setStatusFilter(
                    item.id as 'ALL' | 'diterima' | 'cadangan' | 'tidak_diterima'
                  )
                }
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  statusFilter === item.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">No. Pendaftaran</th>
                <th className="py-3 px-4">Nama Peserta</th>
                <th className="py-3 px-4">Jenjang</th>
                <th className="py-3 px-4 text-right">Nilai Akhir</th>
                <th className="py-3 px-4">Hasil Keputusan</th>
                <th className="py-3 px-4 text-right">Surat Kelulusan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {decidedList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Belum ada peserta yang ditetapkan hasil seleksinya pada kategori ini.
                  </td>
                </tr>
              ) : (
                decidedList.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-700">
                      {a.registrationNumber}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{a.fullName}</td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-700">
                      {a.targetLevel}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">
                      {a.selection.finalScore.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={getStatusTextClass(a.status)}>
                        {STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onPrintSurat(a)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Cetak SK
                      </button>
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
