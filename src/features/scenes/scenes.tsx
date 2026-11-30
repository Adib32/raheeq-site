import type { ReactElement } from "react";
import { motion } from "motion/react";
import { Group, Place, ScrollScene, Sea, type Step } from "./ScrollScene";

/** Four more scenes: the Hijra, Uhud, the Trench and the conquest of Makkah.
 *  Every step is retold from that station's summary (events.ts); dots and symbols only. */

const Route = ({ d, progress }: { d: string; progress: number }) => (
  <g aria-hidden>
    <path d={d} stroke="var(--line)" strokeWidth="3" fill="none" strokeDasharray="5 6" />
    <motion.path d={d} stroke="var(--gold)" strokeWidth="3" fill="none" strokeLinecap="round"
      initial={false} animate={{ pathLength: progress }} transition={{ duration: 1.2 }} />
  </g>
);
const Note = ({ x, y, text, color = "var(--ink)" }: { x: number; y: number; text: string; color?: string }) => (
  <motion.text key={text} x={x} y={y} fontSize="11" fontWeight={700} fill={color} textAnchor="middle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
    style={{ paintOrder: "stroke", stroke: "var(--sand)", strokeWidth: 3 }} aria-hidden>{text}</motion.text>
);

/* ------------------------------------------------------------------ Hijra */

const hijraSteps: Step[] = [
  { title: "قرار في دار الندوة", figure: "دار الندوة",
    body: "هاجر الصحابة إلى المدينة سراً أولاً، ثم اجتمعت قريش في دار الندوة واتفقت أن يضربه شباب من كل قبيلة ضربة رجل واحد." },
  { title: "الخروج من بين المحاصِرين", figure: "علي في الفراش",
    body: "حاصروا بيته ليلاً، فنام علي بن أبي طالب في فراشه، وخرج النبي ﷺ من بينهم إلى أبي بكر." },
  { title: "غار ثور", figure: "٣ ليالٍ",
    body: "اختبأ مع أبي بكر في غار ثور جنوب مكة، ووقف المشركون على بابه، فقال: ما ظنك باثنين الله ثالثهما." },
  { title: "الطريق ولحاق سُراقة", figure: "طريق غير معتاد",
    body: "سلكا طريقاً بعيداً نحو الساحل، فلحقهما سُراقة بن مالك طمعاً في الجائزة، فغاصت قوائم فرسه، فرجع." },
  { title: "قباء", figure: "الاثنين ٨ ربيع الأول",
    body: "نزل قباء قرب المدينة، وبنى فيها مسجدها." },
  { title: "المدينة", figure: "دار الهجرة",
    body: "ثم دخل المدينة، فاستقبله أهلها فرحين، وبدأ بناء المجتمع الجديد." },
];
const hijraPath = "M300 440 L322 482 Q200 470 130 380 Q90 300 110 220 Q140 140 300 108 L290 72";

function Hijra(step: number) {
  return (
    <>
      <Sea />
      <Route d={hijraPath} progress={[0, 0, 0.08, 0.7, 0.96, 1][step]} />
      <Place x={300} y={440} name="مكة" kind="kaaba" />
      <Place x={322} y={482} name="غار ثور" kind="cave" />
      <Place x={300} y={108} name="قباء" kind={step >= 4 ? "mosque" : "dot"} side="start" />
      <Place x={290} y={72} name="المدينة" side="start" />
      {step === 0 && <Note x={330} y={410} text="دار الندوة" color="var(--makki)" />}
      {step === 1 && <Note x={250} y={432} text="علي في الفراش" color="var(--emerald)" />}
      {step === 2 && <Note x={360} y={505} text="ثلاث ليالٍ" />}
      {step === 5 && (
        <circle cx={290} cy={72} r="14" fill="var(--gold)" opacity=".3" aria-hidden>
          <animate attributeName="r" values="8;22;8" dur="2.4s" repeatCount="indefinite" />
        </circle>
      )}
      <Group step={step} n={10} color="var(--emerald)" label="الصحابة المهاجرون" at={[[250, 250], [235, 70], [235, 70], [235, 70], [235, 70], [235, 70]]} />
      <Group step={step} n={10} color="var(--makki)" label="قريش" at={[[345, 420], [318, 425], [345, 470], [345, 440], [345, 440], [345, 440]]} />
      <Group step={step} n={1} color="var(--makki)" label="سُراقة" at={[null, null, null, [150, 300], null, null]} />
      <Group step={step} n={2} color="var(--gold)" label="النبي ﷺ وصاحبه" at={[[296, 448], [285, 452], [318, 492], [112, 265], [300, 118], [288, 84]]} />
    </>
  );
}

/* ------------------------------------------------------------------ Uhud */

const uhudSteps: Step[] = [
  { title: "الشورى", figure: "١٠٠٠ مقاتل",
    body: "رأى النبي ﷺ البقاء في المدينة، وأحبّ الشباب الخروج، فخرج نزولاً عند الشورى. وجاءت قريش بثلاثة آلاف ومئتي فرس." },
  { title: "انسحاب ابن أُبيّ", figure: "بقي ٧٠٠",
    body: "انسحب عبد الله بن أُبيّ بثلث الجيش في الطريق، فبقي مع النبي ﷺ نحو سبعمئة." },
  { title: "الرماة على الجبل", figure: "٥٠ رامياً",
    body: "جعل الجيش وظهره إلى جبل أحد، ووضع خمسين رامياً على جبل عينين، وأمرهم: لا تتركوا أماكنكم ولو رأيتمونا تخطفنا الطير." },
  { title: "نصر في أول النهار", figure: "تراجع قريش",
    body: "انتصر المسلمون أولاً، وتراجعت قريش وتركت معسكرها." },
  { title: "الرماة ينزلون", figure: "التفاف الخيل",
    body: "نزل أكثر الرماة لجمع الغنائم، فالتفّ خالد بن الوليد (قبل إسلامه) بالخيل من خلف الجبل." },
  { title: "انقلاب المعركة", figure: "الثبات حول النبي ﷺ",
    body: "أُشيع أن النبي ﷺ قُتل، وجُرح وكُسرت رباعيته، وثبت حوله نفر من الصحابة حتى صعد الجبل." },
  { title: "النتيجة", figure: "نحو ٧٠ شهيداً",
    body: "استُشهد نحو سبعين من المسلمين، منهم حمزة أسد الله، ورجعت قريش إلى مكة." },
];

function Uhud(step: number) {
  return (
    <>
      <ellipse cx="200" cy="55" rx="185" ry="55" fill="#8a6a48" opacity=".35" aria-hidden />
      <text x="200" y="40" fontSize="13" fontWeight={700} fill="var(--ink)" textAnchor="middle" aria-hidden>جبل أحد ↑</text>
      <circle cx="295" cy="250" r="26" fill="#8a6a48" opacity=".3" aria-hidden />
      <text x="335" y="290" fontSize="11" fill="var(--muted)" textAnchor="middle" aria-hidden>جبل الرماة</text>
      <text x="200" y="505" fontSize="13" fontWeight={700} fill="var(--ink)" textAnchor="middle" aria-hidden>↓ المدينة</text>
      {step === 4 && (
        <motion.path d="M60 250 Q40 120 200 110 Q330 105 330 190" stroke="var(--makki)" strokeWidth="2.5" fill="none" strokeDasharray="4 4"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5 }} aria-hidden />
      )}
      {step === 2 && <Note x={300} y={210} text="لا تتركوا أماكنكم" color="var(--gold-ink)" />}
      {step === 6 && <Note x={200} y={200} text="نحو ٧٠ شهيداً" color="var(--bad)" />}
      <Group step={step} n={15} color="var(--emerald)" label="المسلمون" at={[[200, 460], [210, 330], [205, 175], [225, 230], [225, 235], [185, 115], [185, 115]]} />
      <Group step={step} n={5} color="var(--muted)" label="المنسحبون" at={[null, [150, 440], null, null, null, null, null]} />
      <Group step={step} n={5} color="var(--gold)" label="الرماة" at={[null, null, [295, 252], [295, 252], [255, 300], [255, 300], null]} />
      <Group step={step} n={15} color="var(--makki)" label="قريش" at={[[90, 360], [90, 340], [175, 300], [100, 410], [110, 400], [215, 205], [80, 470]]} />
      <Group step={step} n={5} color="var(--bad)" label="الخيل" at={[[50, 300], [50, 290], [60, 250], [60, 250], [330, 190], [270, 165], null]} />
    </>
  );
}

/* ------------------------------------------------------------------ The Trench */

const ahzabSteps: Step[] = [
  { title: "تحالف الأحزاب", figure: "١٠٠٠٠ مقاتل",
    body: "حرّض زعماء بني النضير القبائل، فتحالفت قريش وغطفان واليهود بعشرة آلاف مقاتل لغزو المدينة." },
  { title: "حفر الخندق", figure: "فكرة سلمان الفارسي",
    body: "حفر المسلمون، وهم نحو ثلاثة آلاف، خندقاً حول المدينة في البرد والجوع، والنبي ﷺ يحفر معهم." },
  { title: "الحصار", figure: "نحو شهر",
    body: "وصل الأحزاب فوجدوا الخندق، فحاصروا المدينة نحو شهر." },
  { title: "نقض قريظة", figure: "أشد اللحظات",
    body: "نقض بنو قريظة عهدهم من داخل المدينة، فكانت أشد لحظات الخوف." },
  { title: "نُعيم يوقع الشك", figure: "تفرّق الصف",
    body: "أسلم نُعيم بن مسعود سراً، فأوقع الشك بين الأحزاب وقريظة." },
  { title: "الريح", figure: "رحيل الأحزاب",
    body: "أرسل الله ريحاً باردة قلبت قدورهم وخيامهم، فرحلوا." },
  { title: "بنو قريظة", figure: "حكم سعد بن معاذ",
    body: "حاصر المسلمون بني قريظة لخيانتهم، وحكم فيهم سعد بن معاذ." },
];

function Ahzab(step: number) {
  const trench = "M70 285 Q200 175 330 285";
  return (
    <>
      <circle cx="200" cy="340" r="80" fill="var(--sand-2)" opacity=".7" aria-hidden />
      <Place x={200} y={360} name="المدينة" side="start" />
      {step >= 1 && (
        <g aria-hidden>
          <motion.path d={trench} stroke="#7a5a3a" strokeWidth="7" fill="none" strokeLinecap="round" initial={step === 1 ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />
          <text x="330" y="305" fontSize="11" fontWeight={700} fill="#7a5a3a" textAnchor="middle">الخندق</text>
        </g>
      )}
      {step === 3 && <motion.line x1="295" y1="410" x2="270" y2="160" stroke="var(--bad)" strokeWidth="2" strokeDasharray="4 4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} aria-hidden />}
      {step === 4 && (
        <g aria-hidden>
          <line x1="295" y1="410" x2="270" y2="160" stroke="var(--muted)" strokeWidth="2" strokeDasharray="4 8" />
          <path d="M273 275 l14 14 M287 275 l-14 14" stroke="var(--bad)" strokeWidth="3" />
        </g>
      )}
      {step === 5 && Array.from({ length: 9 }, (_, i) => (
        <motion.path key={i} d={`M${20 + (i % 3) * 30} ${60 + i * 14} q30 -10 60 0 t60 0 t60 0`} stroke="var(--madani)" strokeWidth="2" fill="none"
          initial={{ x: -40, opacity: 0 }} animate={{ x: 220, opacity: [0, 1, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.2 }} aria-hidden />
      ))}
      <Group step={step} n={12} color="var(--emerald)" label="المسلمون" at={[[200, 330], [200, 262], [200, 262], [200, 262], [200, 262], [200, 262], [285, 395]]} />
      <Group step={step} n={6} color="var(--muted)" label="بنو قريظة" at={[[300, 430], [300, 430], [300, 430], [300, 430], [300, 430], [300, 430], [310, 440]]} />
      <Group step={step} n={15} color="var(--makki)" label="قريش" at={[[90, 40], [110, 100], [130, 170], [130, 170], [120, 165], [40, 30], null]} />
      <Group step={step} n={10} color="var(--gold-ink)" label="غطفان" at={[[320, 40], [300, 100], [275, 170], [275, 170], [285, 165], [360, 30], null]} />
    </>
  );
}

/* ------------------------------------------------------------------ The conquest of Makkah */

const fathSteps: Step[] = [
  { title: "نقض الصلح", figure: "بنو بكر وخزاعة",
    body: "هاجم بنو بكر، حلفاء قريش، قبيلة خزاعة حلفاء المسلمين، فنُقض صلح الحديبية." },
  { title: "أبو سفيان في المدينة", figure: "محاولة لم تنجح",
    body: "جاء أبو سفيان إلى المدينة ليجدّد الصلح، فلم ينجح." },
  { title: "تجهيز بسرّية تامة", figure: "١٠٠٠٠",
    body: "تجهّز النبي ﷺ بسرّية تامة، وخرج بعشرة آلاف." },
  { title: "نيران مرّ الظهران", figure: "عشرة آلاف نار",
    body: "أوقد الجيش عشرة آلاف نار عند مرّ الظهران قرب مكة، فأسلم أبو سفيان." },
  { title: "الأمان", figure: "ثلاثة أبواب للأمان",
    body: "قال: من دخل دار أبي سفيان فهو آمن، ومن أغلق بابه فهو آمن، ومن دخل المسجد فهو آمن." },
  { title: "دخول متواضع", figure: "٣٦٠ صنماً",
    body: "دخل مكة متواضعاً مطأطئ الرأس، بلا قتال تقريباً، وحطّم الأصنام وهو يقرأ: جاء الحق وزهق الباطل." },
  { title: "اذهبوا فأنتم الطلقاء", figure: "١٩ يوماً في مكة",
    body: "عفا عن الذين آذوه عشرين سنة، وأعاد مفتاح الكعبة لعثمان بن طلحة، وأذّن بلال فوق الكعبة." },
];

function Fath(step: number) {
  const idols = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [270 + Math.cos(a) * 22, 440 + Math.sin(a) * 22];
  });
  return (
    <>
      <Sea />
      <Route d="M290 72 Q240 200 245 300 Q240 350 245 378 L270 440" progress={[0, 0, 0, 0.8, 1, 1, 1][step]} />
      <Place x={290} y={72} name="المدينة" side="start" />
      <Place x={245} y={378} name="مرّ الظهران" side="end" />
      <Place x={270} y={440} name="الكعبة" kind="kaaba" side="start" />
      {idols.map(([x, y], i) => (
        <motion.circle key={i} cx={x} cy={y} r="2" fill="var(--muted)" initial={false} animate={{ opacity: step >= 5 ? 0 : 0.8, scale: step >= 5 ? 0 : 1 }}
          transition={{ delay: step >= 5 ? i * 0.05 : 0 }} aria-hidden />
      ))}
      {step === 3 && Array.from({ length: 30 }, (_, i) => (
        <circle key={i} className="star" cx={205 + (i * 29) % 80} cy={350 + (i * 17) % 45} r="1.8" fill="var(--gold)"
          style={{ ["--d" as string]: `${1 + (i % 4) * 0.4}s`, ["--delay" as string]: `${(i % 7) / 7}s` }} aria-hidden />
      ))}
      {step === 4 && (
        <g aria-hidden>
          <Note x={350} y={478} text="دار أبي سفيان ✓" color="var(--good)" />
          <Note x={175} y={492} text="البيوت المغلقة ✓" color="var(--good)" />
          <Note x={270} y={482} text="المسجد ✓" color="var(--good)" />
        </g>
      )}
      {step === 6 && <Note x={270} y={412} text="أذان بلال فوق الكعبة" color="var(--emerald)" />}
      <Group step={step} n={5} color="var(--makki)" label="بنو بكر" at={[[200, 485], null, null, null, null, null, null]} />
      <Group step={step} n={5} color="var(--madani)" label="خزاعة" at={[[140, 470], null, null, null, null, null, null]} />
      <Group step={step} n={1} color="var(--makki)" label="أبو سفيان" at={[null, [280, 110], [330, 430], [210, 368], [350, 458], null, null]} />
      <Group step={step} n={20} color="var(--emerald)" label="الجيش" at={[null, null, [290, 95], [270, 345], [195, 420], [215, 445], [215, 445]]} />
    </>
  );
}

export const scenes: Record<string, () => ReactElement> = {
  hijra: () => <ScrollScene id="hijra-scene" title="كيف كانت الهجرة؟" name="الهجرة" steps={hijraSteps} draw={Hijra} />,
  uhud: () => <ScrollScene id="uhud-scene" title="كيف جرت أحد؟" name="غزوة أحد" steps={uhudSteps} draw={Uhud} />,
  ahzab: () => <ScrollScene id="ahzab-scene" title="كيف حوصرت المدينة؟" name="غزوة الأحزاب" steps={ahzabSteps} draw={Ahzab} />,
  fath: () => <ScrollScene id="fath-scene" title="كيف فُتحت مكة؟" name="فتح مكة" steps={fathSteps} draw={Fath} />,
};
