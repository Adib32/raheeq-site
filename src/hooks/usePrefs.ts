import { useEffect } from "react";
import { useStored } from "./useStored";

export type ThemeChoice = "system" | "light" | "dark";

export function usePrefs() {
  const [theme, setTheme] = useStored<ThemeChoice>("rh-theme-choice", "system");
  const [scale, setScale] = useStored<number>("rh-scale", 1);
  const [leading, setLeading] = useStored<number>("rh-leading", 2.05);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    try {
      if (theme === "system") localStorage.removeItem("rh-theme");
      else localStorage.setItem("rh-theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--reading-scale", String(scale));
    document.documentElement.style.setProperty("--reading-leading", String(leading));
  }, [scale, leading]);

  return { theme, setTheme, scale, setScale, leading, setLeading };
}
