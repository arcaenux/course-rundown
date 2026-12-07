"use client";

import { useEffect, useRef, useState } from "react";
import type { EChartsCoreOption } from "echarts/core";
import { cssVar, useTheme } from "./useTheme";
import { useNearViewport } from "./useNearViewport";

export type ChartSeries = {
  name: string;
  type?: "line" | "bar" | "scatter";
  data: [number, number][] | number[];
  smooth?: boolean;
  area?: boolean;
  dashed?: boolean;
  step?: boolean;
};

export type ChartProps = {
  /** Shown as the caption and used as the accessible name. */
  title: string;
  /** A sentence or two describing what the chart shows, for screen readers. */
  description: string;
  series: ChartSeries[];
  xLabel?: string;
  yLabel?: string;
  /** "value" for numeric x data ([x, y] pairs), "category" with `categories` for bar charts. */
  xType?: "value" | "category";
  categories?: string[];
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  /** Vertical marker lines, e.g. [{ x: 0.7, label: "0.7 V" }]. */
  markers?: { x: number; label: string }[];
  height?: number;
  /** Advanced: raw ECharts options merged on top. Lesson authors rarely need this. */
  option?: EChartsCoreOption;
};

// Loads only the parts of ECharts the site uses, the first time a chart appears.
async function loadEcharts() {
  const [core, charts, components, renderers] = await Promise.all([
    import("echarts/core"),
    import("echarts/charts"),
    import("echarts/components"),
    import("echarts/renderers"),
  ]);
  core.use([
    charts.LineChart,
    charts.BarChart,
    charts.ScatterChart,
    components.GridComponent,
    components.TooltipComponent,
    components.LegendComponent,
    components.MarkLineComponent,
    components.AriaComponent,
    renderers.SVGRenderer,
  ]);
  return core;
}

/** A responsive chart that follows the light/dark theme. Wraps Apache ECharts. */
export default function Chart(props: ChartProps) {
  const { title, description, height = 320 } = props;
  const ref = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const near = useNearViewport(ref);

  useEffect(() => {
    if (!near) return;
    let disposed = false;
    let chart: { setOption: (o: EChartsCoreOption, notMerge?: boolean) => void; resize: () => void; dispose: () => void } | null = null;
    const el = ref.current;
    if (!el) return;
    const resizeObserver = new ResizeObserver(() => chart?.resize());

    loadEcharts()
      .then((echarts) => {
        if (disposed) return;
        chart = echarts.init(el, undefined, { renderer: "svg" });
        chart.setOption(buildOption(props), true);
        resizeObserver.observe(el);
      })
      .catch(() => !disposed && setFailed(true));

    return () => {
      disposed = true;
      resizeObserver.disconnect();
      chart?.dispose();
    };
    // Props are plain data from MDX; re-render when they or the theme change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(props), theme, near]);

  return (
    <figure className="not-prose my-6 space-y-2">
      <div className="rounded-[var(--radius-md)] border border-card-border bg-card p-2 sm:p-3">
        {failed ? (
          <p className="p-4 text-sm text-secondary">The chart couldn’t load. {description}</p>
        ) : (
          <div ref={ref} role="img" aria-label={`${title}. ${description}`} style={{ height }} className="w-full" />
        )}
      </div>
      <figcaption className="text-sm text-secondary">{title}</figcaption>
    </figure>
  );
}

function buildOption(p: ChartProps): EChartsCoreOption {
  const text = cssVar("--body");
  const muted = cssVar("--secondary");
  const grid = cssVar("--card-border");
  const palette = [cssVar("--accent"), cssVar("--accent-warm"), cssVar("--success"), cssVar("--error"), cssVar("--info")];
  const axis = (name: string | undefined, type: "value" | "category", min?: number, max?: number, data?: string[]) => ({
    type,
    name,
    nameLocation: "middle" as const,
    nameGap: 30,
    nameTextStyle: { color: muted },
    min,
    max,
    data,
    axisLine: { lineStyle: { color: muted } },
    axisLabel: { color: text },
    splitLine: { lineStyle: { color: grid } },
  });
  const option: EChartsCoreOption = {
    color: palette,
    aria: { enabled: true, label: { description: `${p.title}. ${p.description}` } },
    animationDuration: 400,
    textStyle: { fontFamily: "inherit" },
    grid: { left: 56, right: 20, top: p.series.length > 1 ? 40 : 20, bottom: 50, containLabel: false },
    tooltip: { trigger: "axis", valueFormatter: (v: unknown) => (typeof v === "number" ? Number(v.toPrecision(4)).toString() : String(v)) },
    legend: p.series.length > 1 ? { top: 0, textStyle: { color: text } } : undefined,
    xAxis: axis(p.xLabel, p.xType ?? (p.categories ? "category" : "value"), p.xMin, p.xMax, p.categories),
    yAxis: axis(p.yLabel, "value", p.yMin, p.yMax),
    series: p.series.map((s, i) => ({
      name: s.name,
      type: s.type ?? "line",
      data: s.data,
      smooth: s.smooth,
      step: s.step ? "middle" : undefined,
      showSymbol: s.type === "scatter",
      areaStyle: s.area ? { opacity: 0.15 } : undefined,
      lineStyle: { width: 2.5, type: s.dashed ? "dashed" : "solid" },
      markLine:
        i === 0 && p.markers?.length
          ? {
              symbol: "none",
              label: { color: text, formatter: "{b}" },
              lineStyle: { color: muted, type: "dashed" },
              data: p.markers.map((m) => ({ xAxis: m.x, name: m.label })),
            }
          : undefined,
    })),
  };
  return p.option ? { ...option, ...p.option } : option;
}
