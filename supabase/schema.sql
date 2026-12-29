-- ============================================================================
-- QRCraft — Production PostgreSQL Schema, Indexes, Triggers, RLS & Seed Data
-- Run this file once in Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. QR Templates / Presets
create table if not exists public.qr_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default 'minimal'
    check (category in ('business', 'cafe', 'wifi', 'telegram', 'social', 'minimal')),
  config jsonb not null default '{}'::jsonb,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_qr_templates_active_order
  on public.qr_templates (is_active, sort_order);

drop trigger if exists trg_qr_templates_updated_at on public.qr_templates;
create trigger trg_qr_templates_updated_at
  before update on public.qr_templates
  for each row execute function public.set_updated_at();

-- 2. QR Studio Backgrounds (Background Slider)
create table if not exists public.qr_backgrounds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'minimal'
    check (category in ('minimal', 'gradient', 'dark', 'warm', 'cool', 'texture')),
  type text not null default 'solid'
    check (type in ('solid', 'linear', 'radial', 'transparent')),
  color1 text not null default '#FFFFFF',
  color2 text,
  color3 text,
  angle integer not null default 135,
  css_value text not null,
  grain boolean not null default false,
  is_dark_surface boolean not null default false,
  recommended_fg text not null default '#0F1412',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_qr_backgrounds_active_order
  on public.qr_backgrounds (is_active, sort_order);

drop trigger if exists trg_qr_backgrounds_updated_at on public.qr_backgrounds;
create trigger trg_qr_backgrounds_updated_at
  before update on public.qr_backgrounds
  for each row execute function public.set_updated_at();

-- 3. Dynamic QR / Short Links (/r/[slug])
create table if not exists public.dynamic_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null default 'Dynamic QR',
  target_url text not null,
  scan_count bigint not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dynamic_links_slug on public.dynamic_links (slug);
create index if not exists idx_dynamic_links_active on public.dynamic_links (is_active);

drop trigger if exists trg_dynamic_links_updated_at on public.dynamic_links;
create trigger trg_dynamic_links_updated_at
  before update on public.dynamic_links
  for each row execute function public.set_updated_at();

-- 4. Trilingual Announcement Banners
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_uz text not null,
  title_ru text not null,
  title_en text not null,
  message_uz text not null default '',
  message_ru text not null default '',
  message_en text not null default '',
  type text not null default 'info' check (type in ('info', 'promo', 'warning')),
  cta_label_uz text,
  cta_label_ru text,
  cta_label_en text,
  cta_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_active on public.announcements (is_active);

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

-- 5. Trilingual FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question_uz text not null,
  question_ru text not null,
  question_en text not null,
  answer_uz text not null,
  answer_ru text not null,
  answer_en text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_faqs_active_order on public.faqs (is_active, sort_order);

drop trigger if exists trg_faqs_updated_at on public.faqs;
create trigger trg_faqs_updated_at
  before update on public.faqs
  for each row execute function public.set_updated_at();

-- 6. User Feedback / Contact Messages
create table if not exists public.feedback_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null default '',
  subject text not null default 'Umumiy murojaat',
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'resolved')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feedback_status_created
  on public.feedback_messages (status, created_at desc);

drop trigger if exists trg_feedback_updated_at on public.feedback_messages;
create trigger trg_feedback_updated_at
  before update on public.feedback_messages
  for each row execute function public.set_updated_at();

-- 7. Site Settings (Singleton)
create table if not exists public.site_settings (
  id text primary key default 'default',
  site_name text not null default 'QRCraft',
  default_locale text not null default 'uz' check (default_locale in ('uz', 'ru', 'en')),
  default_theme text not null default 'light' check (default_theme in ('light', 'dark')),
  maintenance_mode boolean not null default false,
  allow_public_dynamic_qr boolean not null default true,
  max_logo_size_mb integer not null default 5,
  footer_author text not null default 'No''monjon Alisherov',
  footer_telegram_handle text not null default '@nomonjon_alisherov',
  footer_telegram_url text not null default 'https://t.me/nomonjon_alisherov',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- 8. Analytics Events
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null
    check (event_type in ('visit', 'qr_generate', 'qr_download', 'qr_copy', 'bulk_export', 'dynamic_scan')),
  qr_type text,
  export_format text,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_created_at
  on public.analytics_events (created_at desc);
create index if not exists idx_analytics_event_type
  on public.analytics_events (event_type);

-- 9. Admin Audit Logs (Service Role Only)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);

-- 10. Admin Login Attempts (Serverless Brute-Force Rate Limiting)
create table if not exists public.admin_login_attempts (
  id uuid primary key default gen_random_uuid(),
  ip_address text not null,
  success boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_login_attempts_ip_created
  on public.admin_login_attempts (ip_address, created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY (Strict Policies)
-- ============================================================================

alter table public.qr_templates enable row level security;
alter table public.qr_backgrounds enable row level security;
alter table public.dynamic_links enable row level security;
alter table public.announcements enable row level security;
alter table public.faqs enable row level security;
alter table public.feedback_messages enable row level security;
alter table public.site_settings enable row level security;
alter table public.analytics_events enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.admin_login_attempts enable row level security;

-- Public read-only policies for active records
drop policy if exists "Public read active templates" on public.qr_templates;
create policy "Public read active templates"
  on public.qr_templates for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public read active backgrounds" on public.qr_backgrounds;
create policy "Public read active backgrounds"
  on public.qr_backgrounds for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public read active dynamic links" on public.dynamic_links;
create policy "Public read active dynamic links"
  on public.dynamic_links for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public read active announcements" on public.announcements;
create policy "Public read active announcements"
  on public.announcements for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public read active faqs" on public.faqs;
create policy "Public read active faqs"
  on public.faqs for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

-- Public INSERT-only policies (no SELECT granted to anon; client uses plain .insert())
drop policy if exists "Public insert feedback" on public.feedback_messages;
create policy "Public insert feedback"
  on public.feedback_messages for insert
  to anon, authenticated
  with check (char_length(name) > 0 and char_length(message) > 0);

drop policy if exists "Public insert analytics" on public.analytics_events;
create policy "Public insert analytics"
  on public.analytics_events for insert
  to anon, authenticated
  with check (event_type in ('visit', 'qr_generate', 'qr_download', 'qr_copy', 'bulk_export'));

-- ============================================================================
-- SEED DATA: Default Settings, 24 Studio Backgrounds, 12 Templates, 5 FAQs
-- ============================================================================

insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;

-- Seed 24 Studio Backgrounds (only if table is empty)
insert into public.qr_backgrounds (name, category, type, color1, color2, color3, angle, css_value, grain, is_dark_surface, recommended_fg, sort_order)
select * from (values
  ('Pure White', 'minimal', 'solid', '#FFFFFF', null, null, 135, '#FFFFFF', false, false, '#0F1412', 1),
  ('Warm Paper', 'minimal', 'solid', '#F6F5F0', null, null, 135, '#F6F5F0', false, false, '#1A1917', 2),
  ('Swiss Ash', 'minimal', 'solid', '#ECEFEA', null, null, 135, '#ECEFEA', false, false, '#0F1412', 3),
  ('Transparent', 'minimal', 'transparent', 'transparent', null, null, 135, 'transparent', false, false, '#0F1412', 4),
  ('Warm Sand', 'warm', 'linear', '#F7F1E5', '#E8DAC2', null, 145, 'linear-gradient(145deg, #F7F1E5 0%, #E8DAC2 100%)', false, false, '#2B2118', 5),
  ('Terracotta Mist', 'warm', 'linear', '#F9EAE2', '#EAC5B0', null, 135, 'linear-gradient(135deg, #F9EAE2 0%, #EAC5B0 100%)', false, false, '#3D1C12', 6),
  ('Amber Silk', 'warm', 'linear', '#FEF6E4', '#F5DEB3', null, 120, 'linear-gradient(120deg, #FEF6E4 0%, #F5DEB3 100%)', false, false, '#2D210B', 7),
  ('Espresso Cream', 'warm', 'linear', '#F4ECE4', '#DECBB8', null, 160, 'linear-gradient(160deg, #F4ECE4 0%, #DECBB8 100%)', true, false, '#2A1E17', 8),
  ('Forest Mist', 'cool', 'linear', '#EAF5F2', '#CBE5DD', null, 140, 'linear-gradient(140deg, #EAF5F2 0%, #CBE5DD 100%)', false, false, '#0B2923', 9),
  ('Sage Studio', 'cool', 'linear', '#EEF3EC', '#D3E0CF', null, 150, 'linear-gradient(150deg, #EEF3EC 0%, #D3E0CF 100%)', false, false, '#142417', 10),
  ('Nordic Slate', 'cool', 'linear', '#EDF2F5', '#CFDCE4', null, 135, 'linear-gradient(135deg, #EDF2F5 0%, #CFDCE4 100%)', false, false, '#10202B', 11),
  ('Glacier Glass', 'cool', 'linear', '#F0F8F7', '#D7ECE9', '#E7F2F0', 125, 'linear-gradient(125deg, #F0F8F7 0%, #D7ECE9 55%, #E7F2F0 100%)', false, false, '#0C2926', 12),
  ('Emerald Breeze', 'gradient', 'linear', '#E4F7F4', '#BBEAE2', '#DCF2EE', 135, 'linear-gradient(135deg, #E4F7F4 0%, #BBEAE2 50%, #DCF2EE 100%)', false, false, '#09342F', 13),
  ('Desert Horizon', 'gradient', 'linear', '#FAF3E8', '#F2D8BE', '#E9C7AE', 130, 'linear-gradient(130deg, #FAF3E8 0%, #F2D8BE 52%, #E9C7AE 100%)', false, false, '#2E1E14', 14),
  ('Coastal Fog', 'gradient', 'linear', '#F2F5F4', '#D8E4E1', '#C5D7D4', 165, 'linear-gradient(165deg, #F2F5F4 0%, #D8E4E1 50%, #C5D7D4 100%)', false, false, '#11211E', 15),
  ('Sunlit Linen', 'gradient', 'radial', '#FFFDF7', '#EFE5D1', null, 0, 'radial-gradient(circle at 30% 25%, #FFFDF7 0%, #EFE5D1 100%)', false, false, '#221D15', 16),
  ('Obsidian Matte', 'dark', 'solid', '#0F1412', null, null, 135, '#0F1412', false, true, '#F2F5F3', 17),
  ('Graphite Silk', 'dark', 'linear', '#161D1A', '#0B0F0D', null, 145, 'linear-gradient(145deg, #161D1A 0%, #0B0F0D 100%)', false, true, '#E7F4F1', 18),
  ('Deep Pine', 'dark', 'linear', '#0E2420', '#071412', null, 135, 'linear-gradient(135deg, #0E2420 0%, #071412 100%)', false, true, '#5EEAD4', 19),
  ('Sea Slate', 'dark', 'linear', '#13222B', '#0A1218', null, 150, 'linear-gradient(150deg, #13222B 0%, #0A1218 100%)', false, true, '#E2EFF5', 20),
  ('Charcoal Bronze', 'dark', 'linear', '#211C18', '#100E0C', null, 135, 'linear-gradient(135deg, #211C18 0%, #100E0C 100%)', false, true, '#F5D08A', 21),
  ('Grain Stone', 'texture', 'linear', '#F1F2EE', '#DFE3DB', null, 145, 'linear-gradient(145deg, #F1F2EE 0%, #DFE3DB 100%)', true, false, '#141A17', 22),
  ('Grain Clay', 'texture', 'linear', '#EFE7DF', '#DDD0C3', null, 135, 'linear-gradient(135deg, #EFE7DF 0%, #DDD0C3 100%)', true, false, '#2A1F18', 23),
  ('Grain Obsidian', 'texture', 'linear', '#171C1A', '#0C100E', null, 140, 'linear-gradient(140deg, #171C1A 0%, #0C100E 100%)', true, true, '#F2F5F3', 24)
) as v(name, category, type, color1, color2, color3, angle, css_value, grain, is_dark_surface, recommended_fg, sort_order)
where not exists (select 1 from public.qr_backgrounds limit 1);

-- Seed 12 Starter Templates
insert into public.qr_templates (name, description, category, config, is_featured, sort_order)
select * from (values
  ('Swiss Minimal', 'Toza oq karta, aniq to''q siyoh va yumshoq burchaklar', 'minimal', '{"fgType":"solid","fgColor":"#0F1412","dotType":"rounded","cardBgType":"solid","cardBgColor":"#FFFFFF","frameStyle":"minimal-border","frameText":"SKANERLANG","frameColor":"#0F1412","frameTextColor":"#0F1412"}'::jsonb, true, 1),
  ('Emerald Studio', 'Zumrad-teal gradient va zamonaviy pastki banner', 'business', '{"fgType":"linear","fgColor":"#0F4C46","fgColor2":"#0D9488","dotType":"classy-rounded","cardBgType":"linear","cardBgColor":"#EAF5F2","cardBgColor2":"#CBE5DD","frameStyle":"bottom-banner","frameText":"SAYTGA O''TING","frameColor":"#0D9488","frameTextColor":"#FFFFFF"}'::jsonb, true, 2),
  ('Espresso Menyu', 'Qahvaxona va restoran menyulari uchun iliq qum palitrasi', 'cafe', '{"fgType":"solid","fgColor":"#2E1C13","dotType":"dots","cardBgType":"linear","cardBgColor":"#F7F1E5","cardBgColor2":"#E8DAC2","logoPresetId":"coffee","errorCorrection":"H","frameStyle":"rounded-card","frameText":"MENYU","frameColor":"#2E1C13","frameTextColor":"#FAF5EE"}'::jsonb, true, 3),
  ('Mehmon Wi-Fi', 'Ofis va kafe mehmonlari uchun tezkor Wi-Fi kartasi', 'wifi', '{"contentType":"wifi","fgType":"linear","fgColor":"#0F2942","fgColor2":"#0D9488","dotType":"rounded","cardBgType":"linear","cardBgColor":"#EDF2F5","cardBgColor2":"#CFDCE4","logoPresetId":"wifi","errorCorrection":"H","frameStyle":"top-banner","frameText":"BEPUL WI-FI","frameColor":"#0F2942","frameTextColor":"#FFFFFF"}'::jsonb, true, 4),
  ('Telegram Kanal', 'Telegram kanal va botlar uchun aniq ko''k-moviy uslub', 'telegram', '{"contentType":"telegram","fgType":"linear","fgColor":"#0369A1","fgColor2":"#0284C7","dotType":"extra-rounded","cardBgType":"solid","cardBgColor":"#F0F9FF","logoPresetId":"telegram","errorCorrection":"H","frameStyle":"badge","frameText":"TELEGRAM","frameColor":"#0284C7","frameTextColor":"#FFFFFF"}'::jsonb, true, 5),
  ('Obsidian VIP', 'Premium vizitka va tadbirlar uchun qora-oltin uslub', 'business', '{"fgType":"linear","fgColor":"#F5D08A","fgColor2":"#D97706","dotType":"classy","cardBgType":"linear","cardBgColor":"#211C18","cardBgColor2":"#100E0C","frameStyle":"corner-brackets","frameText":"VIP ACCESS","frameColor":"#F5D08A","frameTextColor":"#F5D08A"}'::jsonb, true, 6),
  ('Instagram Creator', 'Blogerlar va brendlar uchun terrakota rangli profil QR', 'social', '{"contentType":"instagram","fgType":"linear","fgColor":"#7C2D12","fgColor2":"#C2410C","dotType":"extra-rounded","cardBgType":"linear","cardBgColor":"#F9EAE2","cardBgColor2":"#EAC5B0","logoPresetId":"instagram","errorCorrection":"H","frameStyle":"phone","frameText":"OBUNA BO''LING","frameColor":"#7C2D12","frameTextColor":"#FFFFFF"}'::jsonb, false, 7),
  ('WhatsApp Aloqa', 'Mijozlar bilan tezkor bog''lanish uchun botanic karta', 'social', '{"contentType":"whatsapp","fgType":"solid","fgColor":"#14532D","dotType":"rounded","cardBgType":"linear","cardBgColor":"#EEF3EC","cardBgColor2":"#D3E0CF","logoPresetId":"whatsapp","errorCorrection":"H","frameStyle":"bottom-banner","frameText":"WHATSAPP","frameColor":"#15803D","frameTextColor":"#FFFFFF"}'::jsonb, false, 8),
  ('Deep Pine Tech', 'Startaplar va dasturchilar uchun qorong''i zumrad', 'minimal', '{"fgType":"solid","fgColor":"#5EEAD4","dotType":"square","cardBgType":"linear","cardBgColor":"#0E2420","cardBgColor2":"#071412","frameStyle":"corner-brackets","frameText":"SCAN CODE","frameColor":"#2DD4BF","frameTextColor":"#5EEAD4"}'::jsonb, false, 9),
  ('Do''kon & Kassa', 'Savdo nuqtalari va kassa stendlari uchun yuqori kontrast', 'cafe', '{"fgType":"solid","fgColor":"#0F1412","dotType":"classy-rounded","cardBgType":"solid","cardBgColor":"#F6F5F0","logoPresetId":"store","errorCorrection":"H","frameStyle":"badge","frameText":"KATALOG","frameColor":"#0F1412","frameTextColor":"#FFFFFF"}'::jsonb, false, 10),
  ('Executive vCard', 'Rahbarlar va mutaxassislar uchun elektron tashrif qog''ozi', 'business', '{"contentType":"vcard","fgType":"solid","fgColor":"#111827","dotType":"classy","cardBgType":"linear","cardBgColor":"#F1F2EE","cardBgColor2":"#DFE3DB","frameStyle":"rounded-card","frameText":"KONTAKT","frameColor":"#0F1412","frameTextColor":"#FFFFFF"}'::jsonb, false, 11),
  ('Shaffof Vektor', 'Dizaynerlar uchun shaffof fonli sof qora SVG/PNG shablon', 'minimal', '{"fgType":"solid","fgColor":"#0F1412","dotType":"square","cardBgType":"transparent","cardBgColor":"transparent","frameStyle":"none"}'::jsonb, false, 12)
) as v(name, description, category, config, is_featured, sort_order)
where not exists (select 1 from public.qr_templates limit 1);

-- Seed 5 Trilingual FAQs
insert into public.faqs (question_uz, question_ru, question_en, answer_uz, answer_ru, answer_en, sort_order)
select * from (values
  (
    'Yaratilgan QR kodlar muddati tugaydimi?',
    'Истекает ли срок действия созданных QR-кодов?',
    'Do generated QR codes expire?',
    'Statik QR kodlar umrbod ishlaydi. Dinamik (/r/slug) QR kodlar esa siz belgilagan muddatgacha faol bo''ladi va ularning manzilini istalgan payt o''zgartirishingiz mumkin.',
    'Статические QR-коды работают бессрочно. Динамические (/r/slug) активны до выбранной даты, а их URL можно менять в любое время.',
    'Static QR codes never expire. Dynamic (/r/slug) QR codes stay active until your chosen date and allow editing destination URLs anytime.',
    1
  ),
  (
    'Yuklagan logotipim va ma''lumotlarim serverga yuboriladimi?',
    'Отправляются ли мой логотип и данные на сервер?',
    'Are my uploaded logo and QR data sent to a server?',
    'Yo''q! Barcha statik QR kodlar, logotiplar va fon rasmlari 100% brauzerda ishlanadi va serverga yuborilmaydi.',
    'Нет! Все статические QR-коды, логотипы и фоны обрабатываются на 100% в вашем браузере.',
    'No! Static QR codes, logos, and background images are processed 100% locally in your browser.',
    2
  ),
  (
    'Chop etish uchun qaysi format eng yaxshi?',
    'Какой формат лучше выбрать для печати?',
    'Which format is best for printing?',
    'Poligrafiya va bannerlar uchun SVG (vektor) formati ideal — sifat yo''qotmaydi. Raqamli foydalanish uchun 2048px yoki 4096px PNG tavsiya etiladi.',
    'Для печати идеален векторный SVG. Для цифровых носителей — PNG 2048px или 4096px.',
    'Vector SVG is ideal for print without quality loss. For digital use, 2048px or 4096px PNG is recommended.',
    3
  ),
  (
    'Logo qo''shganda QR kod yaxshi skanerlanadimi?',
    'Будет ли QR-код хорошо сканироваться с логотипом?',
    'Will the QR code scan reliably with a logo?',
    'Ha! Logo qo''shilganda xatoni tuzatish darajasi avtomatik H (30%) ga o''tadi va ichki QR Skaner orqali darhol tekshirishingiz mumkin.',
    'Да! При добавлении логотипа коррекция ошибок автоматически повышается до H (30%).',
    'Yes! Error correction automatically switches to H (30%), and you can verify immediately with the built-in Scanner.',
    4
  ),
  (
    'Ommaviy (Bulk) QR kodlarni qanday yaratish mumkin?',
    'Как создать сразу много QR-кодов (Bulk)?',
    'How does Bulk QR generation work?',
    'Ommaviy yaratish bo''limida har bir qatorga havola yozing yoki CSV yuklang — joriy dizayn barcha kodlarga qo''llanib ZIP arxiv qilib yuklab olinadi.',
    'В разделе Bulk введите по одной ссылке на строку или загрузите CSV — все коды скачаются одним ZIP-архивом.',
    'Enter one URL per line or upload a CSV in Bulk QR — your current style is applied to every code and exported as a ZIP.',
    5
  )
) as v(question_uz, question_ru, question_en, answer_uz, answer_ru, answer_en, sort_order)
where not exists (select 1 from public.faqs limit 1);
