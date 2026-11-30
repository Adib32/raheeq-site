import type { PlaceId } from "../../types";

export interface Place {
  id: PlaceId;
  name: string;
  lat: number;
  lon: number;
  note: string;
  /** Outside the drawn map area; shown as an arrow at the edge */
  offMap?: boolean;
}

/** Approximate coordinates, for a schematic map only. */
export const places: Place[] = [
  { id: "makkah", name: "مكة", lat: 21.42, lon: 39.83, note: "مولده ﷺ ومبعثه، وفيها الكعبة." },
  { id: "hira", name: "غار حراء", lat: 21.46, lon: 39.86, note: "في جبل النور شمال شرق مكة، وفيه نزل الوحي." },
  { id: "thawr", name: "غار ثور", lat: 21.38, lon: 39.85, note: "جنوب مكة، اختبأ فيه ﷺ وأبو بكر ثلاث ليالٍ في الهجرة." },
  { id: "madinah", name: "المدينة", lat: 24.47, lon: 39.61, note: "يثرب، دار الهجرة وعاصمة الدولة الأولى." },
  { id: "uhud", name: "أُحُد", lat: 24.5, lon: 39.61, note: "جبل شمال المدينة، عنده كانت الغزوة سنة ٣هـ." },
  { id: "badr", name: "بدر", lat: 23.78, lon: 38.79, note: "بئر وسوق بين مكة والمدينة قرب طريق الساحل." },
  { id: "abwa", name: "الأبواء", lat: 23.1, lon: 38.97, note: "بين مكة والمدينة، وفيها توفيت آمنة أمّ النبي ﷺ." },
  { id: "khaybar", name: "خيبر", lat: 25.7, lon: 39.29, note: "واحة حصون شمال المدينة." },
  { id: "tabuk", name: "تبوك", lat: 28.38, lon: 36.57, note: "في أقصى الشمال على طريق الشام." },
  { id: "mutah", name: "مؤتة", lat: 31.08, lon: 35.7, note: "في أرض الشام (الأردن اليوم)." },
  { id: "taif", name: "الطائف", lat: 21.27, lon: 40.42, note: "مدينة ثقيف في الجبال جنوب شرق مكة." },
  { id: "hudaybiyah", name: "الحديبية", lat: 21.44, lon: 39.62, note: "على حدود الحرم غرب مكة، وفيها كان الصلح." },
  { id: "hunayn", name: "حُنَين", lat: 21.5, lon: 40.1, note: "وادٍ بين مكة والطائف." },
  { id: "habasha", name: "الحبشة", lat: 14.1, lon: 38.7, note: "مملكة النجاشي عبر البحر الأحمر.", offMap: true },
];

export const placeById = Object.fromEntries(places.map((p) => [p.id, p])) as Record<PlaceId, Place>;

/** Map projection used by every SVG map on the site. */
export const project = (lat: number, lon: number) => ({ x: (lon - 34) * 50, y: (32 - lat) * 50 });
