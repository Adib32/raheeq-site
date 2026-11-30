import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BookOpen, Bookmark, Map, Menu, Repeat, Users, Monitor, Moon, Search, Sun, Type, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePrefs, type ThemeChoice } from "../hooks/usePrefs";
import { book } from "../data/library";

const themeNext: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
const themeLabel: Record<ThemeChoice, string> = { system: "حسب الجهاز", light: "نهاري", dark: "ليلي" };

export function Header() {
  const prefs = usePrefs();
  const [menu, setMenu] = useState(false);
  const [type, setType] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setMenu(false);
    setType(false);
  }, [loc.pathname]);

  const ThemeIcon = prefs.theme === "light" ? Sun : prefs.theme === "dark" ? Moon : Monitor;
  const link = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 xl:px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${isActive ? "bg-emerald-soft text-emerald" : "hover:text-emerald"}`;
  const menuLink = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 px-3 py-2.5 rounded-full transition-colors ${isActive ? "bg-emerald-soft text-emerald" : "hover:text-emerald"}`;

  return (
    <header className="site-header sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="gutter mx-auto flex h-16 max-w-6xl items-center gap-3">
        <Link to="/" className="flex items-center gap-2.5" aria-label="الصفحة الرئيسية">
          <img src="/favicon.svg" alt="" className="h-8 w-8 sm:h-9 sm:w-9" />
          <span className="whitespace-nowrap font-display text-lg text-emerald sm:text-xl">{book.meta.title}</span>
        </Link>

        <nav className="ms-4 hidden items-center gap-0.5 text-[15px] lg:flex xl:ms-6 xl:gap-1">
          {book.eras.map((e) => (
            <NavLink key={e.id} to={`/era/${e.id}`} className={link}>
              {e.short}
            </NavLink>
          ))}
          <NavLink to="/map" className={link}>الخريطة</NavLink>
          <NavLink to="/people" className={link}>الأعلام</NavLink>
          <NavLink to="/book" className={link}>عن الكتاب</NavLink>
        </nav>

        <div className="ms-auto flex items-center sm:gap-1">
          <IconLink to="/search" label="بحث"><Search size={19} /></IconLink>
          <IconLink to="/saved" label="محفوظاتي" className="hidden sm:grid"><Bookmark size={19} /></IconLink>
          <div className="relative">
            <IconBtn label="حجم الخط" onClick={() => setType((v) => !v)} pressed={type}><Type size={19} /></IconBtn>
            <AnimatePresence>
              {type && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                  className="card absolute end-0 top-12 w-64 p-4 shadow-xl"
                >
                  <Stepper label="حجم خط القراءة" value={prefs.scale} min={0.85} max={1.6} step={0.075}
                    onChange={prefs.setScale} show={`${Math.round(prefs.scale * 100)}٪`} />
                  <Stepper label="تباعد الأسطر" value={prefs.leading} min={1.7} max={2.6} step={0.15}
                    onChange={prefs.setLeading} show={prefs.leading.toFixed(2)} />
                  <p className="prose-ar mt-2 rounded-xl bg-bg p-3 text-ink">بسم الله الرحمن الرحيم</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <IconBtn label={`المظهر: ${themeLabel[prefs.theme]}`} onClick={() => prefs.setTheme(themeNext[prefs.theme])} className="hidden sm:grid">
            <ThemeIcon size={19} />
          </IconBtn>
          <IconBtn label="القائمة" onClick={() => setMenu((v) => !v)} className="grid lg:hidden" pressed={menu}>
            {menu ? <X size={20} /> : <Menu size={20} />}
          </IconBtn>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="gutter overflow-hidden border-t border-line lg:hidden"
          >
            <div className="grid gap-1 py-3">
              {book.eras.map((e) => (
                <NavLink key={e.id} to={`/era/${e.id}`} className={menuLink}>{e.title}</NavLink>
              ))}
              <div className="my-1 border-t border-line" />
              <NavLink to="/map" className={menuLink}><Map size={17} /> الخريطة</NavLink>
              <NavLink to="/people" className={menuLink}><Users size={17} /> الأعلام والأماكن</NavLink>
              <NavLink to="/book" className={menuLink}><BookOpen size={17} /> عن الكتاب</NavLink>
              <NavLink to="/saved" className={`${menuLink({ isActive: false })} sm:hidden`}><Bookmark size={17} /> محفوظاتي</NavLink>
              <NavLink to="/practice" className={menuLink}><Repeat size={17} /> المراجعة</NavLink>
              <button type="button" onClick={() => prefs.setTheme(themeNext[prefs.theme])}
                className="flex items-center gap-2 rounded-full px-3 py-2.5 text-start hover:text-emerald sm:hidden">
                <ThemeIcon size={17} /> المظهر: {themeLabel[prefs.theme]}
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function Stepper(p: { label: string; value: number; min: number; max: number; step: number; show: string; onChange: (v: number) => void }) {
  const clamp = (v: number) => Math.min(p.max, Math.max(p.min, Math.round(v * 1000) / 1000));
  return (
    <div className="mb-3 flex items-center justify-between gap-2 text-sm">
      <span className="text-muted">{p.label}</span>
      <div className="flex items-center gap-1">
        <button className="btn-ghost h-8 w-8 rounded-full border border-line" onClick={() => p.onChange(clamp(p.value - p.step))} aria-label="تصغير">−</button>
        <span className="num w-12 text-center">{p.show}</span>
        <button className="btn-ghost h-8 w-8 rounded-full border border-line" onClick={() => p.onChange(clamp(p.value + p.step))} aria-label="تكبير">+</button>
      </div>
    </div>
  );
}

function IconBtn(p: { label: string; onClick: () => void; children: React.ReactNode; className?: string; pressed?: boolean }) {
  return (
    <button type="button" title={p.label} aria-label={p.label} aria-pressed={p.pressed} onClick={p.onClick}
      className={`h-11 w-11 sm:h-10 sm:w-10 place-items-center rounded-full text-ink transition-colors hover:bg-emerald-soft hover:text-emerald ${p.className ?? "grid"}`}>
      {p.children}
    </button>
  );
}

function IconLink(p: { to: string; label: string; children: React.ReactNode; className?: string }) {
  return (
    <NavLink to={p.to} title={p.label} aria-label={p.label}
      className={({ isActive }) => `h-11 w-11 sm:h-10 sm:w-10 place-items-center rounded-full transition-colors hover:bg-emerald-soft hover:text-emerald ${isActive ? "text-emerald" : ""} ${p.className ?? "grid"}`}>
      {p.children}
    </NavLink>
  );
}
