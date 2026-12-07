"use client";

import Link from "next/link";
import { useApp } from "./AppProvider";
import { GitCompare, Trash2, ArrowRight } from "lucide-react";

export function StickyCompareBar() {
  const { compareIds, clearCompare, language } = useApp();

  if (compareIds.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border border-zinc-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
            <GitCompare className="h-4 w-4" />
          </div>
          <span>
            {language === "th"
              ? `เลือกเปรียบเทียบแล้ว ${compareIds.length}/4 แห่ง`
              : `Selected ${compareIds.length}/4 to compare`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-rose-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{language === "th" ? "ล้าง" : "Clear"}</span>
          </button>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
          >
            <span>{language === "th" ? "เปรียบเทียบเลย" : "Compare Now"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
