import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { AdminMenuKey } from '../../types/ppdb';
import { hasMenuAccess } from '../../data/rbac';
import { formatDateTimeId, formatRupiah, isSameDayIso } from '../../utils/formatters';

interface AdminOverviewProps {
  onNavigate: (menu: AdminMenuKey) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ onNavigate }) => {
  const { applicants, settings, activities, session } = usePpdb();

  const stats = useMemo(() => {
    const todayIso = new Date().toISOString();
    const fallbackDemoDay = '2026-11-28T00:00:00Z';

    const todayCount = applicants.filter(
      (a) => isSameDayIso(a.createdAt, todayIso) || isSameDayIso(a.createdAt, fallbackDemoDay)
    ).length;

    const waitingVerif = applicants.filter(
      (a) => a.status === 'menunggu_verifikasi' || a.status === 'berkas_belum_lengkap'
    ).length;

    const verified = applicants.filter(
      (a) =>
        a.status !== 'menunggu_verifikasi' && a.status !== 'berkas_belum_lengkap'
    ).length;

    const accepted = applicants.filter(
      (a) => a.status === 'diterima' || a.status === 'sudah_daftar_ulang'
    ).length;

    const rejected = applicants.filter((a) => a.status === 'tidak_diterima').length;
    const reRegistered = applicants.filter((a) => a.status === 'sudah_daftar_ulang').length;

    const totalQuota = settings.levels
      .filter((l) => l.active)
      .reduce((sum, l) => sum + l.quota, 0);
    const remainingQuota = Math.max(0, totalQuota - reRegistered);

    const totalPaidRevenue = applicants.reduce((sum, a) => {
      const reg = a.payments.pendaftaran.status === 'lunas' ? a.payments.pendaftaran.amount : 0;
      const du = a.payments.daftar_ulang.status === 'lunas' ? a.payments.daftar_ulang.amount : 0;
      return sum + reg + du;
    }, 0);

    return {
      total: applicants.length,
      todayCount,
      waitingVerif,
      verified,
      accepted,
      rejected,
      reRegistered,
      totalQuota,
      remainingQuota,
      totalPaidRevenue,
    };
  }, [applicants, settings.levels]);

  // Consistent daily trend derived directly from applicant createdAt dates
  const trendData = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of applicants) {
      const key = a.createdAt.slice(0, 10);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries())
      .sort(([d1], [d2]) => d1.localeCompare(d2))
      .map(([date, count]) => ({
        tanggal: `${date.slice(8, 10)}/${date.slice(5, 7)}`,
        pendaftar: count,
      }));
  }, [applicants]);

  // Consistent level breakdown derived directly from applicants & active levels
  const levelChartData = useMemo(() => {
    return settings.levels
      .filter((l) => l.active)
      .map((l) => {
        const group = applicants.filter((a) => a.targetLevel === l.code);
        return {
          jenjang: l.code,
          pendaftar: group.length,
          diterima: group.filter(
            (a) => a.status === 'diterima' || a.status === 'sudah_daftar_ulang'
          ).length,
          kuota: l.quota,
        };
      });
  }, [applicants, settings.levels]);

  const kpiCards = [
    {
      label: 'Total Pendaftar',
      value: stats.total,
      sub: `Target kuota ${stats.totalQuota} kursi`,
      tone: 'text-slate-950',
      target: 'pendaftar' as AdminMenuKey,
    },
    {
      label: 'Pendaftar Hari Ini',
      value: stats.todayCount,
      sub: 'Masuk pada tanggal aktif',
      tone: 'text-slate-950',
      target: 'pendaftar' as AdminMenuKey,
    },
    {
      label: 'Menunggu Verifikasi',
      value: stats.waitingVerif,
      sub: 'Perlu pemeriksaan berkas',
      tone: 'text-amber-700',
      target: 'verifikasi' as AdminMenuKey,
    },
    {
      label: 'Sudah Terverifikasi',
      value: stats.verified,
      sub: 'Siap / sedang tahap seleksi',
      tone: 'text-sky-700',
      target: 'seleksi' as AdminMenuKey,
    },
    {
      label: 'Diterima',
      value: stats.accepted,
      sub: 'Termasuk yang sudah daftar ulang',
      tone: 'text-emerald-700',
      target: 'pengumuman' as AdminMenuKey,
    },
    {
      label: 'Tidak Diterima',
      value: stats.rejected,
      sub: 'Hasil penetapan panitia',
      tone: 'text-rose-700',
      target: 'pengumuman' as AdminMenuKey,
    },
    {
      label: 'Sudah Daftar Ulang',
      value: stats.reRegistered,
      sub: 'Terkonfirmasi kursi aktif',
      tone: 'text-emerald-700',
      target: 'daftar_ulang' as AdminMenuKey,
    },
    {
      label: 'Sisa Kuota',
      value: stats.remainingQuota,
      sub: `Dari total ${stats.totalQuota} daya tampung`,
      tone: 'text-slate-950',
      target: 'pengaturan' as AdminMenuKey,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Ringkasan Operasional · {settings.institutionName}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">
            Ikhtisar Penerimaan Tahun Pelajaran {settings.academicYear}
          </h2>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-500">Realisasi Pembayaran Terverifikasi (Demo)</p>
          <p className="text-lg font-bold font-mono-tabular text-slate-900">
            {formatRupiah(stats.totalPaidRevenue)}
          </p>
        </div>
      </div>

      {/* 8 KPI Stat Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const canNav = hasMenuAccess(session.role, card.target);
          return (
            <button
              key={card.label}
              type="button"
              disabled={!canNav}
              onClick={() => canNav && onNavigate(card.target)}
              className={`text-left bg-white rounded-xl border border-slate-200 p-5 transition-colors ${
                canNav ? 'hover:border-slate-300 cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                {canNav && <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
              </div>
              <p className={`text-3xl font-bold font-mono-tabular mt-2 ${card.tone}`}>
                {card.value}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 truncate">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Interactive Recharts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Statistik Pendaftaran Harian */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Statistik Pendaftaran Harian</h3>
              <p className="text-xs text-slate-500">
                Jumlah pendaftar masuk berdasarkan tanggal registrasi
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-slate-500">
              {trendData.length} hari tercatat
            </span>
          </div>

          <div className="h-64 w-full">
            {trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Belum ada data pendaftaran untuk ditampilkan.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="regGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={settings.primaryColor} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={settings.primaryColor} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="tanggal" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pendaftar"
                    name="Pendaftar"
                    stroke={settings.primaryColor}
                    strokeWidth={2.5}
                    fill="url(#regGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Statistik Berdasarkan Jenjang */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Statistik Berdasarkan Jenjang
              </h3>
              <p className="text-xs text-slate-500">
                Perbandingan jumlah pendaftar, diterima, dan kuota per jenjang
              </p>
            </div>
            <span className="text-xs text-slate-500">Data langsung</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="jenjang" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="pendaftar"
                  name="Total Pendaftar"
                  fill={settings.primaryColor}
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="diterima"
                  name="Diterima"
                  fill={settings.accentColor}
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Aktivitas Terbaru */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Aktivitas Terbaru</h3>
            <p className="text-xs text-slate-500">
              Riwayat pendaftaran, verifikasi, seleksi, pembayaran, dan pembaruan pengaturan
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            {activities.length} catatan
          </span>
        </div>

        {activities.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada aktivitas tercatat.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.slice(0, 8).map((act) => (
              <div
                key={act.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{act.action}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{act.detail}</p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs font-medium text-slate-700">{act.actorName}</p>
                  <p className="text-[11px] font-mono-tabular text-slate-400">
                    {formatDateTimeId(act.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
