# Changelog · سجل التعديلات

<!-- The "## vX.Y.Z" section is the release notes and the Telegram post (.github/scripts/telegram-release.sh): Arabic bullets, then "**English**" and the same bullets in English. Keep it short. -->

## v1.5.0
- وضع المطوّر يفلّش كيرنل يسوي ملف صورة، والتنبيه يبقى. مسح القسم نفسه ممنوع
- زر التفليش ما يختفي تحت الشريط
- قرار الفحص فوق زر التفليش
- النص الخافت أوضح بالوضع الليلي
- السلوت المختار نعناعي، والأقسام سطرين والمقفول واضح

**English**
- Developer mode can flash a kernel that only creates an image file; the warning stays. Wiping a real partition stays blocked
- The flash button stays above the tab bar
- The check verdict sits above the flash button
- Faint text is easier to read in the dark theme
- The selected slot is mint, partitions sit on two rows, and a locked one looks locked

## v1.4.0
- ترجيع النسخة بعد فشل التفليش ما ينرفض بسبب البطارية
- النسخة تنحفظ فعلياً قبل الكتابة
- لو انقفل التطبيق وسط كتابة، يرجّع النسخة
- «اسحب للتأكيد» على كل كتابة
- OTG أوضح، والرقم التسلسلي مخفي بالسجلات
- إصلاحات: اختيار القسم، قارئ الشاشة

**English**
- Restoring after a failed flash is no longer refused for battery
- The backup is on storage before the write
- If the app stops mid-write, it restores the copy
- Slide to Confirm on every write
- Clearer OTG errors; serials masked in logs
- Fixes: partition choice, screen readers

## v1.3.0
- شكل جديد بالنعناعي والجرافيتي، وأيقونة جديدة: Ghosty بالسماعات
- «اسحب للتأكيد» قبل الأوامر الخطيرة
- حركة أنعم، وصوت خفيف للأزرار تقدر تطفيه
- صفحة «حول» جديدة، واسترجاع نسخة كاملة
- إصلاحات: الفلاش يكمل لو طلعت من التطبيق، و OTG أثبت

**English**
- A new mint and graphite look, and a new icon: Ghosty with headphones
- Slide to Confirm before dangerous actions
- Smoother motion, and a soft button sound you can turn off
- A new About page, and restoring a whole backup
- Fixes: a flash keeps going when you leave the app; steadier OTG

## v1.2.0
- أيقونة زجاجية جديدة: جوال وصاعقة، رمادي زجاجي بالليلي وأبيض مثلّج بالنهاري
- شعار التطبيق داخل الواجهة يتبدّل مع الوضع الليلي والنهاري

**English**
- A new glass icon: a phone and a bolt, grey glass in dark, frosted white in light
- The logo inside the app follows the dark and light theme

## v1.1.0
- شكل جديد بالكامل (Material 3): ألوان هادية وأيقونة رمادية
- إعداد جديد لحجم الخط: صغير، افتراضي، كبير، أكبر
- صفحة «حول» جديدة، و«نظرة سريعة» أوضح
- شريط الحالة والتنقل بنفس لون التطبيق، بدون شرائط غامقة

**English**
- A whole new look (Material 3): calm colours and a grey icon
- A new text size setting: Small, Default, Large, Larger
- A new About page and a clearer At a glance
- The status and navigation bars in the app's colour, no dark bands

## v1.0.0
- أول نسخة رسمية من Fastboot Studio للجوال، مو بيتا
- أيقونة جديدة بنفس شكل عائلة Fastboot Studio
- فلّش boot و init_boot و vbmeta وملفات AnyKernel3 من الجوال (روت)، وكل ملف ينفحص قبل الكتابة
- OTG: فلّش جوال ثاني بالكيبل، بدون روت
- اللي عنده البيتا يوصله هالتحديث من التطبيق

**English**
- The first stable version of Fastboot Studio for the phone, no longer a beta
- A new icon in the Fastboot Studio family style
- Flash boot, init_boot, vbmeta and AnyKernel3 zips on the phone (root), each file checked first
- OTG: flash another phone over a cable, no root needed
- Beta users get this update from the app

## v1.0.0-beta.1
- أول بيتا من Fastboot Studio للجوال: فلّش boot و init_boot و vbmeta وملفات AnyKernel3 من الجوال (روت)
- كل ملف ينفحص قبل الكتابة: الجوال، الصورة، الكيرنل، SHA-256، ونسخة احتياطية قبل
- OTG: فلّش جوال ثاني بالكيبل، بدون روت

**English**
- The first beta of Fastboot Studio for the phone: flash boot, init_boot, vbmeta and AnyKernel3 zips on the phone (root)
- Every file is checked first: phone, image, kernel, SHA-256, and a backup before writing
- OTG: flash another phone over a cable, no root needed
