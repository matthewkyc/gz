"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { parts, todayIso } from "@/lib/dates";
import type { Trip } from "@/lib/types";
import { OfflinePill } from "./Offline";

export default function Header({ trip, index, onSelect, onMenu }: { trip: Trip; index: number; onSelect: (i: number) => void; onMenu: () => void }) {
  const { lang, setLang, t, ui } = useLang();
  const strip = useRef<HTMLDivElement>(null);
  const today = todayIso();

  // Keep the selected date centred in the strip.
  useEffect(() => {
    const box = strip.current;
    const el = box?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (!box || !el) return;
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    const left = box.scrollLeft + (r.left - b.left) - b.width / 2 + r.width / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [index]);

  return (
    <>
    <header className="titlebar">
      <div className="topbar-row">
        <div className="brand">
          <span className="brand-title">{t(trip.title)}</span>
        </div>
        <div className="top-actions">
        <OfflinePill />
        <button
          type="button"
          className="globe"
          onClick={() => setLang(lang === "en" ? "zh" : "en")}
          aria-label={ui("language")}
          title={ui("language")}
        >
          <i className="fa-solid fa-globe" aria-hidden />
          <span>{lang === "en" ? "EN" : "中"}</span>
        </button>
        <button type="button" className="menu-btn" onClick={onMenu} aria-label={ui("openMenu")} title={ui("menu")}>
          <i className="fa-solid fa-bars" aria-hidden />
        </button>
        </div>
      </div>
    </header>

    <div className="stripbar">
      <nav className="strip" ref={strip} aria-label="Trip days">
        {trip.days.map((d, i) => {
          const p = parts(d.iso);
          const firstOfStay = i > 0 && trip.days[i - 1].stay !== d.stay;
          const sel = i === index;
          return (
            <div className="strip-cell" key={d.iso}>
              {firstOfStay && (
                <span className="stay-mark" aria-hidden />
              )}
              <button
                type="button"
                data-i={i}
                className={`sq${sel ? " sel" : ""}${d.locked ? "" : " flex"}${d.away ? " away" : ""}`}
                aria-current={sel ? "date" : undefined}
                aria-label={`${p.monthEn} ${p.day}, ${p.dowEn}${d.away ? ` · ${d.away.en}` : ""}`}
                onClick={() => onSelect(i)}
              >
                {sel && <motion.span layoutId="sq-sel" className="sq-bg" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                <span className="sq-dow">{p.dowEn}</span>
                <span className="sq-num">{p.day}</span>
                {d.iso === today && <span className="sq-today" />}
              </button>
            </div>
          );
        })}
      </nav>
    </div>
    </>
  );
}
