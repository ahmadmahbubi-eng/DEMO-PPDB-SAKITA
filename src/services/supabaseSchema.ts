/**
 * Blueprint Arsitektur Integrasi Supabase (Tahap Produksi).
 *
 * CATATAN KEAMANAN:
 * - Pada Tahap 1 (Mode Demo), aplikasi menggunakan penyimpanan lokal browser (LocalStoragePpdbRepository).
 * - Tidak ada Supabase URL, anon key, ataupun service_role key yang tertanam di frontend.
 * - Saat migrasi ke tahap produksi, buat adapter SupabasePpdbRepository yang mengimplementasikan
 *   interface PpdbRepository di src/services/repository.ts menggunakan VITE_SUPABASE_URL dan
 *   VITE_SUPABASE_ANON_KEY (JANGAN PERNAH menggunakan service_role key di frontend).
 */

export const SUPABASE_SCHEMA_BLUEPRINT = `-- SAKITA PPDB — Blueprint Skema PostgreSQL & Row Level Security (Supabase)
-- Status: Siap pakai untuk tahap integrasi produksi (BELUM AKTIF di Mode Demo)

create type public.user_role as enum (
  'super_admin', 'admin_lembaga', 'panitia_ppdb', 'tim_seleksi', 'bendahara', 'pimpinan', 'pendaftar'
);

create type public.registration_status as enum (
  'menunggu_verifikasi', 'berkas_belum_lengkap', 'terverifikasi',
  'mengikuti_seleksi', 'diterima', 'cadangan', 'tidak_diterima', 'sudah_daftar_ulang'
);

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  white_label_mode boolean default false,
  academic_year text not null,
  settings_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  institution_id uuid references public.institutions(id),
  full_name text not null,
  role public.user_role not null default 'pendaftar',
  active boolean not null default true,
  created_at timestamptz default now()
);

create table public.applicants (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  registration_number text unique not null,
  status public.registration_status not null default 'menunggu_verifikasi',
  full_name text not null,
  nisn text,
  gender text not null,
  birth_place text not null,
  birth_date date not null,
  target_level text not null,
  parent_whatsapp text not null,
  parent_email text not null,
  student_payload jsonb not null,
  selection_payload jsonb not null default '{}'::jsonb,
  re_registration_confirmed boolean not null default false,
  created_at timestamptz default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.applicants(id) on delete cascade,
  payment_type text not null check (payment_type in ('pendaftaran', 'daftar_ulang')),
  amount numeric(14,2) not null,
  status text not null check (status in ('belum_bayar', 'menunggu_verifikasi', 'lunas', 'ditolak')),
  proof_storage_path text,
  receipt_number text unique,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz
);

-- Aktifkan Row Level Security (RLS)
alter table public.institutions enable row level security;
alter table public.profiles enable row level security;
alter table public.applicants enable row level security;
alter table public.payments enable row level security;

-- Kebijakan contoh: staf lembaga hanya dapat membaca pendaftar di lembaganya sendiri
-- Pengecekan status publik dilakukan melalui RPC aman (nomor_pendaftaran + tanggal_lahir)
-- tanpa membuka SELECT bebas ke tabel applicants.`;
