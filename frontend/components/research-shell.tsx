"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ChartNoAxesCombined,
  FlaskConical,
  LayoutDashboard,
  Map,
  MessageSquare,
  Server,
  Sun,
  Moon,
  Waves,
  ArrowUpRight,
} from "lucide-react";
import { useResearch } from "./providers";
import { Button } from "./ui/button";
const entries = [
  { href: "/", key: "overview", icon: LayoutDashboard },
  { href: "/observatory", key: "observatory", icon: Map },
  { href: "/assistant", key: "assistant", icon: MessageSquare },
  { href: "/library", key: "library", icon: BookOpen },
  { href: "/simulator", key: "simulator", icon: FlaskConical },
  { href: "/infrastructure", key: "infrastructure", icon: Server },
] as const;
export function ResearchShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { t, language, setLanguage, dark, setDark } = useResearch();
  return (
    <div className="hl-app">
      <a className="hl-skip" href="#research-main">
        Skip to content
      </a>
      <aside className="hl-sidebar">
        <Link href="/observatory" className="hl-brand">
          <span>
            <Waves size={22} />
          </span>
          HydroLens <b>AI</b>
        </Link>
        <p className="hl-eyebrow">{t("research")}</p>
        <nav aria-label={t("research")}>
          {entries.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon size={17} />
              <span>{t(key)}</span>
              {href === "/" && <ArrowUpRight size={12} />}
            </Link>
          ))}
        </nav>
        <div className="hl-sidebar-bottom">
          <span className="hl-local">
            <i />
            {t("local")}
          </span>
          <p>{t("independent")}</p>
          <small>{t("disclaimer")}</small>
          <div className="hl-planned">
            <strong>{t("planned")}</strong>
            <p>{t("plannedList")}</p>
          </div>
        </div>
      </aside>
      <div className="hl-workspace">
        <header className="hl-topbar">
          <span className="hl-case">
            Al-Haouz–Mejjate <span>/ Morocco</span>
          </span>
          <div className="hl-tools">
            <label className="hl-sr-only" htmlFor="language">
              {t("language")}
            </label>
            <select
              id="language"
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as "en" | "fr" | "ar")
              }
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>
            <Button
              variant="ghost"
              aria-label={t("theme")}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
          </div>
        </header>
        <main id="research-main" className="hl-main">
          {children}
          <footer className="hl-footer">
            <span>HydroLens AI · Research prototype</span>
            <span>{t("disclaimer")}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="hl-heading">
      <div>
        <p className="hl-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Loading() {
  const { t } = useResearch();
  return (
    <div className="hl-state" role="status">
      <span className="hl-spinner" />
      {t("loading")}
    </div>
  );
}
export function ErrorState({
  error,
  retry,
}: {
  error: Error | null;
  retry: () => void;
}) {
  const { t } = useResearch();
  return (
    <div className="hl-error" role="alert">
      <p>{error?.message || "Service unavailable"}</p>
      <Button variant="outline" onClick={retry}>
        {t("retry")}
      </Button>
    </div>
  );
}
export function Stat({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  note?: string;
}) {
  return (
    <article className="hl-stat">
      <h2>{label}</h2>
      <p>
        <strong>{value}</strong>
        {unit && <span>{unit}</span>}
      </p>
      {note && <small>{note}</small>}
    </article>
  );
}
