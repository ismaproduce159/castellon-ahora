"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function SearchBar({ placeholder = "¿Qué buscas en Castellón?", defaultValue = "", className, autoFocus = false, size = "lg" }: { placeholder?: string; defaultValue?: string; className?: string; autoFocus?: boolean; size?: "md" | "lg" }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const query = q.trim();
        if (query.length >= 2) router.push(`/buscar?q=${encodeURIComponent(query)}`);
      }}
      className={cn("relative flex w-full items-center", className)}
    >
      <Search className={cn("pointer-events-none absolute left-4 text-muted-foreground", size === "lg" ? "size-5" : "size-4")} aria-hidden />
      <input
        type="search"
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label="Buscar"
        enterKeyHint="search"
        className={cn(
          "w-full rounded-full border border-border bg-card text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus:border-sea focus:ring-3 focus:ring-sea/20",
          size === "lg" ? "h-13 pr-24 pl-12 text-base" : "h-10 pr-20 pl-10 text-sm",
        )}
      />
      <button type="submit" className={cn("absolute right-1.5 rounded-full bg-primary px-4 font-medium text-primary-foreground transition hover:bg-primary/90", size === "lg" ? "h-10 text-sm" : "h-7 text-xs")}>
        Buscar
      </button>
    </form>
  );
}
