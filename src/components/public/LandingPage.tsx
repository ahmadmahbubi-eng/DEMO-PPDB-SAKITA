import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileSearch,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { EducationLevelCode } from '../../types/ppdb';
import { buildWhatsappLink, formatRupiah } from '../../utils/formatters';
import { BrandMark } from '../shared/BrandMark';

interface LandingPageProps {
  onStartRegistration: (preselectedLevel?: EducationLevelCode) => void;
  onOpenStatusCheck: () => void;
  onOpenStaffLogin: () => void;
}

const HERO_IMG = '/src/assets/images/hero_campus_islamic_1795854404112.jpg';
const LIBRARY_IMG = '/src/assets/images/campus_library_learning_1795854403949.jpg';
const TAHFIDZ_IMG = '/src/assets/images/campus_tahfidz_hall_1795854405814.jpg';

const ADMISSION_STEPS = [
  {
    num: '01',
    title: 'Isi Formulir Daring',
    desc: 'Lengkapi data calon peserta didik, data orang tua/wali, serta unggah berkas persyaratan awal dari rumah.',
  },
  {
    num: '02',
    title: 'Verifikasi & Biaya Pendaftaran',
    desc: 'Panitia memverifikasi kelengkapan berkas dan bendahara mengonfirmasi pembayaran biaya seleksi.',
  },
  {
    num: '03',
    title: 'Seleksi & Wawancara',
    desc: 'Calon siswa mengikuti observasi akademik, membaca Al-Qur\'an, dan wawancara bersama orang tua sesuai jadwal.',
  },
  {
    num: '04',
    title: 'Pengumuman & Daftar Ulang',
    desc: 'Cek hasil kelulusan secara aman menggunakan nomor pendaftaran dan selesaikan daftar ulang sebelum batas waktu.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartRegistration,
  onOpenStatusCheck,
  onOpenStaffLogin,
}) => {
  const { settings, applicants } = usePpdb();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(settings.faqs[0]?.id ?? null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const activeLevels = useMemo(
    () => settings.levels.filter((l) => l.active),
    [settings.levels]
  );

  const activeWave = useMemo(
    () => settings.waves.find((w) => w.active) ?? settings.waves[0],
    [settings.waves]
  );

  const levelStats = useMemo(() => {
    return activeLevels.map((lvl) => {
      const totalApplicants = applicants.filter((a) => a.targetLevel === lvl.code).length;
      const confirmedReReg = applicants.filter(
        (a) => a.targetLevel === lvl.code && a.status === 'sudah_daftar_ulang'
      ).length;
      const accepted = applicants.filter(
        (a) =>
          a.targetLevel === lvl.code &&
          (a.status === 'diterima' || a.status === 'sudah_daftar_ulang')
      ).length;
      const remaining = Math.max(0, lvl.quota - confirmedReReg);
      const fillPercent = lvl.quota > 0 ? Math.min(100, Math.round((confirmedReReg / lvl.quota) * 100)) : 0;
      return { ...lvl, totalApplicants, accepted, confirmedReReg, remaining, fillPercent };
    });
  }, [activeLevels, applicants]);

  const totalQuota = useMemo(
    () => activeLevels.reduce((acc, l) => acc + l.quota, 0),
    [activeLevels]
  );

  const totalRemainingQuota = useMemo(
    () => levelStats.reduce((acc, l) => acc + l.remaining, 0),
    [levelStats]
  );

  const whatsappHref = buildWhatsappLink(
    settings.whatsappNumber,
    `Assalamu'alaikum Panitia PPDB ${settings.institutionName}, saya ingin berkonsultasi mengenai pendaftaran peserta didik baru TP ${settings.academicYear}.`
  );

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar — Strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-line brand wordmark */}
          <a
            href="#beranda"
            className="flex items-center gap-3 text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 min-w-0"
          >
            <BrandMark settings={settings} size="sm" />
            <span className="truncate max-w-[180px] sm:max-w-[260px]">
              {settings.whiteLabelMode ? settings.institutionName : 'SAKITA PPDB'}
            </span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#profil"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Profil
            </a>
            <a
              href="#program"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Program &amp; Kuota
            </a>
            <a
              href="#jadwal"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Alur &amp; Jadwal
            </a>
            <a
              href="#biaya"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Syarat &amp; Biaya
            </a>
            <a
              href="#faq"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onStartRegistration()}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg transition-opacity hover:opacity-92 cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: settings.primaryColor }}
            >
              Daftar Sekarang
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2.5 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm font-medium text-slate-700">
              <a
                href="#profil"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50"
              >
                Profil Lembaga
              </a>
              <a
                href="#program"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50"
              >
                Program &amp; Kuota
              </a>
              <a
                href="#jadwal"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50"
              >
                Alur &amp; Jadwal
              </a>
              <a
                href="#biaya"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50"
              >
                Syarat &amp; Biaya
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50"
              >
                Tanya Jawab
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenStaffLogin();
                }}
                className="text-left py-2 px-3 rounded-lg hover:bg-slate-50 text-slate-900 font-semibold cursor-pointer"
              >
                Login Panitia
              </button>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartRegistration();
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: settings.primaryColor }}
              >
                Daftar Sekarang
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenStatusCheck();
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cek Status Pendaftaran
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Non-sticky Demo Mode Strip */}
      <div className="bg-slate-900 text-slate-200 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs">
          <p className="leading-relaxed">
            <span className="font-bold text-[#D4B77C]">MODE DEMO</span>
            <span className="mx-2 text-slate-500">·</span>
            Seluruh data menggunakan data simulasi tersimpan lokal di browser. Jangan memasukkan
            dokumen atau data pribadi sungguhan.
          </p>
          <button
            type="button"
            onClick={onOpenStaffLogin}
            className="inline-flex items-center gap-1.5 font-semibold text-[#D4B77C] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Lock className="h-3.5 w-3.5" />
            Masuk Dashboard Panitia (Demo)
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <section
        id="beranda"
        className="relative overflow-hidden text-white"
        style={{ backgroundColor: settings.primaryColor }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-2">
                <p
                  className="text-xs sm:text-sm font-semibold tracking-wide"
                  style={{ color: settings.accentColor }}
                >
                  {settings.heroBadge}
                </p>
                <p className="text-sm text-slate-300 font-medium">
                  {settings.institutionName} · {settings.accreditationLabel}
                </p>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] text-white text-balance">
                {settings.heroTitle}
              </h1>

              <p className="text-base text-slate-200/90 leading-relaxed max-w-xl">
                {settings.heroSubtitle}
              </p>

              {/* Action Group: 1 Primary CTA + 2 clear secondary controls */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onStartRegistration()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold rounded-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: settings.accentColor,
                    color: settings.primaryColor,
                  }}
                >
                  Daftar Sekarang
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenStatusCheck}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/25 rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileSearch className="h-4 w-4" />
                  Cek Status Pendaftaran
                </button>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                <button
                  type="button"
                  onClick={onOpenStaffLogin}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Login Panitia &amp; Admin
                </button>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white underline underline-offset-4"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Konsultasi WhatsApp (+{settings.whatsappNumber})
                </a>
              </div>
            </div>

            {/* Architectural Photography Frame */}
            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-white/15 bg-slate-900">
                {!imgErrors.hero ? (
                  <img
                    src={HERO_IMG}
                    alt={`Lingkungan kampus ${settings.institutionName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((p) => ({ ...p, hero: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-800">
                    <BrandMark settings={settings} size="lg" inverted />
                    <p className="mt-4 text-lg font-semibold text-white">
                      {settings.institutionName}
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B192E]/85 via-[#0B192E]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      {settings.institutionSubtitle}
                    </p>
                    <p className="text-sm font-semibold text-white mt-0.5">
                      {settings.tagline}
                    </p>
                  </div>
                  <p className="text-xs font-mono-tabular text-[#D4B77C] whitespace-nowrap">
                    TP {settings.academicYear}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Summary Strip below Hero Split */}
          <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-300">Tahun Pelajaran</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-white mt-1">
                {settings.academicYear}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">{activeWave?.name || 'Gelombang Aktif'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Jenjang Dibuka</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-white mt-1">
                {activeLevels.length} Program
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeLevels.map((l) => l.code).join(' · ')}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Total Daya Tampung</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-white mt-1">
                {totalQuota} Kursi
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Tersisa {totalRemainingQuota} kursi daftar ulang
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Status Pengumuman</p>
              <p
                className="text-xl sm:text-2xl font-bold mt-1"
                style={{ color: settings.accentColor }}
              >
                {settings.announcement.isPublished ? 'Aktif Daring' : 'Terjadwal'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifikasi aman dua faktor
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Profil Lembaga & Keunggulan */}
      <section id="profil" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold text-slate-500">
                Profil Lembaga · Berdiri Sejak {settings.establishedYear}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                {settings.profileTitle}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {settings.profileDescription}
              </p>
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs font-semibold text-slate-500">Visi Pendidikan</p>
                <p className="text-sm text-slate-800 leading-relaxed font-medium">
                  &ldquo;{settings.profileVision}&rdquo;
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                  {!imgErrors.lib ? (
                    <img
                      src={LIBRARY_IMG}
                      alt="Ruang literasi dan pembelajaran modern"
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((p) => ({ ...p, lib: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 p-4 text-center">
                      Ruang Literasi &amp; STEM
                    </div>
                  )}
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                  {!imgErrors.tahfidz ? (
                    <img
                      src={TAHFIDZ_IMG}
                      alt="Masjid sekolah dan ruang pembinaan tahfidz"
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((p) => ({ ...p, tahfidz: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 p-4 text-center">
                      Masjid &amp; Aula Tahfidz
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Numbered Editorial Advantages */}
            <div className="lg:col-span-7 lg:pl-6">
              <div className="border-t border-slate-200 divide-y divide-slate-200">
                {settings.advantages.map((adv, idx) => (
                  <div key={adv.id} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
                    <div className="sm:col-span-2 font-mono-tabular text-sm font-semibold text-slate-400">
                      {String(idx + 1).padStart(2, '0')}.
                    </div>
                    <div className="sm:col-span-10 space-y-1.5">
                      <h3 className="text-lg font-semibold text-slate-900">{adv.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{adv.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Program Pendidikan & Kuota Penerimaan */}
      <section id="program" className="py-16 lg:py-24 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-slate-500">
                Program Pendidikan &amp; Kuota Penerimaan
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Pilihan Jenjang Pendidikan Tahun Pelajaran {settings.academicYear}
              </h2>
            </div>
            <p className="text-sm text-slate-600 tabular-nums">
              Sisa kuota diperbarui otomatis dari data pendaftaran aktif.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {levelStats.map((lvl) => (
              <div
                key={lvl.code}
                className="flex flex-col justify-between bg-white rounded-2xl border border-slate-200 p-6 transition-colors hover:border-slate-300"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">{lvl.subtitle}</p>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">{lvl.name}</h3>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700">
                      {lvl.code}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{lvl.description}</p>

                  <ul className="space-y-1.5 pt-1 text-xs text-slate-700">
                    {lvl.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 space-y-4">
                  {/* Quota progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Kuota Penerimaan</span>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        Sisa {lvl.remaining} / {lvl.quota} kursi
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, lvl.fillPercent)}%`,
                          backgroundColor: settings.primaryColor,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 font-mono-tabular">
                      <span>Pendaftar: {lvl.totalApplicants}</span>
                      <span>Daftar Pendaftaran: {formatRupiah(lvl.registrationFee)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartRegistration(lvl.code)}
                    className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg border border-slate-300 text-slate-900 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Daftar Jenjang {lvl.code}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alur & Jadwal Pendaftaran */}
      <section id="jadwal" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Alur 4 langkah */}
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-slate-500">Alur Pendaftaran</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Empat Tahap Sederhana Menuju Kursi Peserta Didik Baru
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {ADMISSION_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <span
                    className="font-mono-tabular text-sm font-bold"
                    style={{ color: settings.primaryColor }}
                  >
                    Tahap {step.num}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Jadwal PPDB */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-500">Jadwal Resmi PPDB</p>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Agenda &amp; Gelombang Pendaftaran
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Gelombang Aktif: <strong className="text-slate-800">{activeWave?.name}</strong>
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-5">Tahapan Kegiatan</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Rentang Tanggal</th>
                    <th className="py-3.5 px-5">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {settings.schedules.map((sch) => (
                    <tr key={sch.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-5 font-semibold text-slate-900">{sch.stage}</td>
                      <td className="py-4 px-5 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {sch.dateRange}
                      </td>
                      <td className="py-4 px-5 text-slate-600">{sch.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Persyaratan & Rincian Biaya Pendidikan */}
      <section id="biaya" className="py-16 lg:py-24 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Persyaratan */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-500">Persyaratan Pendaftaran</p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
                Dokumen yang Perlu Disiapkan
              </h2>
            </div>
            <ul className="space-y-3 bg-white rounded-2xl border border-slate-200 p-6">
              {settings.requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="font-mono-tabular text-xs font-bold text-slate-400 mt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="leading-relaxed">{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Rincian Biaya */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-500">Transparansi Biaya Pendidikan</p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
                Rincian Biaya Pendaftaran &amp; Daftar Ulang
              </h2>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-5">Jenjang</th>
                      <th className="py-3.5 px-5 text-right">Biaya Pendaftaran</th>
                      <th className="py-3.5 px-5 text-right">Biaya Daftar Ulang</th>
                      <th className="py-3.5 px-5 text-right">Estimasi SPP / Bln</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {activeLevels.map((lvl) => (
                      <tr key={lvl.code} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900">{lvl.name}</p>
                          <p className="text-xs text-slate-500">{lvl.subtitle}</p>
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-tabular font-medium text-slate-800 whitespace-nowrap">
                          {formatRupiah(lvl.registrationFee)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(lvl.reRegistrationFee)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                          {formatRupiah(lvl.monthlyFeeEstimate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                Biaya daftar ulang mencakup uang pangkal/pengembangan pendidikan, seragam wajib, dan
                buku paket tahun pertama. Seluruh rincian dapat disesuaikan oleh administrator
                lembaga.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ & Kontak WhatsApp */}
      <section id="faq" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-semibold text-slate-500">Pertanyaan Umum (FAQ)</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
                Informasi yang Sering Ditanyakan Orang Tua
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {settings.faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-semibold text-slate-900">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Consultation & Conversion Panel */}
          <div className="lg:col-span-5">
            <div
              className="rounded-2xl p-8 text-white space-y-6"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <div className="space-y-2">
                <p
                  className="text-xs font-semibold"
                  style={{ color: settings.accentColor }}
                >
                  Layanan Informasi &amp; Sekretariat PPDB
                </p>
                <h3 className="text-2xl font-bold tracking-tight">
                  Butuh Bantuan Pendaftaran?
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Tim panitia siap membantu orang tua mengenai jadwal observasi, program asrama,
                  maupun rincian biaya pendidikan.
                </p>
              </div>

              <div className="space-y-3 text-sm text-slate-200 border-y border-white/15 py-5">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#D4B77C]" />
                  <span>{settings.address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                  <span className="font-mono-tabular">+{settings.whatsappNumber}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                  <span>{settings.email}</span>
                </div>
              </div>

              <div className="space-y-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-bold rounded-lg transition-opacity hover:opacity-95"
                  style={{
                    backgroundColor: settings.accentColor,
                    color: settings.primaryColor,
                  }}
                >
                  <MessageCircle className="h-4 w-4" />
                  Hubungi Panitia via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => onStartRegistration()}
                  className="w-full py-3 px-5 text-sm font-semibold text-white border border-white/25 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Mulai Pendaftaran Online
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-sm">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-white font-semibold">
              <BrandMark settings={settings} size="sm" inverted />
              <span>{settings.institutionName}</span>
            </div>
            <p className="text-xs text-slate-400">
              {settings.whiteLabelMode
                ? `Portal Resmi Penerimaan Peserta Didik Baru TP ${settings.academicYear}`
                : `Didukung oleh SAKITA PPDB — Smart Admission System · ${settings.tagline}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <button
              type="button"
              onClick={() => onStartRegistration()}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Formulir PPDB
            </button>
            <button
              type="button"
              onClick={onOpenStatusCheck}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Cek Status
            </button>
            <button
              type="button"
              onClick={onOpenStaffLogin}
              className="text-[#D4B77C] hover:underline cursor-pointer font-medium"
            >
              Login Panitia
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
