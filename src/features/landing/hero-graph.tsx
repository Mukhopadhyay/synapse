"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { NodeDot } from "@/components/node-dot";
import { graphHref, noteHref } from "@/lib/content/note-url";
import type { HeroGraphData } from "@/lib/graph/hero-graph";
import { plural } from "@/lib/graph/note-counts";
import { cn } from "@/lib/utils";

import { createHeroGraph, type HeroFocus, type HeroGraphController } from "./hero-graph-canvas";

/**
 * The hero's figure: the first field's map, which files itself a–z on first paint (server-rendered,
 * so it shows before any script), lifts into the build's layout and then floats. Pointing at a note
 * lights what it needs first; arrows walk the notes a–z. The canvas and its loop live in
 * `createHeroGraph`; this component owns the frame, the status line and the live region.
 */
export function HeroGraph({ data }: { data: HeroGraphData }) {
  const { domain, notes } = data;
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<HeroGraphController | null>(null);
  const pointerType = useRef("mouse");
  const router = useRouter();
  const [focus, setFocus] = useState<HeroFocus>({ note: null, reason: "rest" });
  const [drawn, setDrawn] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!frame.current || !canvas.current) return;
    const graph = createHeroGraph({
      frame: frame.current,
      canvas: canvas.current,
      data,
      onFocus: setFocus,
      onOpen: (note) => router.push(noteHref(data.domain.id, data.notes[note].id)),
      onDrawn: () => setDrawn(true),
      onSettled: () => setSettled(true),
    });
    controller.current = graph;
    return () => {
      graph?.destroy();
      controller.current = null;
    };
  }, [data, router]);

  const lit = focus.note === null ? null : notes[focus.note];
  const announcement = lit && (focus.reason === "key" || focus.reason === "click") ? lit.chain : "";

  return (
    <div
      ref={frame}
      tabIndex={0}
      role="application"
      aria-roledescription="map"
      aria-label={`Map of the ${plural(notes.length, `${domain.name} note`)}. Arrow keys move between notes; each note lights up what it needs first.`}
      onPointerDown={(event) => {
        pointerType.current = event.pointerType;
      }}
      onPointerMove={(event) => controller.current?.pointerMove(event.clientX, event.clientY, event.pointerType)}
      onPointerLeave={() => controller.current?.pointerLeave()}
      onClick={(event) => controller.current?.click(event.clientX, event.clientY, pointerType.current)}
      onKeyDown={(event) => {
        if (controller.current?.key(event.key)) event.preventDefault();
      }}
      onBlur={() => controller.current?.blur()}
      className={cn(
        "relative h-105 min-w-0 overflow-hidden rounded-surface split:h-[clamp(520px,calc(100svh-220px),680px)]",
        lit && focus.reason === "hover" && "cursor-pointer",
      )}
    >
      <ol
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-[33px] bottom-[43px] left-[17px] grid auto-rows-[minmax(0,22px)] motion-reduce:hidden",
          drawn && "hidden",
        )}
      >
        {notes
          .filter((note) => note.listed)
          .map((note) => (
            <li key={note.id} className="flex min-h-0 items-center gap-1.5 text-map-label leading-none whitespace-nowrap text-muted-foreground">
              <NodeDot color={domain.color} tint={note.tint} ghost={note.ghost} className="size-1.5" />
              {note.title}
            </li>
          ))}
      </ol>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />

      <p aria-hidden className="pointer-events-none absolute top-3.5 left-4 flex items-center gap-2 font-mono text-meta text-faint">
        <span className={cn("size-1.5 rounded-full transition-colors duration-instant ease-standard", lit ? "bg-signal" : "bg-faint")} />
        {domain.name.toLowerCase()} · {plural(notes.length, "note")}
      </p>

      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute right-4 bottom-3.5 left-4 flex flex-col gap-1 transition-opacity duration-quick ease-standard",
          !settled && "opacity-0",
        )}
      >
        <span className="font-mono text-meta text-faint">{lit ? noteHref(domain.id, lit.id) : graphHref(domain.id)}</span>
        <span className="text-ui-small font-normal text-muted-foreground">{lit ? lit.chain : "Point at a note to light up what it needs first"}</span>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
