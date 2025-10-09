"use client";
import { useEffect, useState } from "react";

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  function show(message: string, ms = 1800) {
    setMsg(message);
    window.setTimeout(() => setMsg(null), ms);
  }
  return { msg, show };
}

export function ToastHost({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed left-1/2 bottom-6 -translate-x-1/2 z-[60]">
      <div className="rounded-xl border bg-white/95 px-4 py-2 text-sm shadow">
        {message}
      </div>
    </div>
  );
}
