"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Language } from "@/lib/i18n";

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface UserLocationState {
  latitude: number;
  longitude: number;
  accuracy?: number;
  label: string;
  source: "BROWSER_GEOLOCATION" | "MANUAL" | "MAP_PIN";
  updatedAt: string;
}

interface AppContextValue {
  user: UserSession | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  location: UserLocationState | null;
  locationStatus: "idle" | "requesting" | "granted" | "denied" | "unavailable";
  locationError: string | null;
  requestBrowserLocation: () => void;
  setManualLocation: (loc: Omit<UserLocationState, "updatedAt">) => void;
  clearLocation: () => void;
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  favoriteIds: string[];
  toggleFavorite: (id: string) => Promise<void>;
  recentlyViewedIds: string[];
  recordRecentlyViewed: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [language, setLanguageState] = useState<Language>("th");
  const [theme, setThemeState] = useState<"light" | "dark">("light");
  const [location, setLocation] = useState<UserLocationState | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "requesting" | "granted" | "denied" | "unavailable">("idle");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        if (data.user) {
          const favRes = await fetch("/api/user/favorites", { cache: "no-store" });
          if (favRes.ok) {
            const favData = await favRes.json();
            setFavoriteIds((favData.favorites ?? []).map((f: { accommodationId: string }) => f.accommodationId));
          }
        } else {
          setFavoriteIds([]);
        }
      }
    } catch {
      // Ignore network error on initial load
    }
  }, []);

  useEffect(() => {
    refreshUser();
    try {
      const savedCompare = localStorage.getItem("wavyloka_compare");
      if (savedCompare) setCompareIds(JSON.parse(savedCompare));
      const savedRecent = localStorage.getItem("wavyloka_recent");
      if (savedRecent) setRecentlyViewedIds(JSON.parse(savedRecent));
      const savedLang = localStorage.getItem("wavyloka_lang") as Language | null;
      if (savedLang === "th" || savedLang === "en") setLanguageState(savedLang);
      const savedTheme = localStorage.getItem("wavyloka_theme") as "light" | "dark" | null;
      if (savedTheme === "dark") {
        setThemeState("dark");
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      const savedLoc = localStorage.getItem("wavyloka_location");
      if (savedLoc) {
        setLocation(JSON.parse(savedLoc));
        setLocationStatus("granted");
      }
    } catch {
      // Ignore storage errors
    }
  }, [refreshUser]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("wavyloka_lang", lang);
    } catch {}
  };

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setThemeState(next);
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("wavyloka_theme", next);
    } catch {}
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setFavoriteIds([]);
  };

  const setManualLocation = (loc: Omit<UserLocationState, "updatedAt">) => {
    const next: UserLocationState = { ...loc, updatedAt: new Date().toISOString() };
    setLocation(next);
    setLocationStatus("granted");
    setLocationError(null);
    try {
      localStorage.setItem("wavyloka_location", JSON.stringify(next));
    } catch {}
    if (user) {
      fetch("/api/user/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      }).catch(() => {});
    }
  };

  const requestBrowserLocation = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLocationStatus("unavailable");
      setLocationError("เบราว์เซอร์ของคุณไม่รองรับ Geolocation กรุณาค้นหาตำแหน่งด้วยตนเอง");
      return;
    }
    setLocationStatus("requesting");
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setManualLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          label: "ตำแหน่งปัจจุบันของคุณ",
          source: "BROWSER_GEOLOCATION",
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocationStatus("denied");
          setLocationError("คุณไม่ได้อนุญาตเข้าถึงตำแหน่ง สามารถค้นหาพื้นที่ด้วยตนเองหรือปักหมุดบนแผนที่ได้");
        } else {
          setLocationStatus("unavailable");
          setLocationError("ไม่สามารถอ่านสัญญาณ GPS ได้ในขณะนี้ กรุณาเลือกตำแหน่งด้วยตนเอง");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const clearLocation = () => {
    setLocation(null);
    setLocationStatus("idle");
    setLocationError(null);
    try {
      localStorage.removeItem("wavyloka_location");
    } catch {}
    if (user) {
      fetch("/api/user/location", { method: "DELETE" }).catch(() => {});
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? [...prev.slice(1), id] : [...prev, id];
      try {
        localStorage.setItem("wavyloka_compare", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearCompare = () => {
    setCompareIds([]);
    try {
      localStorage.removeItem("wavyloka_compare");
    } catch {}
  };

  const recordRecentlyViewed = useCallback((id: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 6);
      try {
        localStorage.setItem("wavyloka_recent", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleFavorite = async (id: string) => {
    if (!user) {
      window.location.href = "/auth/login";
      return;
    }
    const isFav = favoriteIds.includes(id);
    if (isFav) {
      setFavoriteIds((prev) => prev.filter((x) => x !== id));
      await fetch(`/api/user/favorites?accommodationId=${encodeURIComponent(id)}`, { method: "DELETE" });
    } else {
      setFavoriteIds((prev) => [...prev, id]);
      await fetch("/api/user/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accommodationId: id }),
      });
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        refreshUser,
        logout,
        language,
        setLanguage,
        theme,
        toggleTheme,
        location,
        locationStatus,
        locationError,
        requestBrowserLocation,
        setManualLocation,
        clearLocation,
        compareIds,
        toggleCompare,
        clearCompare,
        favoriteIds,
        toggleFavorite,
        recentlyViewedIds,
        recordRecentlyViewed,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
