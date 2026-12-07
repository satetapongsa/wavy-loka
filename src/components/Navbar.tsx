"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useApp } from "./AppProvider";
import { UI_TEXT } from "@/lib/i18n";
import {
  Building2,
  ChevronDown,
  Compass,
  GitCompare,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Navigation,
  PlusCircle,
  Search,
  ShieldCheck,
  Sun,
  TrainFront,
  User,
  X,
} from "lucide-react";

export function Navbar() {
  const { user, logout, language, setLanguage, theme, toggleTheme, compareIds, favoriteIds, location } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [transitOpen, setTransitOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const t = UI_TEXT[language];

  const isAdmin = user && ["ADMIN", "EDITOR", "MODERATOR", "SUPPORT"].includes(user.role);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setTransitOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-white shadow-xs">
            <Compass className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              WAVYLOKA
            </span>
            <span className="hidden sm:block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              Find Your Stay. Find Your Way.
            </span>
          </div>
        </Link>

        {/* Minimal, Well-Spaced Corporate Navigation (4 Items) */}
        <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <Link
            href="/search"
            className="flex items-center gap-2 py-2 transition hover:text-orange-600 dark:hover:text-orange-400"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span>{t.navSearch}</span>
          </Link>

          {/* Grouped Location & Transit Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setTransitOpen(!transitOpen)}
              className="flex items-center gap-2 py-2 transition hover:text-orange-600 dark:hover:text-orange-400"
            >
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{language === "th" ? "แผนที่และการเดินทาง" : "Maps & Transit"}</span>
              {location && <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${transitOpen ? "rotate-180" : ""}`} />
            </button>

            {transitOpen && (
              <div className="absolute left-0 top-full mt-2 w-60 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
                <Link
                  href="/nearby"
                  onClick={() => setTransitOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-orange-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <MapPin className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <p className="font-semibold">{t.navNearby}</p>
                    <p className="text-[11px] text-zinc-400">
                      {language === "th" ? "ค้นหาตามพิกัด GPS ปัจจุบัน" : "Search around your GPS"}
                    </p>
                  </div>
                </Link>
                <Link
                  href="/transit"
                  onClick={() => setTransitOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-orange-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <TrainFront className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <p className="font-semibold">{t.navTransit}</p>
                    <p className="text-[11px] text-zinc-400">BTS / MRT / ARL / SRT</p>
                  </div>
                </Link>
                <Link
                  href="/routes"
                  onClick={() => setTransitOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-orange-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <Navigation className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <p className="font-semibold">{t.navRoutes}</p>
                    <p className="text-[11px] text-zinc-400">
                      {language === "th" ? "คำนวณเส้นทางและเวลาเดินทาง" : "Multimodal route planner"}
                    </p>
                  </div>
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/compare"
            className="flex items-center gap-2 py-2 transition hover:text-orange-600 dark:hover:text-orange-400"
          >
            <GitCompare className="h-4 w-4 shrink-0" />
            <span>{t.navCompare}</span>
            {compareIds.length > 0 && (
              <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {compareIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/owner"
            className="flex items-center gap-2 py-2 transition hover:text-orange-600 dark:hover:text-orange-400"
          >
            <Building2 className="h-4 w-4 shrink-0" />
            <span>{language === "th" ? "สำหรับผู้ประกอบการ" : "For Owners"}</span>
          </Link>
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2.5">
          {/* Theme & Language Group */}
          <div className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 hover:bg-white hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-700"
              title={theme === "light" ? t.darkMode : t.lightMode}
              aria-label="Toggle Theme"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-orange-400" />}
            </button>
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" />
            <button
              type="button"
              onClick={() => setLanguage(language === "th" ? "en" : "th")}
              className="px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-orange-600 dark:text-zinc-200 dark:hover:text-orange-400"
              title="Switch Language"
            >
              {language === "th" ? "TH" : "EN"}
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/wishlist"
                className="relative hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                title="Wishlist"
              >
                <Heart className="h-4 w-4" />
                {favoriteIds.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-[10px] font-bold text-white">
                    {favoriteIds.length}
                  </span>
                )}
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="hidden md:flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-orange-600 dark:hover:bg-orange-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Admin</span>
                </Link>
              )}
              <Link
                href="/profile"
                className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <User className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                <span className="max-w-[90px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
                title="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/auth/login"
                className="rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {t.signIn}
              </Link>
              <Link
                href="/auth/register"
                className="rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-orange-700"
              >
                {t.register}
              </Link>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-200"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 lg:hidden space-y-1.5 text-sm font-medium dark:border-zinc-800 dark:bg-zinc-900">
          <Link href="/search" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <Search className="h-4 w-4 text-orange-600" />
            <span>{t.navSearch}</span>
          </Link>
          <Link href="/nearby" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <MapPin className="h-4 w-4 text-orange-600" />
            <span>{t.navNearby}</span>
          </Link>
          <Link href="/transit" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <TrainFront className="h-4 w-4 text-orange-600" />
            <span>{t.navTransit}</span>
          </Link>
          <Link href="/routes" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <Navigation className="h-4 w-4 text-orange-600" />
            <span>{t.navRoutes}</span>
          </Link>
          <Link href="/compare" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <GitCompare className="h-4 w-4 text-orange-600" />
            <span>{t.navCompare} ({compareIds.length})</span>
          </Link>
          <Link href="/owner/create" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <PlusCircle className="h-4 w-4 text-orange-600" />
            <span>{t.navListProperty}</span>
          </Link>
          {!user && (
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="rounded-lg border border-zinc-200 py-2 text-center text-xs font-semibold dark:border-zinc-700">
                {t.signIn}
              </Link>
              <Link href="/auth/register" onClick={() => setMobileOpen(false)} className="rounded-lg bg-orange-600 py-2 text-center text-xs font-semibold text-white">
                {t.register}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
