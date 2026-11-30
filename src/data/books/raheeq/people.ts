/** People named in the stations' summaries, for the index (الأعلام). Each line is written for the site
 *  (تبسيط) from those summaries; the stations a person appears in are found by the names in `forms`. */
export interface Person { name: string; group: "family" | "companions" | "quraysh" | "rulers" | "others"; about: string; forms: string[] }

export const people: Person[] = [
  // the Prophet's family ﷺ
  { name: "عبد المطلب", group: "family", about: "جدّه ﷺ، كفله بعد أمه حتى توفي وهو في الثامنة.", forms: ["عبد المطلب"] },
  { name: "آمنة بنت وهب", group: "family", about: "أمه ﷺ، توفيت بالأبواء وهو في السادسة.", forms: ["آمنة"] },
  { name: "أبو طالب", group: "family", about: "عمّه ﷺ، كفله بعد جده وحماه من قريش حتى مات في عام الحزن.", forms: ["أبو طالب", "أبي طالب", "أبا طالب"] },
  { name: "خديجة", group: "family", about: "أول زوجاته ﷺ وأول من آمن به، وأولاده منها إلا إبراهيم.", forms: ["خديجة"] },
  { name: "حمزة بن عبد المطلب", group: "family", about: "عمّه ﷺ، أسلم في مكة فقوي به المسلمون، واستُشهد في أحد.", forms: ["حمزة"] },
  { name: "العباس", group: "family", about: "عمّه ﷺ، نادى الصحابة يوم حنين فعادوا.", forms: ["العباس"] },
  { name: "عائشة", group: "family", about: "زوجته ﷺ، برّأها الله في سورة النور، وفي بيتها توفي ﷺ.", forms: ["عائشة"] },
  { name: "فاطمة", group: "family", about: "ابنته ﷺ، الوحيدة من أولاده التي عاشت بعده.", forms: ["فاطمة"] },
  { name: "سودة بنت زمعة", group: "family", about: "تزوّجها ﷺ بعد وفاة خديجة.", forms: ["سودة"] },
  // companions
  { name: "أبو بكر الصديق", group: "companions", about: "صاحبه ﷺ في الهجرة، صدّقه في الإسراء، وثبّت الناس يوم الوفاة.", forms: ["أبو بكر", "أبي بكر", "أبا بكر"] },
  { name: "عمر بن الخطاب", group: "companions", about: "أسلم بعد حمزة بأيام، فخرج المسلمون في صفّين إلى الكعبة.", forms: ["عمر"] },
  { name: "عثمان بن عفان", group: "companions", about: "أسلم على يد أبي بكر، وكان سفير الحديبية، وجهّز جزءاً كبيراً من جيش تبوك.", forms: ["عثمان بن عفان", "عثمان(?! بن طلحة)"] },
  { name: "علي بن أبي طالب", group: "companions", about: "من أول من أسلم، نام في فراشه ﷺ ليلة الهجرة، وحمل الراية في خيبر.", forms: ["علي", "علياً"] },
  { name: "زيد بن حارثة", group: "companions", about: "من أول من أسلم، رافقه ﷺ إلى الطائف، وأول القادة في مؤتة.", forms: ["زيد"] },
  { name: "بلال", group: "companions", about: "عُذّب على رمال مكة الحارقة، وأذّن فوق الكعبة يوم الفتح.", forms: ["بلال"] },
  { name: "سمية", group: "companions", about: "من آل ياسر، أول شهيدة في الإسلام.", forms: ["سمية"] },
  { name: "جعفر بن أبي طالب", group: "companions", about: "تكلّم باسم المسلمين أمام النجاشي، وعاد من الحبشة يوم خيبر، واستُشهد في مؤتة.", forms: ["جعفر"] },
  { name: "مصعب بن عمير", group: "companions", about: "أرسله ﷺ بعد العقبة الأولى ليعلّم أهل يثرب.", forms: ["مصعب"] },
  { name: "سعد بن معاذ", group: "companions", about: "سيد الأوس، أسلم على يد مصعب، وقال يوم بدر: لو خضت بنا البحر لخضناه معك.", forms: ["سعد بن معاذ"] },
  { name: "عبد الرحمن بن عوف", group: "companions", about: "أسلم على يد أبي بكر، وقال لأخيه الأنصاري: دُلّني على السوق.", forms: ["عبد الرحمن بن عوف"] },
  { name: "الحُباب بن المنذر", group: "companions", about: "أشار يوم بدر بالنزول عند آخر ماء، فأخذ ﷺ برأيه.", forms: ["الحُباب", "الحباب"] },
  { name: "سلمان الفارسي", group: "companions", about: "صاحب فكرة حفر الخندق.", forms: ["سلمان"] },
  { name: "نُعيم بن مسعود", group: "companions", about: "أسلم سراً في الأحزاب، فأوقع الشك بين الأحزاب وقريظة.", forms: ["نُعيم", "نعيم"] },
  { name: "خالد بن الوليد", group: "companions", about: "التفّ على المسلمين في أحد قبل إسلامه، ثم أسلم، وانسحب بالجيش في مؤتة فسُمّي سيفاً من سيوف الله.", forms: ["خالد"] },
  { name: "عبد الله بن رواحة", group: "companions", about: "ثالث القادة في مؤتة.", forms: ["ابن رواحة"] },
  { name: "كعب بن مالك", group: "companions", about: "أحد الثلاثة الصادقين الذين تخلّفوا عن تبوك فنزلت توبتهم.", forms: ["كعب بن مالك"] },
  { name: "أسامة بن زيد", group: "companions", about: "قائد آخر جيش جهّزه ﷺ.", forms: ["أسامة"] },
  // Quraysh and Makkah
  { name: "أبو لهب", group: "quraysh", about: "عمّه ﷺ ومن أشد أعدائه، كان يتبعه في المواسم يقول: لا تصدقوه.", forms: ["أبو لهب", "أبي لهب"] },
  { name: "أبو جهل", group: "quraysh", about: "من أشد المعادين في مكة، أصرّ على القتال في بدر وقُتل فيها.", forms: ["أبو جهل", "أبي جهل", "أبا جهل"] },
  { name: "أبو سفيان", group: "quraysh", about: "قائد قافلة بدر ثم قائد قريش، أسلم عند مرّ الظهران قبيل فتح مكة.", forms: ["أبو سفيان", "أبي سفيان", "أبا سفيان"] },
  { name: "عمرو بن العاص", group: "quraysh", about: "أرسلته قريش إلى النجاشي ليعيد المهاجرين، وأسلم في سنتي الهدنة.", forms: ["عمرو بن العاص"] },
  { name: "سُهيل بن عمرو", group: "quraysh", about: "مفاوض قريش في صلح الحديبية.", forms: ["سُهيل", "سهيل"] },
  { name: "المطعم بن عدي", group: "quraysh", about: "دخل النبي ﷺ مكة في جواره بعد الطائف.", forms: ["المطعم"] },
  { name: "سُراقة بن مالك", group: "quraysh", about: "لحق بالنبي ﷺ في الهجرة طمعاً في الجائزة، فغاصت قوائم فرسه.", forms: ["سُراقة", "سراقة"] },
  { name: "ورقة بن نوفل", group: "quraysh", about: "أخبره ﷺ بعد نزول الوحي أنه الناموس الذي نزل على موسى.", forms: ["ورقة"] },
  // rulers
  { name: "النجاشي", group: "rulers", about: "ملك الحبشة العادل، حمى المهاجرين ثم أسلم.", forms: ["النجاشي"] },
  { name: "هرقل", group: "rulers", about: "ملك الروم، اقتنع بنبوّته ﷺ ولم يُسلم خوفاً على ملكه.", forms: ["هرقل"] },
  { name: "كسرى", group: "rulers", about: "ملك فارس، مزّق رسالة النبي ﷺ.", forms: ["كسرى"] },
  { name: "المقوقس", group: "rulers", about: "عظيم مصر، ردّ بلطف وأرسل هدايا.", forms: ["المقوقس"] },
  { name: "أبرهة", group: "rulers", about: "حاول هدم الكعبة بالفيل في عام مولده ﷺ.", forms: ["أبرهة"] },
  // others
  { name: "حليمة السعدية", group: "others", about: "مرضعته ﷺ، قضى عندها طفولته في بادية بني سعد.", forms: ["حليمة"] },
  { name: "بَحيرا", group: "others", about: "راهب رأى في النبي ﷺ علامات النبوة في سفره إلى الشام.", forms: ["بَحيرا", "بحيرا"] },
  { name: "عدّاس", group: "others", about: "أسلم في طريق الطائف.", forms: ["عدّاس", "عداس"] },
  { name: "عبد الله بن أُبيّ", group: "others", about: "زعيم المنافقين، انسحب بثلث الجيش يوم أحد.", forms: ["ابن أُبيّ", "ابن أبي"] },
  { name: "عمرو بن لُحَيّ", group: "others", about: "أول من أدخل الأصنام إلى مكة.", forms: ["عمرو بن لُحَيّ", "عمرو بن لحي"] },
];

export const groupLabel: Record<Person["group"], string> = {
  family: "آل بيته ﷺ",
  companions: "الصحابة",
  quraysh: "من قريش ومكة",
  rulers: "ملوك وحكّام",
  others: "آخرون",
};
