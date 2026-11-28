import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import { RegistrationStatus, STATUS_LABELS } from '../../types/ppdb';
import { exportFullReportExcel } from '../../utils/excelHelper';
import { formatRupiah } from '../../utils/formatters';

const STATUS_COLORS: Record<RegistrationStatus, string> = {
  menunggu_verifikasi: '#D97706',
  berkas_belum_lengkap: '#E11D48',
  terverifikasi: '#0284C7',
  mengikuti_seleksi: '#2563EB',
  diterima: '#059669',
  cadangan: '#B45309',
  tidak_diterima: '#9F1239',
  sudah_daftar_ulang: '#0B192E',
};

export const ReportsModule: React.FC = () => {
  const { applicants, settings, session, notify } = usePpdb();
  const canExport = ROLE_DEFINITIONS[session.role].canExportReports;

  const levelRows = useMemo(() => {
    return settings.levels
      .filter((l) => l.active)
      .map((l) => {
        const group = applicants.filter((a) => a.targetLevel === l.code);
        const verified = group.filter(
          (a) => a.status !== 'menunggu_verifikasi' && a.status !== 'berkas_belum_lengkap'
        ).length;
        const accepted = group.filter(
          (a) => a.status === 'diterima' || a.status === 'sudah_daftar_ulang'
        ).length;
        const reReg = group.filter((a) => a.status === 'sudah_daftar_ulang').length;
        const paidTotal = group.reduce((sum, a) => {
          const r = a.payments.pendaftaran.status === 'lunas' ? a.payments.pendaftaran.amount : 0;
          const d = a.payments.daftar_ulang.status === 'lunas' ? a.payments.daftar_ulang.amount : 0;
          return sum + r + d;
        }, 0);
        return {
          code: l.code,
          name: l.name,
          quota: l.quota,
          total: group.length,
          verified,
          accepted,
          reReg,
          remaining: Math.max(0, l.quota - reReg),
          paidTotal,
        };
      });
  }, [applicants, settings.levels]);

  const statusDistribution = useMemo(() => {
    const counts = new Map<RegistrationStatus, number>();
    for (const a of applicants) {
      counts.set(a.status, (counts.get(a.status) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([status, value]) => ({
      name: STATUS_LABELS[status],
      value,
      color: STATUS_COLORS[status],
    }));
  }, [applicants]);

  const totals = useMemo(() => {
    return levelRows.reduce(
      (acc, r) => ({
        quota: acc.quota + r.quota,
        total: acc.total + r.total,
        verified: acc.verified + r.verified,
        accepted: acc.accepted + r.accepted,
        reReg: acc.reReg + r.reReg,
        remaining: acc.remaining + r.remaining,
        paidTotal: acc.paidTotal + r.paidTotal,
      }),
      { quota: 0, total: 0, verified: 0, accepted: 0, reReg: 0, remaining: 0, paidTotal: 0 }
    );
  }, [levelRows]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Laporan &amp; Analitik PPDB</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Rekapitulasi pendaftar, rasio keterisian kuota, komposisi status, dan realisasi biaya
            TP {settings.academicYear}.
          </p>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Laporan
          </button>
          {canExport && (
            <button
              type="button"
              onClick={() => {
                exportFullReportExcel(applicants, settings);
                notify(
                  'success',
                  'Laporan Excel Diunduh',
                  'Workbook berisi 3 lembar: Ringkasan Jenjang, Data Pendaftar, dan Rekap Pembayaran.'
                );
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor Laporan Lengkap (.xlsx)
            </button>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Perbandingan Kuota, Pendaftar, dan Daftar Ulang per Jenjang
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelRows} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
                <Bar dataKey="quota" name="Kuota" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="total"
                  name="Pendaftar"
                  fill={settings.primaryColor}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="reReg"
                  name="Sudah Daftar Ulang"
                  fill={settings.accentColor}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Komposisi Status Pendaftar</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2">
                <span className="truncate text-slate-600">{item.name}</span>
                <span className="font-mono-tabular font-bold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recap Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">
            Tabel Rekapitulasi Penerimaan per Jenjang
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Jenjang</th>
                <th className="py-3 px-4 text-right">Kuota</th>
                <th className="py-3 px-4 text-right">Pendaftar</th>
                <th className="py-3 px-4 text-right">Terverifikasi</th>
                <th className="py-3 px-4 text-right">Diterima</th>
                <th className="py-3 px-4 text-right">Daftar Ulang</th>
                <th className="py-3 px-4 text-right">Sisa Kuota</th>
                <th className="py-3 px-4 text-right">Realisasi Biaya (Demo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {levelRows.map((r) => (
                <tr key={r.code} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {r.name} ({r.code})
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{r.quota}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold">{r.total}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{r.verified}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700 font-semibold">
                    {r.accepted}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold">{r.reReg}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{r.remaining}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-medium whitespace-nowrap">
                    {formatRupiah(r.paidTotal)}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold text-slate-950">
                <td className="py-3.5 px-4">Total Keseluruhan</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular">{totals.quota}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular">{totals.total}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular">{totals.verified}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular text-emerald-700">
                  {totals.accepted}
                </td>
                <td className="py-3.5 px-4 text-right font-mono-tabular">{totals.reReg}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular">{totals.remaining}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular whitespace-nowrap">
                  {formatRupiah(totals.paidTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
