"use client";

import dynamic from "next/dynamic";
import type { InteractiveMapProps } from "./InteractiveMapInner";

const InteractiveMapInner = dynamic(() => import("./InteractiveMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
      กำลังโหลดแผนที่...
    </div>
  ),
});

export function InteractiveMap(props: InteractiveMapProps) {
  return <InteractiveMapInner {...props} />;
}
