# تشغيل ومزامنة نظام موثوق بأسهل طريقة (من أي جهاز)

تم تجهيز ملف `index.html` في جذر هذا الملف المضغوط بحيث يحتوي على نفس واجهة ونظام **موثوق** مع دعم المزامنة السحابية عبر **Supabase** بالإضافة إلى التخزين المحلي.

## خطوات التشغيل السريعة (تستغرق بضع دقائق)

1. **رفع ملف `index.html` على استضافة مجانية:**
   - يمكنك رفعه مجاناً على **Netlify Drop** أو **Vercel** أو **GitHub Pages** لتحصل على رابط ويب تفتحه من أي هاتف أو كمبيوتر.
2. **إنشاء قاعدة بيانات سحابية مجانية على Supabase:**
   - أنشئ مشروعاً جديداً على Supabase.
   - افتح **SQL Editor** والصق الكود التالي لإنشاء جدول المزامنة:
     ```sql
     create table if not exists public.mothuq_app_state (
       id text primary key,
       payload jsonb not null,
       updated_at timestamptz default now()
     );
     alter table public.mothuq_app_state enable row level security;
     create policy "allow_all_mothuq_state" on public.mothuq_app_state for all using (true) with check (true);
     ```
3. **ربط الموقع بـ Supabase:**
   - من صفحة تسجيل الدخول أو من **الإعدادات والنسخ**، اضغط على **إعداد ربط قاعدة البيانات السحابية (Supabase)** وأدخل رابط المشروع ومفتاح `anon public`.
   - بعد ذلك، أي عملية تُسجّل من أي جهاز تُحفظ في السحابة وتظهر عند الفتح من جهاز آخر أو الضغط على **مزامنة**.
