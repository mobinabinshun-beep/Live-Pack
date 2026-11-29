# مرزبندی رسمی مخزن — N.U Game Studio

> **شناسهٔ دامنه:** NUGS-BOUNDARY-2026-11-29-001  
> **حوزه:** فقط N.U Game و Game Studio و وابستگی‌های مستقیم و مستند آن  
> **وضعیت:** ثبت مرزبندی عملیاتی؛ تغییر نقش فقط با دستور صریح مالک  
> **مخزن:** `Live-Pack`

## 1. این مخزن چه نقشی دارد؟

**تنها پک اجرایی زنده و مقصد QA**

یک runtime/demo یکپارچه و dependency-closed برای اجرای بازی و ابزارهای مشمول، Machine QA و Human QA؛ یک root، یک manifest و حداکثر یک deployment زنده طبق REL-SINGLEPACK-001.

## 2. مرز ممنوعه

توسعهٔ اصلی کد، نگهداری تاریخچه/بکاپ، گزارش تفصیلی QA، مرجع پروتکل یا ساخت runtime/deployment موازی در این مخزن انجام نمی‌شود.

## 3. نقشهٔ مخازن هم‌حوزه

این فهرست برای تشخیص نقش‌هاست؛ به معنی یکسان‌بودن محتوا یا مجازبودن کپی موازی نیست.

- [Product Source](https://github.com/mobinabinshun-beep/mobinabinshun-beep)
- [Live-Pack](https://github.com/mobinabinshun-beep/Live-Pack)
- [Archive](https://github.com/mobinabinshun-beep/N.U-Game-Studio-Archive)
- [QA Ledger](https://github.com/mobinabinshun-beep/Manual-Testing-and-Reporting-Log)
- [Documentation](https://github.com/mobinabinshun-beep/Documentation)
- [Protocols](https://github.com/mobinabinshun-beep/Repository-of-protocols-principles-norms-manifestos-and-rules-for-the-Game-N.U-Studio-project.)
- [Private Driver Packaging](https://github.com/mobinabinshun-beep/N.U-Driver-Private-Packaging)
- [General Driver Package](https://github.com/mobinabinshun-beep/NU-Driver-General-Package)

## 4. قواعد جداسازی بین مخازن

1. هر نوع داده فقط در مخزن صاحب همان مسئولیت نگهداری می‌شود؛ در مخازن دیگر فقط پیوند، شناسه، نسخه و provenance ثبت می‌شود.
2. Product Source مرجع کد و دارایی توسعه است؛ Live-Pack تنها پک اجرایی زنده است.
3. Archive برای snapshot و بازیابی است؛ جایگزین هیچ source of truth فعالی نیست.
4. QA Ledger محل گزارش و شواهد آزمون است؛ وضعیت PASS/FAIL باید به SHA و run یا گزارش انسانی دقیق متصل باشد.
5. Documentation روایت و تاریخچه را نگه می‌دارد؛ Protocols مرجع متن و وضعیت تصویب قواعد است.
6. چرخهٔ Driver خصوصی به عمومی یک‌طرفه و gate-based است: Private Packaging → General Package؛ انتشار فقط برای artifact نهاییِ مجاز.
7. هیچ مخزن، branch، فایل یا نقش تخصصی صرفاً برای ساده‌سازی حذف، ادغام، بازنشسته یا بازتعریف نمی‌شود.
8. تغییر مسئولیت یک مخزن یا افزودن مخزن جدید به این شبکه نیازمند دستور صریح مالک، شواهد وابستگی و ثبت نسخه‌دار در مرجع مربوط است.

## 5. خارج از محدوده

ادارهٔ کل سازمان N.U، تولید محتوای عمومی/رسانه‌ای، Creative-Studio و مخازن مستقل یا نامرتبط خارج از این دامنه‌اند. حضور یک مخزن در حساب GitHub یا اشارهٔ تاریخی به آن، به‌تنهایی وابستگی به Game Studio ایجاد نمی‌کند. این سند هیچ اختیار یا مسئولیتی برای تغییر آن مخازن ایجاد نمی‌کند.

## 6. اصل ادامهٔ کار

پیش از هر تغییر فنی، نقش همین مخزن و اسناد اختصاصی آن خوانده شود. اگر نقش، مالکیت یا وابستگی روشن نیست، وضعیت UNKNOWN ثبت و تغییر متوقف شود. این فایل مکمل README و پروتکل‌های موجود است و آن‌ها را جایگزین یا بازنویسی نمی‌کند.

---
ثبت در عملیات `NUGS-BOUNDARY-2026-11-29-001`. این فایل صرفاً مرزبندی و مسیریابی را تثبیت می‌کند؛ به‌تنهایی مجوز تغییر کد، انتشار، حذف، ادغام یا تغییر تنظیمات نیست.
