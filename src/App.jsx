import { useState, useEffect, useRef } from "react";
import { useQuery, QueryClient, QueryClientProvider } from "@tanstack/react-query";

// ─── Design Tokens ────────────────────────────────────────────────────────────
const tokens = {
  colors: {
    bg: "var(--color-bg)",
    surface: "var(--color-surface)",
    surfaceAlt: "var(--color-surface-alt)",
    accent: "var(--color-accent)",
    accentSoft: "var(--color-accent-soft)",
    text: "var(--color-text)",
    textMuted: "var(--color-text-muted)",
    textFaint: "var(--color-text-faint)",
    border: "var(--color-border)",
    danger: "var(--color-danger)",
    warn: "var(--color-warn)",
    ok: "var(--color-ok)",
  },
  font: {
    display: "'Syne', sans-serif",
    body: "'DM Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
  },
};

// ─── QueryClient ──────────────────────────────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      retry: 2,
    },
  },
});

// ─── Data Fetching (JSONPlaceholder + DummyJSON) ──────────────────────────────
async function fetchClusterData() {
  const [usersRes, productsRes] = await Promise.all([
    fetch("https://jsonplaceholder.typicode.com/users"),
    fetch("https://dummyjson.com/products?limit=20&select=title,price,stock,rating,category"),
  ]);
  const users = await usersRes.json();
  const { products } = await productsRes.json();

  // Map API data → cluster metrics
  const clusterNames = ["Nexus-Alpha", "Helix-Beta", "Orion-Gamma", "Void-Delta"];
  const categories = ["compute", "memory", "storage", "network"];

  return clusterNames.map((name, i) => {
    const slice = products.slice(i * 5, i * 5 + 5);
    const userGroup = users.slice(i * 2, i * 2 + 3);
    const cpu = Math.round(slice.reduce((s, p) => s + p.price, 0) * 0.42);
    const ram = Math.round(slice.reduce((s, p) => s + p.price, 0) * 0.28);
    const storage = Math.round(slice.reduce((s, p) => s + p.price, 0) * 0.08);
    const network = Math.round(slice.reduce((s, p) => s + p.price, 0) * 0.07);
    const gpu = i % 2 === 0 ? Math.round(slice.reduce((s, p) => s + p.price, 0) * 0.15) : 0;
    const efficiency = Math.round(slice.reduce((s, p) => s + p.rating, 0) / slice.length * 20);
    const total = cpu + ram + storage + network + gpu;
    const utilization = Math.round(slice.reduce((s, p) => s + p.stock, 0) / 5) % 100;
    const members = userGroup.map((u) => u.name.split(" ")[0]);
    const status = utilization > 60 ? "critical" : utilization > 40 ? "warning" : "healthy";
    return { id: i, name, cpu, ram, storage, network, gpu, efficiency, total, utilization, members, status, category: categories[i] };
  });
}

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useCountUp(target, duration = 1200, started = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!started || target === 0) return;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, started]);
  return count;
}

function useInView(threshold = 0.1) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, inView];
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    healthy: { label: "Healthy", color: "var(--color-ok)" },
    warning: { label: "Warning", color: "var(--color-warn)" },
    critical: { label: "Critical", color: "var(--color-danger)" },
  };
  const { label, color } = map[status] || map.healthy;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        fontSize: "10px",
        fontFamily: tokens.font.mono,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color,
        border: `1px solid ${color}33`,
        borderRadius: "4px",
        padding: "2px 7px",
        background: `${color}10`,
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, display: "inline-block", animation: status === "critical" ? "pulse 1.2s ease-in-out infinite" : "none" }} />
      {label}
    </span>
  );
}

function MetricBar({ label, value, max, color }) {
  const [ref, inView] = useInView();
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div ref={ref} style={{ marginBottom: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
        <span style={{ fontSize: "11px", color: tokens.colors.textMuted, fontFamily: tokens.font.mono }}>{label}</span>
        <span style={{ fontSize: "11px", color: tokens.colors.text, fontFamily: tokens.font.mono }}>${value.toLocaleString()}</span>
      </div>
      <div style={{ height: "3px", background: "var(--color-border)", borderRadius: "99px", overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: inView ? `${pct}%` : "0%",
            background: color,
            borderRadius: "99px",
            transition: "width 1s cubic-bezier(0.16,1,0.3,1)",
          }}
        />
      </div>
    </div>
  );
}

function ClusterCard({ cluster, rank, inView, delay }) {
  const total = useCountUp(cluster.total, 1200, inView);
  const colorMap = ["#6EE7B7", "#60A5FA", "#F9A8D4", "#FCD34D"];
  const accent = colorMap[rank % colorMap.length];

  return (
    <article
      role="region"
      aria-label={`Cluster ${cluster.name}`}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "16px",
        padding: "24px",
        position: "relative",
        overflow: "hidden",
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : "translateY(32px)",
        transition: `opacity 0.6s ease ${delay}ms, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
        cursor: "default",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = accent + "66";
        e.currentTarget.style.boxShadow = `0 12px 40px ${accent}20`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "var(--color-border)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {/* Rank watermark */}
      <div style={{
        position: "absolute", top: 16, right: 20,
        fontSize: "64px", fontFamily: tokens.font.display,
        fontWeight: 800, color: accent + "0D", lineHeight: 1, userSelect: "none",
        pointerEvents: "none",
      }}>
        {String(rank + 1).padStart(2, "0")}
      </div>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "20px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: accent, display: "inline-block" }} />
            <span style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: tokens.colors.textFaint, textTransform: "uppercase", letterSpacing: "0.1em" }}>
              {cluster.category}
            </span>
          </div>
          <h2 style={{ fontSize: "18px", fontFamily: tokens.font.display, fontWeight: 700, color: tokens.colors.text, margin: 0 }}>
            {cluster.name}
          </h2>
        </div>
        <StatusBadge status={cluster.status} />
      </div>

      {/* Total cost */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted, marginBottom: "2px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
          30-Day Cost
        </div>
        <div style={{ fontSize: "36px", fontFamily: tokens.font.display, fontWeight: 800, color: tokens.colors.text, lineHeight: 1 }}>
          ${total.toLocaleString()}
        </div>
      </div>

      {/* Utilization ring */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
        <MiniRing value={cluster.utilization} color={accent} inView={inView} />
        <div>
          <div style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted, textTransform: "uppercase", letterSpacing: "0.08em" }}>Utilization</div>
          <div style={{ fontSize: "20px", fontFamily: tokens.font.display, fontWeight: 700, color: tokens.colors.text }}>{cluster.utilization}%</div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <div style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted, textTransform: "uppercase", letterSpacing: "0.08em" }}>Efficiency</div>
          <div style={{ fontSize: "20px", fontFamily: tokens.font.display, fontWeight: 700, color: accent }}>{cluster.efficiency}%</div>
        </div>
      </div>

      {/* Metric bars */}
      <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "16px" }}>
        <MetricBar label="CPU" value={cluster.cpu} max={cluster.total} color={accent} />
        <MetricBar label="RAM" value={cluster.ram} max={cluster.total} color={accent + "CC"} />
        <MetricBar label="Storage" value={cluster.storage} max={cluster.total} color={accent + "88"} />
        {cluster.gpu > 0 && <MetricBar label="GPU" value={cluster.gpu} max={cluster.total} color={accent + "55"} />}
        <MetricBar label="Network" value={cluster.network} max={cluster.total} color={accent + "44"} />
      </div>

      {/* Members */}
      <div style={{ marginTop: "16px", display: "flex", alignItems: "center", gap: "6px" }}>
        {cluster.members.map((m, i) => (
          <div key={i} title={m} style={{
            width: 26, height: 26, borderRadius: "50%",
            background: `hsl(${(i * 137 + rank * 50) % 360} 60% 65%)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "9px", fontWeight: 700, color: "#fff",
            border: "2px solid var(--color-surface)",
            marginLeft: i > 0 ? "-8px" : 0,
            zIndex: cluster.members.length - i,
            position: "relative",
          }}>
            {m[0]}
          </div>
        ))}
        <span style={{ fontSize: "11px", color: tokens.colors.textFaint, marginLeft: "8px", fontFamily: tokens.font.mono }}>
          {cluster.members.join(", ")}
        </span>
      </div>
    </article>
  );
}

function MiniRing({ value, color, inView }) {
  const r = 22, cx = 28, cy = 28;
  const circ = 2 * Math.PI * r;
  const dash = inView ? (value / 100) * circ : 0;
  return (
    <svg width={56} height={56} role="img" aria-label={`Utilization ${value}%`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--color-border)" strokeWidth={4} />
      <circle
        cx={cx} cy={cy} r={r} fill="none"
        stroke={color} strokeWidth={4}
        strokeDasharray={`${dash} ${circ}`}
        strokeDashoffset={circ * 0.25}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 1.2s cubic-bezier(0.16,1,0.3,1)" }}
      />
    </svg>
  );
}

function SummaryBar({ clusters, inView }) {
  const grand = clusters.reduce((s, c) => s + c.total, 0);
  const grandCount = useCountUp(grand, 1500, inView);
  const colorMap = ["#6EE7B7", "#60A5FA", "#F9A8D4", "#FCD34D"];

  return (
    <div style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "16px",
      padding: "24px 28px",
      display: "flex",
      alignItems: "center",
      gap: "32px",
      flexWrap: "wrap",
      opacity: inView ? 1 : 0,
      transform: inView ? "translateY(0)" : "translateY(20px)",
      transition: "opacity 0.5s ease 0.1s, transform 0.5s ease 0.1s",
    }}>
      <div>
        <div style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "2px" }}>Total Spend</div>
        <div style={{ fontSize: "28px", fontFamily: tokens.font.display, fontWeight: 800, color: tokens.colors.text }}>
          ${grandCount.toLocaleString()}
        </div>
      </div>
      <div style={{ flex: 1, minWidth: "200px" }}>
        <div style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>Distribution</div>
        <div style={{ display: "flex", height: "8px", borderRadius: "99px", overflow: "hidden", gap: "2px" }}>
          {clusters.map((c, i) => (
            <div
              key={c.id}
              style={{
                flex: c.total,
                background: colorMap[i],
                borderRadius: "99px",
                transition: `flex 1s ease ${i * 100}ms`,
              }}
              title={`${c.name}: $${c.total.toLocaleString()}`}
            />
          ))}
        </div>
        <div style={{ display: "flex", gap: "16px", marginTop: "8px" }}>
          {clusters.map((c, i) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <span style={{ width: 8, height: 8, borderRadius: "2px", background: colorMap[i], display: "inline-block" }} />
              <span style={{ fontSize: "10px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted }}>{c.name.split("-")[0]}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: "24px" }}>
        {[
          { label: "Clusters", value: clusters.length },
          { label: "Avg Eff.", value: Math.round(clusters.reduce((s, c) => s + c.efficiency, 0) / clusters.length) + "%" },
          { label: "Healthy", value: clusters.filter((c) => c.status === "healthy").length },
        ].map(({ label, value }) => (
          <div key={label} style={{ textAlign: "center" }}>
            <div style={{ fontSize: "22px", fontFamily: tokens.font.display, fontWeight: 700, color: tokens.colors.text }}>{value}</div>
            <div style={{ fontSize: "10px", fontFamily: tokens.font.mono, color: tokens.colors.textMuted, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "16px",
      padding: "24px",
      animation: "shimmer 1.5s ease-in-out infinite",
    }}>
      {[60, 40, 80, 50, 90, 70].map((w, i) => (
        <div key={i} style={{
          height: i === 0 ? 20 : 12,
          width: `${w}%`,
          background: "var(--color-surface-alt)",
          borderRadius: "6px",
          marginBottom: "14px",
        }} />
      ))}
    </div>
  );
}

function ThemeToggle({ dark, onToggle }) {
  return (
    <button
      onClick={onToggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "8px",
        padding: "8px 12px",
        cursor: "pointer",
        color: tokens.colors.text,
        fontFamily: tokens.font.mono,
        fontSize: "11px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        transition: "all 0.2s ease",
      }}
    >
      {dark ? "☀ Light" : "◑ Dark"}
    </button>
  );
}

// ─── Main Dashboard ────────────────────────────────────────────────────────────
function Dashboard() {
  const [dark, setDark] = useState(true);
  const [filter, setFilter] = useState("all");
  const [ref, inView] = useInView(0.05);

  const { data: clusters, isLoading, isError, refetch } = useQuery({
    queryKey: ["clusters"],
    queryFn: fetchClusterData,
  });

  const statusOptions = ["all", "healthy", "warning", "critical"];
  const filtered = clusters
    ? filter === "all" ? clusters : clusters.filter((c) => c.status === filter)
    : [];

  const theme = {
    "--color-bg": dark ? "#0A0C0F" : "#F4F5F7",
    "--color-surface": dark ? "#111318" : "#FFFFFF",
    "--color-surface-alt": dark ? "#1A1D24" : "#F0F1F3",
    "--color-accent": dark ? "#6EE7B7" : "#059669",
    "--color-accent-soft": dark ? "#6EE7B720" : "#05966910",
    "--color-text": dark ? "#ECEDEF" : "#0F1114",
    "--color-text-muted": dark ? "#7A7F8C" : "#5A6070",
    "--color-text-faint": dark ? "#3A3F4A" : "#A0A8B5",
    "--color-border": dark ? "#1E2230" : "#E0E3EA",
    "--color-danger": "#F87171",
    "--color-warn": "#FBBF24",
    "--color-ok": "#34D399",
  };

  return (
    <div style={{ ...theme, background: "var(--color-bg)", minHeight: "100vh", transition: "all 0.3s ease" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Sans:wght@300;400;500&family=JetBrains+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; font-family: 'DM Sans', sans-serif; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes shimmer { 0%,100%{opacity:0.6} 50%{opacity:1} }
        @keyframes fadeSlide { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
        }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--color-border); border-radius: 99px; }
        button:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
        a:focus-visible { outline: 2px solid var(--color-accent); }
      `}</style>

      {/* Header */}
      <header style={{
        borderBottom: "1px solid var(--color-border)",
        background: "var(--color-bg)",
        position: "sticky",
        top: 0,
        zIndex: 100,
        backdropFilter: "blur(20px)",
      }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{
              width: 32, height: 32, borderRadius: "8px",
              background: "linear-gradient(135deg, #6EE7B7, #60A5FA)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "14px", fontWeight: 800, color: "#0A0C0F",
              fontFamily: tokens.font.display,
            }}>Σ</div>
            <div>
              <div style={{ fontSize: "14px", fontFamily: tokens.font.display, fontWeight: 700, color: "var(--color-text)" }}>ClusterOps</div>
              <div style={{ fontSize: "10px", fontFamily: tokens.font.mono, color: "var(--color-text-faint)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Infrastructure Analytics</div>
            </div>
          </div>

          <nav style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {statusOptions.map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                aria-pressed={filter === s}
                style={{
                  background: filter === s ? "var(--color-accent)" : "transparent",
                  color: filter === s ? "#0A0C0F" : "var(--color-text-muted)",
                  border: `1px solid ${filter === s ? "var(--color-accent)" : "var(--color-border)"}`,
                  borderRadius: "6px",
                  padding: "5px 12px",
                  fontSize: "11px",
                  fontFamily: tokens.font.mono,
                  textTransform: "capitalize",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  letterSpacing: "0.04em",
                }}
              >
                {s}
              </button>
            ))}
            <ThemeToggle dark={dark} onToggle={() => setDark((d) => !d)} />
            <button
              onClick={() => refetch()}
              aria-label="Refresh data"
              disabled={isLoading}
              style={{
                background: "transparent",
                border: "1px solid var(--color-border)",
                borderRadius: "6px",
                padding: "5px 10px",
                cursor: "pointer",
                color: "var(--color-text-muted)",
                fontFamily: tokens.font.mono,
                fontSize: "11px",
                display: "flex", alignItems: "center", gap: "5px",
                transition: "all 0.2s ease",
              }}
            >
              <span style={{ display: "inline-block", animation: isLoading ? "spin 1s linear infinite" : "none" }}>⟳</span>
              Refresh
            </button>
          </nav>
        </div>
      </header>

      {/* Page */}
      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "40px 24px" }}>

        {/* Hero heading */}
        <div style={{ marginBottom: "40px", animation: "fadeSlide 0.6s ease" }}>
          <div style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: "var(--color-accent)", textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: "8px" }}>
            ▸ Live · Last 30 Days
          </div>
          <h1 style={{ fontSize: "clamp(28px, 4vw, 48px)", fontFamily: tokens.font.display, fontWeight: 800, color: "var(--color-text)", lineHeight: 1.1, margin: "0 0 8px 0" }}>
            Infrastructure<br />
            <span style={{ color: "var(--color-accent)" }}>Cost Intelligence</span>
          </h1>
          <p style={{ color: "var(--color-text-muted)", fontSize: "14px", fontFamily: tokens.font.body, maxWidth: "480px", lineHeight: 1.6 }}>
            Real-time cluster spending analysis pulled from live APIs. Monitor efficiency, utilization and cost distribution across all compute environments.
          </p>
        </div>

        {/* Summary bar */}
        <div ref={ref} style={{ marginBottom: "32px" }}>
          {isLoading ? (
            <div style={{ height: "100px", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "16px", animation: "shimmer 1.5s ease-in-out infinite" }} />
          ) : clusters ? (
            <SummaryBar clusters={clusters} inView={inView} />
          ) : null}
        </div>

        {/* Error */}
        {isError && (
          <div role="alert" style={{
            background: "var(--color-danger)15",
            border: "1px solid var(--color-danger)44",
            borderRadius: "12px",
            padding: "20px 24px",
            marginBottom: "32px",
            color: "var(--color-danger)",
            fontFamily: tokens.font.mono,
            fontSize: "13px",
          }}>
            ⚠ Failed to load cluster data. Check your connection and try refreshing.
          </div>
        )}

        {/* Grid */}
        <section
          aria-label="Cluster cards"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
            gap: "20px",
          }}
        >
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : filtered.map((cluster, i) => (
                <ClusterCard key={cluster.id} cluster={cluster} rank={i} inView={inView} delay={i * 80} />
              ))}
          {!isLoading && filtered.length === 0 && (
            <div style={{
              gridColumn: "1/-1",
              textAlign: "center",
              padding: "60px 24px",
              color: "var(--color-text-faint)",
              fontFamily: tokens.font.mono,
              fontSize: "13px",
            }}>
              No clusters match the selected filter.
            </div>
          )}
        </section>

        {/* Footer */}
        <footer style={{
          marginTop: "60px",
          paddingTop: "24px",
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}>
          <span style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: "var(--color-text-faint)" }}>
            Data sourced from JSONPlaceholder + DummyJSON · Cached 5 min via TanStack Query
          </span>
          <span style={{ fontSize: "11px", fontFamily: tokens.font.mono, color: "var(--color-text-faint)" }}>
            ClusterOps v1.0 · Infrastructure Analytics
          </span>
        </footer>
      </main>
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}
