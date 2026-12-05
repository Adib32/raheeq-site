# Deploying to Cloudflare Workers (static assets)

The site is static files only, so no Worker script runs. Cloudflare's docs say static asset requests are free and unlimited.

**Do not deploy the book text until the permission covers public publishing on the internet.** A build with `BOOK_TEXT=1` puts the whole book in `dist/`. Anyone can then copy it from the browser.

## Files
- `wrangler.jsonc`: Worker name `raheeq`. It serves `dist/` and sends unknown paths such as `/e/badr` to `index.html`.
- `public/_headers`: security headers and a Content-Security-Policy that allows only this site and Google Fonts. Files in `/assets/` are cached for a year.
- No `_redirects` file: Workers rejects the Netlify-style `/* /index.html 200` rule as a redirect loop, so the deploy fails.
- `public/theme.js`: the saved light or dark choice. It moved out of `index.html` so the policy can forbid inline scripts.

## One time
1. Make a Cloudflare account and turn on two-step sign-in (2FA). Turn it on for GitHub too.
   The account's `workers.dev` subdomain shows in the site's address, so pick a neutral one.
2. Sign in from this folder (it opens the browser):

```powershell
npx wrangler login
```

3. Optional: stop Wrangler's anonymous usage reports:

```powershell
npx wrangler telemetry disable
```

## Each deploy
Build **one** of the two versions.

The public version, without the book text:

```powershell
npm run build
```

The version with the book text, only once the permission is in hand:

```powershell
$env:BOOK_TEXT='1'; npm run build; Remove-Item Env:BOOK_TEXT
```

Check it without publishing. `cf:check` builds the public version again first, so for the book version run this instead:

```powershell
npx wrangler deploy --dry-run
```

Try it locally on Cloudflare's runtime at http://localhost:8787:

```powershell
npm run cf:local
```

Publish:

```powershell
npm run cf:deploy
```

Wrangler prints the address, `https://raheeq.<subdomain>.workers.dev`. You can add your own domain later in the Cloudflare dashboard.

## Address, link preview and search
- The build writes `robots.txt` and `sitemap.xml` (every era and event page) from `tools/seo-plugin.ts`.
- `index.html` has the link-preview tags for WhatsApp, Telegram and X, with the image `public/og.jpg`. To change the image, edit `tools/og/og.html`, then run:

```powershell
powershell -File tools/og/make-og.ps1
```

- **Moving to your own domain:** change `SITE_URL` in `tools/seo-plugin.ts` and the `og:url` and `og:image` addresses in `index.html`. Then build and publish again.

## Backup of the book text
`content/` is out of git, so this laptop holds the only copy. Make a dated zip in `D:\raheeq-backups`:

```powershell
powershell -File tools/backup-content.ps1
```

Then copy the zip to a USB stick or your own cloud drive. To write the zip straight to the stick, add `-To E:\backup`.

## العربية

# النشر على Cloudflare Workers (ملفات ثابتة)

الموقع كله ملفات ثابتة، فلا يعمل أي سكريبت Worker. وتقول وثائق Cloudflare إن طلبات الملفات الثابتة مجانية وبلا حد.

**لا تنشر نص الكتاب قبل أن تشمل الموافقة النشر العام على الإنترنت.** البناء بـ `BOOK_TEXT=1` يضع الكتاب كاملاً في `dist/`، ويستطيع أي أحد بعدها نسخه من المتصفح.

## الملفات
- `wrangler.jsonc`: اسم الـ Worker هو `raheeq`. يقدّم `dist/`، ويرسل المسارات غير المعروفة مثل `/e/badr` إلى `index.html`.
- `public/_headers`: ترويسات أمان، وسياسة محتوى (CSP) لا تسمح إلا بالموقع نفسه وخطوط Google. وملفات `/assets/` تُخزَّن سنة.
- لا يوجد ملف `_redirects`: يرفض Workers قاعدة Netlify ‏`/* /index.html 200` على أنها حلقة إعادة توجيه، فيفشل النشر.
- `public/theme.js`: اختيار الوضع الفاتح أو الداكن المحفوظ. نُقل من `index.html` حتى تمنع السياسة السكريبتات المضمّنة.

## مرة واحدة
1. أنشئ حساب Cloudflare وفعّل التحقق بخطوتين (2FA)، وفعّله على GitHub أيضاً.
   النطاق الفرعي `workers.dev` للحساب يظهر في عنوان الموقع، فاختر اسماً محايداً.
2. سجّل الدخول من هذا المجلد (يفتح المتصفح):

```powershell
npx wrangler login
```

3. اختياري: أوقف تقارير الاستخدام المجهولة في Wrangler:

```powershell
npx wrangler telemetry disable
```

## كل نشر
ابنِ **إحدى** النسختين.

النسخة العامة، بلا نص الكتاب:

```powershell
npm run build
```

النسخة مع نص الكتاب، بعد أن تصل الموافقة فقط:

```powershell
$env:BOOK_TEXT='1'; npm run build; Remove-Item Env:BOOK_TEXT
```

افحصها بلا نشر. الأمر `cf:check` يبني النسخة العامة من جديد أولاً، فلنسخة الكتاب استعمل هذا بدلاً منه:

```powershell
npx wrangler deploy --dry-run
```

جرّبها على جهازك ببيئة Cloudflare على http://localhost:8787:

```powershell
npm run cf:local
```

انشر:

```powershell
npm run cf:deploy
```

يطبع Wrangler العنوان: `https://raheeq.<subdomain>.workers.dev`. ويمكنك إضافة دومين خاص لاحقاً من لوحة Cloudflare.

## العنوان ومعاينة الروابط والبحث
- يكتب البناء `robots.txt` و`sitemap.xml` (كل صفحات الأقسام والأحداث) من `tools/seo-plugin.ts`.
- في `index.html` وسوم معاينة الروابط لواتساب وتلغرام وX، والصورة هي `public/og.jpg`. لتغيير الصورة عدّل `tools/og/og.html`، ثم شغّل:

```powershell
powershell -File tools/og/make-og.ps1
```

- **عند الانتقال إلى دومين خاص:** غيّر `SITE_URL` في `tools/seo-plugin.ts`، وعنوانَي `og:url` و`og:image` في `index.html`. ثم ابنِ الموقع وانشره من جديد.

## نسخة احتياطية لنص الكتاب
مجلد `content/` خارج git، فهذا اللابتوب يحمل النسخة الوحيدة. اصنع ملف zip مؤرّخاً في `D:\raheeq-backups`:

```powershell
powershell -File tools/backup-content.ps1
```

ثم انسخ الملف إلى فلاشة أو إلى درايف سحابي خاص بك. ولكتابة الملف مباشرة على الفلاشة أضف `-To E:\backup`.
