import { createElement } from "react";
import dynamic from "next/dynamic";
import {
  Bell, Calendar, Car, Check, Clock, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplet, Home,
  Lightbulb, ListChecks, Mail, Moon, Music, Package, Printer, Puzzle, ShoppingCart, Sun, Thermometer, Timer, Truck,
  Utensils, WashingMachine, Wind, Zap, type LucideIcon,
} from "lucide-react";
import type { BoardTileInfo, TilePreviewData } from "@/api/pantry";
import { chartSummary, isChartData } from "@/lib/chartOption";

// ECharts loads only on listings with a chart preview.
const ChartView = dynamic(() => import("./ChartView"), { ssr: false, loading: () => <div className="h-40 w-full" /> });

/**
 * A board tile's sample data as a board draws it (jarvis-server docs/PACKAGE-TILES.md; the web
 * admin's PackageTile). Packages name MaterialCommunityIcons; this draws the nearest lucide icon.
 * shortcut: the web admin's prefix table (lib/packageTiles.ts), copied; keep the two alike.
 * Buttons are shown but never run: the listing has no node to run them on.
 */
const ICONS: [string, LucideIcon][] = [
  ["weather-sunny", Sun], ["weather-partly", CloudSun], ["weather-night", Moon], ["weather-rainy", CloudRain],
  ["weather-pouring", CloudRain], ["weather-snowy", CloudSnow], ["weather-lightning", CloudLightning], ["weather-fog", CloudFog],
  ["weather-windy", Wind], ["weather", Cloud], ["thermometer", Thermometer], ["calendar", Calendar], ["cart", ShoppingCart],
  ["basket", ShoppingCart], ["shopping", ShoppingCart], ["package", Package], ["truck", Truck], ["email", Mail], ["mail", Mail],
  ["washing-machine", WashingMachine], ["tumble-dryer", WashingMachine], ["printer", Printer], ["timer", Timer], ["clock", Clock],
  ["bell", Bell], ["check", Check], ["format-list", ListChecks], ["clipboard-list", ListChecks], ["home", Home], ["flash", Zap],
  ["lightning", Zap], ["water", Droplet], ["music", Music], ["lightbulb", Lightbulb], ["car", Car], ["food", Utensils],
  ["silverware", Utensils],
];

export function tileIcon(name: string | undefined): LucideIcon {
  if (!name) return Puzzle;
  return ICONS.find(([prefix]) => name === prefix || name.startsWith(`${prefix}-`))?.[1] ?? Puzzle;
}

function Icon({ name, size }: { name?: string; size: number }) {
  return createElement(tileIcon(name), { size, "aria-hidden": true, className: "shrink-0 text-[var(--color-text-muted)]" });
}

const muted = "text-[var(--color-text-muted)]";

export default function TilePreview({ tile, data }: { tile: BoardTileInfo; data: TilePreviewData }) {
  // A board's small tile is about 11rem square; list tiles are wide.
  const width = data.shape === "list" ? "w-full max-w-sm" : data.shape === "chart" ? "w-full max-w-xl" : "w-44";
  return (
    <div
      role="img"
      aria-label={`Preview of the ${tile.title} tile` + (isChartData(data) ? `: ${chartSummary(tile.title, data)}` : "")}
      className={`${width} flex min-h-[11rem] flex-col justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-sm`}
    >
      <Shape title={tile.title} data={data} />
      {!!data.buttons?.length && (
        <div className="flex flex-wrap gap-2">
          {data.buttons.map((b, i) => (
            <span key={i} className="rounded-md bg-[var(--color-primary)] px-2.5 py-1 text-xs font-medium text-white dark:text-[var(--color-background)]">
              {b.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Shape({ title, data }: { title: string; data: TilePreviewData }) {
  if (data.shape === "chart") {
    return (
      <div className="flex min-w-0 flex-col gap-1">
        <span className={`truncate text-sm ${muted}`}>{title}</span>
        {isChartData(data) ? <ChartView data={data} /> : <p className={muted}>No sample chart</p>}
      </div>
    );
  }
  if (data.shape === "list") {
    const rows = data.rows ?? [];
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className={`truncate text-sm ${muted}`}>{title}</span>
        {rows.length === 0 ? (
          <p className={muted}>{data.empty || "Nothing here"}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-border)]">
            {rows.map((r, i) => (
              <li key={i} className="flex min-w-0 items-center gap-2 py-1.5 first:pt-0">
                {r.icon && <Icon name={r.icon} size={16} />}
                <span className="min-w-0 flex-1 truncate text-[var(--color-text)]">{r.title}</span>
                {r.subtitle && <span className={`shrink-0 text-sm tabular-nums ${muted}`}>{r.subtitle}</span>}
              </li>
            ))}
          </ul>
        )}
        {!!data.more && <span className={`text-sm ${muted}`}>and {data.more} more</span>}
      </div>
    );
  }
  if (data.shape === "status") {
    return (
      <>
        <Icon name={data.icon} size={22} />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold text-[var(--color-text)]">{data.title || title}</span>
          <span className={`truncate text-sm ${muted}`}>{data.status}</span>
          {typeof data.progress === "number" && (
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
              <span className="block h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${Math.round(data.progress * 100)}%` }} />
            </span>
          )}
        </span>
      </>
    );
  }
  return (
    <>
      <Icon name={data.icon} size={22} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-3xl font-semibold tabular-nums text-[var(--color-text)]">{data.value}</span>
        <span className={`truncate text-sm ${muted}`}>{data.label}</span>
        {data.detail && <span className={`truncate text-xs ${muted}`}>{data.detail}</span>}
      </span>
    </>
  );
}
