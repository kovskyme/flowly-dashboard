import { useState, useMemo, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// ─── Design tokens ────────────────────────────────────────────────
const tokens = {
  colors: {
    bg: "#F8F9FB",
    surface: "#FFFFFF",
    border: "#E8ECF0",
    borderHover: "#C8D0DA",
    text: {
      primary: "#111827",
      secondary: "#6B7280",
      tertiary: "#9CA3AF",
    },
    accent: "#6366F1",
    accentLight: "#EEF2FF",
    accentMid: "#818CF8",
    green: { text: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
    red: { text: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
    kpi: {
      activeUsers: { accent: "#6366F1", light: "#EEF2FF", chart: "#818CF8" },
      revenue:     { accent: "#0EA5E9", light: "#F0F9FF", chart: "#38BDF8" },
      conversion:  { accent: "#8B5CF6", light: "#F5F3FF", chart: "#A78BFA" },
      churn:       { accent: "#F59E0B", light: "#FFFBEB", chart: "#FCD34D" },
    },
  },
  shadow: {
    card: "0 1px 3px rgba(17,24,39,0.06), 0 1px 2px rgba(17,24,39,0.04)",
    cardHover: "0 4px 12px rgba(17,24,39,0.10), 0 2px 4px rgba(17,24,39,0.06)",
    cardActive: "0 0 0 2px #6366F1, 0 4px 12px rgba(99,102,241,0.15)",
  },
};

// ─── Mock data generators ─────────────────────────────────────────
const seed = (n) => Math.sin(n * 127.1 + 311.7) * 0.5 + 0.5; // deterministic "random"

function generateData(days) {
  const now = new Date(2026, 4, 31); // May 31 2026
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (days - 1 - i));
    const label =
      days <= 7
        ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

    const base = seed(i);
    const trend = i / days;
    return {
      date: label,
      activeUsers: Math.round(9000 + base * 6000 + trend * 3000),
      revenue: Math.round((18000 + base * 12000 + trend * 5000) / 100) * 100,
      conversion: parseFloat((2.4 + base * 1.8 + trend * 0.4).toFixed(2)),
      churn: parseFloat((1.6 + base * 1.2 - trend * 0.3).toFixed(2)),
    };
  });
}

const RANGE_OPTIONS = [
  { label: "Last 7 days", value: 7 },
  { label: "Last 30 days", value: 30 },
  { label: "Last 90 days", value: 90 },
];

const KPI_CONFIG = [
  {
    id: "activeUsers",
    label: "Active Users",
    value: "12,847",
    change: "+8.2%",
    positive: true,
    dataKey: "activeUsers",
    format: (v) => v.toLocaleString(),
    yLabel: "Users",
  },
  {
    id: "revenue",
    label: "Revenue",
    value: "$48.2K",
    change: "+12.5%",
    positive: true,
    dataKey: "revenue",
    format: (v) => `$${(v / 1000).toFixed(1)}K`,
    yLabel: "Revenue ($)",
  },
  {
    id: "conversion",
    label: "Conversion",
    value: "3.2%",
    change: "-0.4%",
    positive: false,
    dataKey: "conversion",
    format: (v) => `${v.toFixed(2)}%`,
    yLabel: "Rate (%)",
  },
  {
    id: "churn",
    label: "Churn",
    value: "2.1%",
    change: "+0.3%",
    positive: false,
    dataKey: "churn",
    format: (v) => `${v.toFixed(2)}%`,
    yLabel: "Rate (%)",
  },
];

const TOP_PAGES = [
  { page: "/dashboard", views: "48,291", bounce: "24.1%", avgTime: "4m 32s" },
  { page: "/onboarding", views: "31,847", bounce: "18.7%", avgTime: "6m 15s" },
  { page: "/settings/billing", views: "22,103", bounce: "31.2%", avgTime: "3m 08s" },
  { page: "/reports/weekly", views: "17,560", bounce: "22.9%", avgTime: "5m 44s" },
  { page: "/integrations", views: "12,984", bounce: "27.4%", avgTime: "2m 51s" },
];

// ─── Custom tooltip ───────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, activeKPI }) => {
  if (!active || !payload?.length) return null;
  const kpi = KPI_CONFIG.find((k) => k.id === activeKPI);
  const val = payload[0]?.value;
  return (
    <div
      style={{
        background: tokens.colors.surface,
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: 10,
        padding: "10px 14px",
        boxShadow: tokens.shadow.cardHover,
        fontFamily: "Inter, sans-serif",
        minWidth: 140,
      }}
    >
      <p style={{ fontSize: 12, color: tokens.colors.text.secondary, marginBottom: 4 }}>{label}</p>
      <p style={{ fontSize: 15, fontWeight: 600, color: tokens.colors.kpi[activeKPI].accent }}>
        {kpi?.format(val)}
      </p>
      <p style={{ fontSize: 11, color: tokens.colors.text.tertiary, marginTop: 2 }}>{kpi?.label}</p>
    </div>
  );
};

// ─── KPI Card ─────────────────────────────────────────────────────
const KPICard = ({ kpi, isActive, onClick }) => {
  const color = tokens.colors.kpi[kpi.id];
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        flex: 1,
        background: isActive ? color.light : tokens.colors.surface,
        border: `1.5px solid ${isActive ? color.accent : hovered ? tokens.colors.borderHover : tokens.colors.border}`,
        borderRadius: 12,
        padding: "20px 24px",
        textAlign: "left",
        cursor: "pointer",
        boxShadow: isActive
          ? `0 0 0 3px ${color.accent}22, ${tokens.shadow.cardHover}`
          : hovered
          ? tokens.shadow.cardHover
          : tokens.shadow.card,
        transform: isActive ? "translateY(-2px)" : hovered ? "translateY(-1px)" : "translateY(0)",
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        position: "relative",
        overflow: "hidden",
        fontFamily: "Inter, sans-serif",
      }}
    >
      {isActive && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${color.accent}, ${color.chart})`,
            borderRadius: "12px 12px 0 0",
          }}
        />
      )}
      <p
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: isActive ? color.accent : tokens.colors.text.secondary,
          marginBottom: 12,
          transition: "color 0.2s",
        }}
      >
        {kpi.label}
      </p>
      <p
        style={{
          fontSize: 26,
          fontWeight: 700,
          color: tokens.colors.text.primary,
          letterSpacing: "-0.02em",
          lineHeight: 1,
          marginBottom: 10,
        }}
      >
        {kpi.value}
      </p>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontSize: 12,
          fontWeight: 600,
          color: kpi.positive ? tokens.colors.green.text : tokens.colors.red.text,
          background: kpi.positive ? tokens.colors.green.bg : tokens.colors.red.bg,
          border: `1px solid ${kpi.positive ? tokens.colors.green.border : tokens.colors.red.border}`,
          borderRadius: 6,
          padding: "2px 8px",
        }}
      >
        {kpi.positive ? "▲" : "▼"} {kpi.change} vs prev period
      </span>
    </button>
  );
};

// ─── Main component ───────────────────────────────────────────────
export default function FlowlyDashboard() {
  const [range, setRange] = useState(30);
  const [activeKPI, setActiveKPI] = useState("activeUsers");
  const [animating, setAnimating] = useState(false);
  const [chartOpacity, setChartOpacity] = useState(1);

  const data = useMemo(() => generateData(range), [range]);

  const handleKPIClick = (id) => {
    if (id === activeKPI) return;
    setChartOpacity(0);
    setTimeout(() => {
      setActiveKPI(id);
      setChartOpacity(1);
    }, 200);
  };

  const handleRangeChange = (val) => {
    setChartOpacity(0);
    setTimeout(() => {
      setRange(val);
      setChartOpacity(1);
    }, 200);
  };

  const activeColor = tokens.colors.kpi[activeKPI];
  const activeConfig = KPI_CONFIG.find((k) => k.id === activeKPI);

  // Tick count for X axis based on range
  const tickCount = range === 7 ? 7 : range === 30 ? 6 : 9;

  const xTicks = useMemo(() => {
    if (!data.length) return [];
    const step = Math.floor(data.length / (tickCount - 1));
    return Array.from({ length: tickCount }, (_, i) =>
      i === tickCount - 1 ? data[data.length - 1].date : data[i * step].date
    );
  }, [data, tickCount]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: tokens.colors.bg,
        fontFamily: "'Inter', -apple-system, sans-serif",
        padding: "0 0 48px",
      }}
    >
      {/* Google Font import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button:focus-visible { outline: 2px solid #6366F1; outline-offset: 2px; }
        button { border: none; background: none; }
        .table-row:hover { background: #F3F4F6 !important; }
      `}</style>

      {/* ── Header ── */}
      <header
        style={{
          background: tokens.colors.surface,
          borderBottom: `1px solid ${tokens.colors.border}`,
          padding: "0 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 64,
          position: "sticky",
          top: 0,
          zIndex: 10,
          backdropFilter: "blur(12px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "linear-gradient(135deg, #6366F1 0%, #818CF8 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(99,102,241,0.35)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 11 L6 7 L9 10 L14 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontSize: 17, fontWeight: 700, color: tokens.colors.text.primary, letterSpacing: "-0.02em" }}>
            Flowly
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: tokens.colors.accent,
              background: tokens.colors.accentLight,
              padding: "2px 8px",
              borderRadius: 99,
              marginLeft: 4,
            }}
          >
            Analytics
          </span>
        </div>

        {/* Date range selector */}
        <div
          style={{
            display: "flex",
            background: tokens.colors.bg,
            border: `1px solid ${tokens.colors.border}`,
            borderRadius: 10,
            padding: 3,
            gap: 2,
          }}
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleRangeChange(opt.value)}
              style={{
                padding: "6px 14px",
                borderRadius: 7,
                fontSize: 13,
                fontWeight: range === opt.value ? 600 : 400,
                color: range === opt.value ? tokens.colors.text.primary : tokens.colors.text.secondary,
                background: range === opt.value ? tokens.colors.surface : "transparent",
                boxShadow: range === opt.value ? tokens.shadow.card : "none",
                cursor: "pointer",
                transition: "all 0.15s ease",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 40px 0" }}>
        {/* ── Page title ── */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: tokens.colors.text.primary, letterSpacing: "-0.02em" }}>
            Product Overview
          </h1>
          <p style={{ fontSize: 13, color: tokens.colors.text.secondary, marginTop: 4 }}>
            Click any metric to explore it on the chart
          </p>
        </div>

        {/* ── KPI cards ── */}
        <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
          {KPI_CONFIG.map((kpi, i) => (
            <KPICard
              key={kpi.id}
              kpi={kpi}
              isActive={activeKPI === kpi.id}
              onClick={() => handleKPIClick(kpi.id)}
            />
          ))}
        </div>

        {/* ── Chart card ── */}
        <div
          style={{
            background: tokens.colors.surface,
            border: `1px solid ${tokens.colors.border}`,
            borderRadius: 16,
            padding: "24px 24px 16px",
            marginBottom: 24,
            boxShadow: tokens.shadow.card,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              marginBottom: 24,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: activeColor.accent,
                    boxShadow: `0 0 0 3px ${activeColor.accent}22`,
                  }}
                />
                <h2 style={{ fontSize: 15, fontWeight: 600, color: tokens.colors.text.primary }}>
                  {activeConfig?.label} over time
                </h2>
              </div>
              <p style={{ fontSize: 12, color: tokens.colors.text.secondary, marginTop: 4, marginLeft: 16 }}>
                {range}-day trend · {activeConfig?.yLabel}
              </p>
            </div>
          </div>

          <div
            style={{
              opacity: chartOpacity,
              transition: "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              height: 260,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={activeColor.accent} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={activeColor.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={tokens.colors.border}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  ticks={xTicks}
                  tick={{ fontSize: 11, fill: tokens.colors.text.tertiary, fontFamily: "Inter" }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: tokens.colors.text.tertiary, fontFamily: "Inter" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={activeConfig?.format}
                  width={64}
                />
                <Tooltip
                  content={<CustomTooltip activeKPI={activeKPI} />}
                  cursor={{ stroke: activeColor.accent, strokeWidth: 1, strokeDasharray: "4 2" }}
                />
                <Area
                  type="monotone"
                  dataKey={activeKPI}
                  stroke={activeColor.accent}
                  strokeWidth={2.5}
                  fill="url(#areaGradient)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: activeColor.accent,
                    stroke: tokens.colors.surface,
                    strokeWidth: 2,
                  }}
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Top pages table ── */}
        <div
          style={{
            background: tokens.colors.surface,
            border: `1px solid ${tokens.colors.border}`,
            borderRadius: 16,
            overflow: "hidden",
            boxShadow: tokens.shadow.card,
          }}
        >
          <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${tokens.colors.border}` }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, color: tokens.colors.text.primary }}>
              Top Pages by Views
            </h2>
            <p style={{ fontSize: 12, color: tokens.colors.text.secondary, marginTop: 3 }}>
              Last {range} days · All traffic sources
            </p>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: tokens.colors.bg }}>
                {["#", "Page", "Views", "Bounce Rate", "Avg. Time"].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 24px",
                      fontSize: 11,
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      color: tokens.colors.text.tertiary,
                      textAlign: i > 1 ? "right" : "left",
                      borderBottom: `1px solid ${tokens.colors.border}`,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TOP_PAGES.map((row, i) => (
                <tr
                  key={row.page}
                  className="table-row"
                  style={{
                    borderBottom: i < TOP_PAGES.length - 1 ? `1px solid ${tokens.colors.border}` : "none",
                    transition: "background 0.15s",
                    cursor: "default",
                  }}
                >
                  <td style={{ padding: "14px 24px", width: 48 }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: i === 0 ? tokens.colors.accentLight : tokens.colors.bg,
                        fontSize: 11,
                        fontWeight: 700,
                        color: i === 0 ? tokens.colors.accent : tokens.colors.text.tertiary,
                      }}
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td style={{ padding: "14px 24px" }}>
                    <code
                      style={{
                        fontSize: 13,
                        fontFamily: "'SF Mono', 'Fira Code', monospace",
                        color: tokens.colors.text.primary,
                        background: tokens.colors.bg,
                        padding: "2px 8px",
                        borderRadius: 5,
                        border: `1px solid ${tokens.colors.border}`,
                      }}
                    >
                      {row.page}
                    </code>
                  </td>
                  <td style={{ padding: "14px 24px", fontSize: 13, fontWeight: 600, color: tokens.colors.text.primary, textAlign: "right" }}>
                    {row.views}
                  </td>
                  <td style={{ padding: "14px 24px", textAlign: "right" }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: parseFloat(row.bounce) > 28
                          ? tokens.colors.red.text
                          : tokens.colors.text.secondary,
                      }}
                    >
                      {row.bounce}
                    </span>
                  </td>
                  <td style={{ padding: "14px 24px", fontSize: 13, color: tokens.colors.text.secondary, textAlign: "right" }}>
                    {row.avgTime}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
