# الرحيق المختوم · موقع تفاعلي

موقع تفاعلي لسيرة النبي ﷺ مبني على كتاب «الرحيق المختوم» للشيخ صفي الرحمن المباركفوري (طبعة وزارة الأوقاف القطرية).

**التقنيات:** React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Motion · Lucide · MiniSearch. وأداة استخراج النص مكتوبة بـ Python.

## التشغيل

```powershell
npm install
npm run dev
```

ثم افتح http://localhost:5173

## ما في الموقع

- **الرئيسية:** سماء مكة المتحركة، وشريط العمر (٦٣ سنة)، والأقسام الخمسة، والمحطات المميزة.
- **صفحة الحدث:** الخلاصة، والأرقام، والقصة، والخريطة، والآية، والدرس، ونص الكتاب، والأسئلة، والملاحظات.
- **غزوة بدر:** مشهد تفاعلي يتغيّر مع التمرير، في ٨ خطوات.
- **عن الكتاب:** بيانات الكتاب، ومقدماته، وثبت المراجع، ومصدر نص الآيات.
- **الخريطة، والبحث، ومحفوظاتي.** التقدّم والملاحظات تُحفظ في متصفح القارئ فقط.

## نص الكتاب

نص الكتاب يُستخرج من نسختك بأداة OCR محلية، ويوضع في مجلد `content/`. **هذا المجلد مستثنى من git**.

1. ثبّت Tesseract مع اللغة العربية:

   ```powershell
   winget install UB-Mannheim.TesseractOCR
   ```

   ثم ضع ملف اللغة العربية الدقيق في المشروع (لا يحتاج صلاحيات مدير)، وانسخ مجلد الإعدادات:

   ```powershell
   New-Item -ItemType Directory -Force tools\ocr\tessdata
   Invoke-WebRequest https://github.com/tesseract-ocr/tessdata_best/raw/main/ara.traineddata -OutFile tools\ocr\tessdata\ara.traineddata
   Copy-Item -Recurse "C:\Program Files\Tesseract-OCR\tessdata\configs" tools\ocr\tessdata\
   ```

   الأداة تقسم كل صفحة إلى أسطر بنفسها ثم تقرأ كل سطر وحده، لأن تقسيم Tesseract للصفحة كان يُسقط بعض الأسطر. وتفصل الحواشي (ما تحت الخط القصير أسفل الصفحة)، وتصلح أخطاء متكررة مثل «»» بدل «،» وعلامة ﷺ.
2. جرّب ٢٠ صفحة أولاً، ثم راجع الملف `tools/ocr/out/sample.txt`:

   ```powershell
   python -I tools/ocr/extract.py "C:\path\to\book.pdf" --sample
   ```

3. استخرج الكتاب كاملاً (أو حدثاً واحداً بـ `--only badr`):

   ```powershell
   python -I tools/ocr/extract.py "C:\path\to\book.pdf"
   ```

**إذا كان الملف موجوداً:** لا تكتب الأداة فوقه. تضيف فقط الصفحات الناقصة منه، مثلاً بعد توسيع نطاق صفحات فصل في `events.ts`. هكذا تبقى تعديلات المراجعة واقتراحات الآيات. `--force` يعيد كتابة الملف من البداية.

**أجزاء الكتاب خارج الفصول:** كلمة رابطة العالم الإسلامي، ومقدمة الناشر، وكلمة المؤلف، وثبت المراجع. نطاقاتها في `src/data/books/raheeq/parts.ts`، وتظهر في صفحة «عن الكتاب» (`/book`). صفحات الغلاف (١–٤) والفهرس (٤٩٥–٥١٢) لم تُستخرج، لأن أقسام الموقع تقوم مقام الفهرس.

**متى يظهر نص الكتاب:**
- في `npm run dev` يظهر النص تلقائياً.
- `npm run build` **يستثني النص** إلا إذا ضُبط المتغيّر `BOOK_TEXT=1`، حتى لا يُنشر قبل الحصول على إذن مكتوب من الناشر.

الأسطر التي لم يتأكد منها الـ OCR تظهر مظلّلة في الموقع حتى تُراجع.

### شاشة المراجعة

افتح http://localhost:5173/review أثناء `npm run dev`، فتظهر كل فقرة بجانب صورة صفحتها مع تحديد موضعها.

**المظلّل للمراجعة:**
- الأسطر ضعيفة الثقة.
- الحواشي.
- الآيات.
- كل ما فيه أرقام، لأن الأرقام العربية كثيراً ما تُقرأ خطأ.

**المفاتيح:**
- `Ctrl+Enter`: «صحيح»، ثم ينتقل إلى الفقرة التالية.
- `Alt+↓` / `Alt+↑`: الفقرة التالية أو السابقة.
- أزرار «دمج مع السابقة» و«حذف»: لفقرة قُطعت عند نهاية صفحة، أو لرموز ليست من النص.

**أين تُحفظ التعديلات:**
- تُكتب مباشرة في `content/<slug>.json`، والنسخة السابقة تُحفظ في `content/.bak/`.
- أداة الاستخراج لا تكتب فوق ملف موجود إلا مع `--force`.
- هذه الشاشة لا تدخل في `npm run build` أبداً.

### مراجعة Claude للنص

راجع Claude النص كله مقارنةً بصور الصفحات، بأداة `tools/ai-review/review.py` (التعليمات للمراجِعين في `tools/ai-review/BRIEF.md`):

1. `python -I tools/ai-review/review.py dump` يكتب نص كل قسم مرقّم الفقرات في `tools/ai-review/in/`.
2. المراجِع يكتب لكل صفحة ملف تصحيحات `tools/ai-review/out/<slug>/pNNN.json` (تعديل نص، حذف ما ليس نصاً، إضافة سطر سقط).
3. `python -I tools/ai-review/review.py apply` يطبّق التصحيحات على `content/`، والنسخة السابقة تُحفظ في `content/.bak/<slug>.pre-ai.json`، وتقرير في `tools/ai-review/out/report.txt`.

**الآيات:** المراجِع لا يكتب نص الآية، بل يكتب مرجعها وما قرأه، مثل `⟦8:47|بطرا ورئاء الناس⟧`، فتضع الأداة نص تنزيل العثماني للكلمات المطابقة بين ﴿ ﴾. وإذا لم تتطابق تبقى الفقرة مظلّلة.

كل فقرة راجعها Claude عليها `ai: true`، وتظهر في شاشة المراجعة بعلامة «راجعها Claude». تأكيدك أنت (`ok`) يبقى هو الاعتماد النهائي، ويكفي أن تفحص عيّنات منها. المجلدان `in/` و`out/` مستثنيان من git لأن فيهما نص الكتاب.

### الآيات من المصحف

الـ OCR يقرأ خط المصحف في الكتاب بأخطاء كثيرة، لذلك تبحث أداة `tools/quran/match.py` عن كل آية في النص وتقترح نصها الموثّق من **نص تنزيل العثماني** ([tanzil.net](https://tanzil.net)).

1. نزّل نص المصحف مرة واحدة (مستثنى من git):

   ```powershell
   Invoke-WebRequest "https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=false&tatweel=false&quranType=uthmani&outType=txt-2&agree=true" -OutFile tools\quran\quran-uthmani.txt
   Invoke-WebRequest https://tanzil.net/res/text/metadata/quran-data.js -OutFile tools\quran\quran-data.js
   ```

2. شغّل الأداة. بدون `--apply` تكتب تقريراً فقط في `tools/quran/report.txt`:

   ```powershell
   python -I tools/quran/match.py --apply
   ```

3. في شاشة المراجعة تظهر لكل آية بطاقة «آية من المصحف»:
   - توسّع الآية أو تضيّقها كلمة كلمة.
   - تحدّد الجزء الذي ستحلّ محلّه من النص.
   - ثم تختار «ضع الآية مكان المظلّل»، أو «استبدل الفقرة كلها»، أو «ليست هذه».

**كيف تعمل الأداة:**
- آيات الكتاب مشكولة بالكامل، فتأخذ الأداة الكلمات المشكولة فقط.
- تقارن هيكل الحروف (بلا نقاط ولا تشكيل) بالمصحف كله.
- ما لم تجده بثقة يبقى مظلّلاً لتكتبه يدوياً بين ﴿ ﴾.

**في الموقع:**
- الآية الموضوعة تظهر بخط المصحف، ومعها مرجعها كعلامة صغيرة يضيفها الموقع، لأن الكتاب يضع المراجع في الحواشي.
- عند النشر يجب ذكر مصدر نص الآيات (Tanzil) مع رابط، كما يشترط ترخيصه.

## النشر على Cloudflare Pages

1. ارفع المشروع إلى GitHub.
2. في Cloudflare اختر Pages ثم Connect to Git، واختر المستودع.
3. Build command: `npm run build` · Output directory: `dist`.
4. ملف `public/_redirects` يتكفّل بروابط الصفحات الداخلية.
5. بعد الحصول على الإذن المكتوب: أضف `BOOK_TEXT=1` في Environment variables. لاحظ أن مجلد `content/` يجب أن يكون متاحاً وقت البناء.

## قواعد المحتوى

- الخلاصات والقصص والأسئلة تبسيط كُتب للموقع، مع أرقام صفحات الكتاب للرجوع.
- لا تصوير للنبي ﷺ ولا للصحابة ولا للأنبياء. الرسوم أماكن ورموز وخرائط فقط.
- الآيات يجب أن تُطابَق مع مصحف موثّق قبل النشر.

---

## English (short)

An interactive website for the Prophet's biography ﷺ, based on *Ar-Raheeq Al-Makhtum*. `npm install && npm run dev`.

- The book's text is produced locally by `tools/ocr/extract.py`, using Tesseract with Arabic.
- The text lives in the git-ignored `content/` folder.
- It is left out of production builds unless `BOOK_TEXT=1` is set.
- `tools/quran/match.py` finds Quran quotations in the OCR text by letter-skeleton alignment and suggests the verified Tanzil Uthmani text. The suggestions are placed from the review screen. Tanzil's license requires attribution with a link.
- Deploy to Cloudflare Pages: build `npm run build`, output `dist`.
