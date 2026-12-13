<p align="center">
  <img src="docs/banner-ar.png" alt="Fastboot Studio Mobile — فلّش بأمان من الجوال نفسه" width="100%">
</p>

<div dir="rtl">

<p align="center">
  <b>صور الإقلاع، ملفات AnyKernel3، نسخ احتياطية ببصمة SHA-256، وإنقاذ جوال ثاني بالـ OTG — وكل ملف ينفحص قبل ما ينكتب.</b><br>
  <a href="README.md">English</a> · <a href="#تثبيت">التثبيت</a> · <a href="#الصفحات">الصفحات</a> · <a href="#الفحص">كيف ينفحص الملف</a> · <a href="CHANGELOG.md">الجديد</a> · <a href="#مساعدة">المساعدة</a>
</p>

</div>

<p align="center">
  <img alt="Android 8+" src="https://img.shields.io/badge/Android-8%2B-0E1116?style=flat-square&labelColor=1D222B">
  <img alt="Magisk | KernelSU | APatch" src="https://img.shields.io/badge/root-Magisk%20%7C%20KernelSU%20%7C%20APatch-0E1116?style=flat-square&labelColor=1D222B">
  <img alt="Languages" src="https://img.shields.io/badge/UI-English%20%7C%20%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-0E1116?style=flat-square&labelColor=1D222B">
  <a href="https://github.com/ifoknr/FastbootStudio-Mobile/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/ifoknr/FastbootStudio-Mobile?style=flat-square&labelColor=1D222B&color=2DD4BF&label=release"></a>
  <img alt="Stable" src="https://img.shields.io/badge/status-stable-0E1116?style=flat-square&labelColor=1D222B&color=2DD4BF">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-0E1116?style=flat-square&labelColor=1D222B">
  <a href="https://t.me/BeNeXTBrO"><img alt="Telegram group" src="https://img.shields.io/badge/Telegram-group-0E1116?style=flat-square&labelColor=1D222B&color=229ED9"></a>
</p>

<div dir="rtl">

**Fastboot Studio Mobile** هو [Fastboot Studio](https://github.com/ifoknr/FastbootStudio) على الجوال نفسه.
فلّش صورة boot أو ملف كيرنل بدون كمبيوتر، رجّع نسخة احتياطية بضغطتين، أو أنقذ جوال ثاني بكيبل USB.
والتطبيق يفحص كل ملف قبل الكتابة: من أي جوال جاء، وش نوع الصورة، وش الكيرنل اللي فيه، وهل بصمة SHA-256 حقته لسا مطابقة.

> ✅ **رسمية من v1.0.0،** وآخر نسخة دايماً في [الإصدارات](https://github.com/ifoknr/FastbootStudio-Mobile/releases).
> انجرّبت على جوالات حقيقية. ومع كذا خلّ عندك نسخة احتياطية، و[بلّغنا](#مساعدة) عن أي شي غريب.

<a id="تثبيت"></a>
## التثبيت

1. حمّل `FastbootStudio-Mobile-vX.Y.Z.apk` من [الإصدارات](https://github.com/ifoknr/FastbootStudio-Mobile/releases)
   بصمة SHA-256 موجودة في ملاحظات الإصدار وفي `SHA256SUMS`.
2. ثبّته. أندرويد يطلب مرة وحدة تسمح بالتثبيت من المتصفح أو مدير الملفات.
3. افتحه. لو عندك روت (Magisk أو KernelSU أو APatch)، وافق لما يطلب مدير الروت الصلاحية؛ هي اللي تخلي التطبيق يقرا ويكتب الأقسام والنسخ الاحتياطية.
   بدون روت تشتغل صفحة الجهاز والـ OTG.

**التحديثات من [Obtainium](https://github.com/ImranR98/Obtainium):** اضغط الزر من جوالك، و Obtainium يضيف التطبيق، وبعدها يثبّت كل نسخة جديدة من الإصدارات هنا على طول.
أو ضيف `https://github.com/ifoknr/FastbootStudio-Mobile` بنفسك.

</div>

<p align="center"><a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22com.ifoknr.fastbootstudio.mobile%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Fifoknr%2FFastbootStudio-Mobile%22%2C%22author%22%3A%22IFOKNR%22%2C%22name%22%3A%22Fastboot%20Studio%20Mobile%22%2C%22additionalSettings%22%3A%22%7B%5C%22includePrereleases%5C%22%3Afalse%7D%22%7D"><img src="docs/badge_obtainium.png" alt="Get it on Obtainium" height="48"></a></p>

<div dir="rtl">

يحتاج أندرويد 8 أو أحدث، معالج arm64 أو arm. في الإعدادات خيار *التحقق من التحديثات* (مرة باليوم، أو يدوي).

<a id="الصفحات"></a>
## الصفحات

### 📱 الجهاز
الموديل، المعالج، نسخة أندرويد وتحديث الحماية، السلوت ونوع الأقسام، الكيرنل والـ KMI، البوت لودر و SELinux، الروت، البطارية، وقائمة *جاهز للتفليش*.
ولو إضافة [Companion](https://github.com/ifoknr/FastbootStudio-Companion) مركّبة، ياخذ لك منها نسخ احتياطية للأقسام المهمة أو كاملة.

### ⚡ التفليش
اختر صورة من نسخك الاحتياطية أو أي ملف `.img` / `.zip`، والقسم (boot و init_boot و vendor_boot و dtbo و vbmeta و vbmeta_system و recovery)، والسلوت.
الفحص يشتغل على طول ويقولك بكلام واضح وش لقى. كل تفليش يسألك قبل ويسمّي لك القسم والسلوت، ويبدأ بـ **اسحب للتأكيد** مو بضغطة بالغلط، وياخذ نسخة من القسم الحالي قبل ما يكتب عليه.
ولو الكتابة خربت، *رجّع النسخة القديمة* يلغي اللي صار من هذيك النسخة.
ووقت التفليش يطلع إشعار يخلّي العملية شغّالة لو طلعت من التطبيق، ولما ترجع تلقى الصفحة مكمّلة معها.
وقبل أول كتابة بعد ما يفتح التطبيق تطلع لك قائمة قصيرة باللي جاهز واللي لا (البطارية، الروت، البوت لودر، النسخة، المساحة): الخطأ يوقف الكتابة، والتنبيه يبغى موافقتك.

### 🧩 الكيرنلات (AnyKernel3)
يقرا الملف قبل ما يشغّله: نسخة الكيرنل والـ KMI اللي فيه، الأجهزة المسوّى لها، نسخ أندرويد المدعومة، وكل سكربت داخله.
كيرنل من سلسلة ثانية (5.10 على جوال 6.1) أو سكربت يلمس شي الكيرنل ما يحتاجه، ينرفض.
فحص السكربتات يسوّي اللي يقدر عليه ومو ضمان: فلّش ملفات من مطوّر تثق فيه بس.

### 💾 النسخ الاحتياطية
نفس مجلدات برنامج الويندوز والـ Companion (`/sdcard/FastbootStudio/Backups`)، مع ملف `SHA256SUMS`.
افحصها كلها بضغطة، افتح وحدة، ورجّع منها أي قسم. التطبيق يحتفظ بسجل خاص فيه بصمات كل نسخة، فلو أحد بدّل ملف أو زاد ملف بعدين ينكشف.
والنسخة الجديدة تبيّن لك كم تحتاج وكم المتاح، وما تبدأ إذا المساحة ما تكفي.
**رجّع النسخة كاملة** يرجّع نسخة أخذها التطبيق لهذا الجوال مرة وحدة: تشوف الخطة أول (وش ينكتب ووين، ووش ينترك وليش؛ السلوت الثاني و vbmeta بس إذا اخترتهم)، وكل صورة تمر بنفس فحص التفليش العادي، ويوقف عند أول خطأ ويقولك وش انكتب.
**احفظها ملف واحد** و **شاركها ملف واحد** يسوّون النسخة ملف `.tar` واحد، ينحفظ في المكان اللي تختاره أو ينرسل من قائمة المشاركة، وينقرا قبلها ويتأكد من بصمة كل صورة.

### 🔌 OTG
وصّل جوال ثاني وهو في وضع fastboot بكيبل OTG: التطبيق يقرا أقسامه ويفلّش المسموح منها، على ذاك الجوال بس وبرقمه التسلسلي. ما يحتاج روت في أي جوال.
وتقدر تلغي الإرسال لين يبدأ البوت لودر يكتب.
**تجريبي:** جوال في الريكفري (*Apply update from ADB*) يطلع في القائمة بعد، عشان ترسل له ملف ZIP (adb sideload). الريكفري هو اللي يتحقق من الملف ويثبّته، وهالميزة لسّا ما انجرّبت على كل ريكفري.

### ⚙️ المزيد
الإعدادات (المظهر، اللغة، حجم الخط، صوت الأزرار الخفيف، نسخة قبل التفليش، التحقق بعد الكتابة، أقل نسبة بطارية، وضع المطوّر، التحديثات)، السجل (انسخه أو احفظه، أو احفظ ملف للدعم فيه معلومات الجهاز)، وحول التطبيق.
وصفحة الجهاز تنسخ لك معلومات الجوال لرسالة دعم.

</div>

<p align="center">
  <img src="docs/images/ar-device.png" width="19%" alt="الجهاز">
  <img src="docs/images/ar-flash.png" width="19%" alt="التفليش: الملف سليم">
  <img src="docs/images/ar-kernel.png" width="19%" alt="كيرنل مرفوض">
  <img src="docs/images/ar-backups.png" width="19%" alt="النسخ الاحتياطية">
  <img src="docs/images/ar-otg.png" width="19%" alt="OTG">
</p>

<div dir="rtl">

<a id="الفحص"></a>
## كيف ينفحص الملف

| المستوى | متى | وش يصير |
| --- | --- | --- |
| ✅ سليم | نسخة من نفس الجوال وبصمتها مطابقة | يفلّش بعد ما توافق |
| 🟡 ملاحظة | نسخة كيرنل ثانية من نفس السلسلة، تحديث حماية أقدم، ما لصقت البصمة المنشورة | تكمل أو تلغي |
| 🟠 تحذير | ملف من برا النسخ الاحتياطية، ملف zip فحص الجهاز فيه مقفول | تكتب اسم القسم |
| 🔴 مرفوض | ملف تالف أو متلاعب فيه أو مضر، نسخة جوال ثاني، صورة أو قسم غلط، سلسلة كيرنل ثانية | ما ينفلش أبداً |

مثبّت AnyKernel3 يشتغل بصلاحية روت، فكل سكربت في الملف ينقرا قبل. الملف ينرفض لو سكربتاته تكتب على قسم الكيرنل ما يحتاجه
(modem و persist وسلسلة البوت لودر و userdata…)، أو تفرمت أو تمسح التخزين، أو تحذف بياناتك، أو تستخدم الإنترنت، أو تشغّل ملف ما ينقرا.
هذا يكشف اللي يسويه الملف المضر بشكل واضح، لكنه ما يقدر يثبت إن الملف آمن، عشان كذا التطبيق ياخذ نسخة احتياطية قبل، وتقدر تلصق بصمة المطوّر.

**وضع المطوّر** (في الإعدادات) يحوّل بس "مسوّى لجهاز ثاني أو نسخة أندرويد أو كيرنل ثانية" إلى تحذير. الملفات التالفة أو المتلاعب فيها أو المضرة تبقى مرفوضة.

الأقسام اللي ممكن تقفل الجوال (سلسلة البوت لودر، modem، persist…) ما تنكتب من الجوال أبداً؛ لها استخدم [Fastboot Studio للويندوز](https://github.com/ifoknr/FastbootStudio).

## مع باقي الأدوات

- **[Fastboot Studio](https://github.com/ifoknr/FastbootStudio)** (ويندوز): تحديثات OTA كاملة، صور super، مستخرج payload، وكل شي في fastboot. البرنامجين يستخدمون نفس مجلدات النسخ الاحتياطية.
- **[Fastboot Studio Companion](https://github.com/ifoknr/FastbootStudio-Companion)** (إضافة روت): التطبيق يلقاها بنفسه لو مركّبة، ونسخها تطلع في صفحة النسخ الاحتياطية.

<a id="مساعدة"></a>
## المساعدة والأخبار

- قروب تيليجرام: [t.me/BeNeXTBrO](https://t.me/BeNeXTBrO)
- رسالة خاصة: [t.me/IFOKNR1](https://t.me/IFOKNR1)
- الأخطاء والأفكار: [Issues](https://github.com/ifoknr/FastbootStudio-Mobile/issues). السجل (المزيد › السجل) يساعد؛ انسخه في البلاغ أو ارفقه كملف `.txt`.

## للمطوّرين

</div>

```
dotnet test tests/FastbootStudio.Mobile.Core.Tests        # the safety core, any OS
dotnet workload install android
dotnet build src/FastbootStudio.Mobile -c Release \
  -p:AndroidSdkDirectory=... -p:JavaSdkDirectory=...       # the APK
```

<div dir="rtl">

الـ CI يبني APK تجريبي مع كل تعديل (`FastbootStudio-Mobile-test-apk`)، والإصدارات تنبني وتنوقّع من `.github/workflows/release.yml`.
والصفحات لحالها تنفتح في المتصفح: `src/FastbootStudio.Mobile/ui/index.html`، و `demo.js` يمثّل الجوال (`?lang=ar&theme=light&root=0&dev=1&otg=1`)؛ وما ينضاف للـ APK.

---

## الحقوق

- تطوير وصيانة **IFOKNR** — تيليجرام [@IFOKNR1](https://t.me/IFOKNR1) · GitHub [ifoknr](https://github.com/ifoknr)
- مبني على مكتبة Fastboot Studio Core (`external/FastbootStudio`)، المبنية على [Fastboot Enhance](https://github.com/libxzr/FastbootEnhance) للمطوّر LibXZR
- الخطوط: Roboto و Noto Kufi Arabic (رخصة SIL Open Font)
- زر *Get it on Obtainium* من مشروع [Obtainium](https://github.com/ImranR98/Obtainium)

منشور برخصة [MIT](LICENSE).

</div>
