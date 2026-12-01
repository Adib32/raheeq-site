import { motion } from "motion/react";
import { useActiveStep } from "../../hooks/useInView";
import { toArabicDigits } from "../../data/library";
import { Tabsit } from "../../components/Tabsit";

/** Scroll-driven schematic of the Battle of Badr. Armies are drawn as groups
 *  of dots only; no people are depicted. */

interface Step { title: string; body: string; figure?: string }

const steps: Step[] = [
  { title: "قافلة عائدة من الشام", figure: "نحو ١٠٠٠ بعير",
    body: "قافلة كبيرة لقريش بقيادة أبي سفيان تعود من الشام محمّلة بالأموال، وطريقها يمرّ قرب بدر." },
  { title: "خروج المسلمين من المدينة", figure: "٣١٣ تقريباً",
    body: "خرج النبي ﷺ ومعه نحو ثلاثمئة وبضعة عشر رجلاً، معهم فرسان اثنان وسبعون بعيراً، يريدون القافلة لا الحرب." },
  { title: "القافلة تنجو", figure: "طريق الساحل",
    body: "علم أبو سفيان بخروجهم، فمال بالقافلة إلى ساحل البحر ونجا، وأرسل إلى مكة يستنفر قريشاً." },
  { title: "جيش قريش يصل", figure: "نحو ١٠٠٠ مقاتل",
    body: "خرجت قريش بنحو ألف مقاتل، ولما نجت القافلة أصرّ أبو جهل على المضيّ إلى بدر. نزل المسلمون في الجانب القريب من المدينة، وقريش في الجانب البعيد." },
  { title: "مشورة الحُباب", figure: "آبار بدر",
    body: "قال الحُباب بن المنذر: ننزل عند أقرب ماء من القوم، ونغلق ما وراءه من الآبار، ونبني حوضاً نشرب منه ولا يشربون. فأخذ النبي ﷺ برأيه." },
  { title: "مطر في الليل", figure: "ليلة ١٧ رمضان",
    body: "نزل مطر ليلة المعركة، فثبّت الأرض الرملية تحت أقدام المسلمين، وصار وحلاً في جانب قريش. ونام المسلمون مطمئنين، وبات النبي ﷺ يدعو." },
  { title: "يوم الفرقان", figure: "١٧ رمضان ٢هـ",
    body: "بدأت المعركة بالمبارزة، ثم كان الهجوم العام، وثبت المسلمون في صفوفهم، وأمدّهم الله بالملائكة." },
  { title: "النتيجة", figure: "١٤ شهيداً · ٧٠ قتيلاً · ٧٠ أسيراً",
    body: "انتصر القليل على الكثير: استُشهد من المسلمين أربعة عشر، وقُتل من قريش سبعون فيهم أبو جهل، وأُسر سبعون." },
];

// Group positions per step (schematic viewBox 400 x 520)
const caravan = [[150, 90], [150, 120], [70, 420], [55, 500], [55, 500], [55, 500], [55, 500], [55, 500]];
const muslims = [[330, 40], [250, 170], [235, 185], [215, 205], [200, 232], [200, 232], [200, 250], [200, 245]];
const quraysh = [[300, 560], [300, 560], [280, 520], [215, 330], [215, 330], [215, 330], [205, 290], [260, 470]];
const wells = [[200, 245], [228, 262], [178, 268], [214, 285]];

function Group({ at, color, n, step, label }: { at: number[][]; color: string; n: number; step: number; label: string }) {
  const [x, y] = at[step];
  const dots = Array.from({ length: n }, (_, i) => ({ dx: (i % 5) * 7 - 14, dy: Math.floor(i / 5) * 7 - 7 }));
  return (
    <motion.g animate={{ x, y }} transition={{ type: "spring", stiffness: 40, damping: 14 }} initial={false}>
      {dots.map((d, i) => <circle key={i} cx={d.dx} cy={d.dy} r="2.6" fill={color} />)}
      <text y={-16} fontSize="12" textAnchor="middle" fill={color} fontWeight={700}
        style={{ paintOrder: "stroke", stroke: "var(--sand)", strokeWidth: 3 }}>{label}</text>
    </motion.g>
  );
}

function Scene({ step }: { step: number }) {
  const rain = step === 5;
  return (
    <svg viewBox="0 0 400 520" className="h-full w-full" style={{ direction: "ltr" }} role="img"
      aria-label={`مخطط توضيحي لغزوة بدر: ${steps[step].title}`}>
      <rect width="400" height="520" rx="22" fill="var(--sand)" />
      <path d="M0 0 H70 Q95 120 80 220 T60 380 Q50 460 70 520 H0Z" fill="var(--madani)" fillOpacity=".2" />
      <text x="28" y="270" fontSize="11" fill="var(--madani)" transform="rotate(-90 28 270)" textAnchor="middle">ساحل البحر الأحمر</text>
      <ellipse cx="205" cy="265" rx="95" ry="75" fill="var(--sand-2)" opacity=".7" />
      <text x="300" y="200" fontSize="11" fill="var(--muted)">العُدوة الدنيا</text>
      <text x="268" y="345" fontSize="11" fill="var(--muted)">العُدوة القصوى</text>
      <path d="M330 40 Q260 120 215 205" stroke="var(--line)" strokeWidth="3" fill="none" strokeDasharray="5 6" />
      <text x="330" y="22" fontSize="13" fontWeight={700} fill="var(--ink)">↑ المدينة</text>
      <text x="300" y="512" fontSize="13" fontWeight={700} fill="var(--ink)">↓ مكة</text>
      {wells.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="6" fill="var(--paper)" stroke="var(--madani)" strokeWidth="2" />
          {step >= 4 && i > 0 && (
            <motion.path d={`M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}`}
              stroke="var(--bad)" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: i * 0.2 }} />
          )}
        </g>
      ))}
      {step >= 4 && <text x="168" y="290" fontSize="10" fill="var(--madani)" textAnchor="end">آبار بدر</text>}
      {rain && Array.from({ length: 40 }, (_, i) => (
        <line key={i} className="drop" x1={110 + (i * 37) % 200} y1={150 + (i * 23) % 60} x2={106 + (i * 37) % 200} y2={162 + (i * 23) % 60}
          stroke="var(--madani)" strokeWidth="1.6" style={{ ["--delay" as string]: `${(i % 10) / 10}s` }} />
      ))}
      {step >= 5 && <ellipse cx="215" cy="330" rx="48" ry="16" fill="#7a5a3a" opacity={rain ? 0.35 : 0.2} />}
      {step === 6 && (
        <motion.g initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: "205px 270px" }}>
          <path d="M190 270 L220 270 M205 255 L205 285 M194 259 L216 281 M216 259 L194 281" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      )}
      <Group at={caravan} color="var(--gold)" n={10} step={step} label="القافلة" />
      <Group at={muslims} color="var(--emerald)" n={10} step={step} label="المسلمون" />
      {step >= 2 && <Group at={quraysh} color="var(--makki)" n={15} step={step} label="قريش" />}
      <text x="384" y="64" fontSize="9" fill="var(--muted)" textAnchor="end">مخطط توضيحي تقريبي</text>
    </svg>
  );
}

const VerseNote = ({ text, refText }: { text: string; refText: string }) => (
  <p className="quran mt-4 rounded-xl bg-gold-soft p-3 text-center text-lg text-emerald">
    ﴿{text}﴾
    <span className="block font-ui text-xs text-muted">[{refText}]</span>
  </p>
);

export function BadrStory() {
  const { active, bind } = useActiveStep(steps.length);
  return (
    <section aria-labelledby="badr-h" className="relative">
      <div className="mb-6 text-center">
        <p className="flex items-center justify-center gap-2 text-sm text-gold-ink">مشهد تفاعلي · مرّر للأسفل <Tabsit /></p>
        <h2 id="badr-h" className="font-display text-3xl">كيف جرت بدر؟</h2>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="sticky top-20 z-10 h-[44vh] md:order-2 md:h-[calc(100vh-7rem)]">
          <div className="card h-full p-2 shadow-sm"><Scene step={active} /></div>
        </div>
        <div className="md:order-1">
          {steps.map((s, i) => (
            <div key={i} {...bind(i)} className="flex min-h-[65vh] items-center py-8 md:min-h-[85vh]">
              <motion.div animate={{ opacity: active === i ? 1 : 0.35, scale: active === i ? 1 : 0.97 }}
                className={`card w-full p-6 ${active === i ? "border-gold shadow-lg" : ""}`}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="num grid h-7 w-7 place-items-center rounded-full bg-emerald text-sm text-paper">{toArabicDigits(i + 1)}</span>
                  <h3 className="font-display text-xl">{s.title}</h3>
                </div>
                {s.figure && <p className="mb-2 font-display text-2xl text-gold">{s.figure}</p>}
                <p className="font-body text-lg leading-9">{s.body}</p>
                {i === 3 && <VerseNote refText="الأنفال: ٤٢" text="إِذْ أَنتُم بِٱلْعُدْوَةِ ٱلدُّنْيَا وَهُم بِٱلْعُدْوَةِ ٱلْقُصْوَىٰ وَٱلرَّكْبُ أَسْفَلَ مِنكُمْ" />}
                {i === 5 && <VerseNote refText="الأنفال: ١١" text="وَيُنَزِّلُ عَلَيْكُم مِّنَ ٱلسَّمَآءِ مَآءً لِّيُطَهِّرَكُم بِهِۦ" />}
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
