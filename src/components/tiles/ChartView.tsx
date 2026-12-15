"use client";

import { useEffect, useRef, useState } from "react";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import * as echarts from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import { chartOption, type ChartData, type ChartTheme } from "@/lib/chartOption";

echarts.use([SVGRenderer, LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent]);

const DARK = "(prefers-color-scheme: dark)";

function readTheme(): ChartTheme {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return {
    dark: matchMedia(DARK).matches,
    text: v("--color-text"), muted: v("--color-text-muted"), grid: v("--color-border"), surface: v("--color-surface"),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
}

/**
 * A chart tile's sample data drawn as boards draw it: jarvis-server's web admin ChartView, with
 * the same options (lib/chartOption.ts). This site follows the system theme, so it listens to
 * prefers-color-scheme. TilePreview's label carries the chart's summary for screen readers.
 */
export default function ChartView({ data }: { data: ChartData }) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const [theme, setTheme] = useState<ChartTheme | null>(null);
  useEffect(() => {
    const mq = matchMedia(DARK);
    const update = () => setTheme(readTheme());
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!el.current) return;
    const c = echarts.init(el.current, undefined, { renderer: "svg" });
    chart.current = c;
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(el.current);
    return () => { ro.disconnect(); c.dispose(); chart.current = null; };
  }, []);
  useEffect(() => {
    if (theme) chart.current?.setOption(chartOption(data, theme), { notMerge: true });
  }, [data, theme]);
  return (
    <div ref={el} aria-hidden className="h-40 w-full" />
  );
}
