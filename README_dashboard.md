# ClusterOps — Infrastructure Cost Intelligence Dashboard

## Which Section I Chose
The **Cluster Cost Analytics** dashboard — a real-time infrastructure spending panel showing per-cluster CPU, RAM, Storage, GPU, Network costs, utilization rings, efficiency scores and team member avatars.

## Why I Chose It
The original image is a cost breakdown UI. I reimagined it as a dark-themed, animated infrastructure intelligence dashboard with live API data — something that feels like an actual ops tool rather than a static mockup.

---

## Design Direction
**Aesthetic**: Dark industrial-terminal, like a control room. High-contrast typography using Syne (display) + DM Sans (body) + JetBrains Mono (data/labels). Accent green (`#6EE7B7`) as the primary signal color, with per-cluster accent tints (green, blue, pink, amber).

---

## Animation Approach
- **Staggered card entrance**: cards fade + slide up with `80ms` stagger delays using CSS transitions tied to `IntersectionObserver`
- **Animated counters**: custom `useCountUp` hook with cubic ease-out interpolation — dollar values count up when cards enter viewport
- **Metric bars**: width transitions from `0%` → actual `%` on scroll-in
- **SVG utilization rings**: `stroke-dasharray` animates from 0 to value on scroll-in
- **Pulse badge**: `critical` status badges pulse using `@keyframes pulse`
- **Hover lift**: cards lift `4px` and gain a colored shadow matching their accent
- **Shimmer skeleton**: loading skeletons use an opacity shimmer animation
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` collapses all animation durations to `0.01ms`

---

## Token Structure
```js
const tokens = {
  colors: {
    bg:          "var(--color-bg)",
    surface:     "var(--color-surface)",
    surfaceAlt:  "var(--color-surface-alt)",
    accent:      "var(--color-accent)",
    text:        "var(--color-text)",
    textMuted:   "var(--color-text-muted)",
    textFaint:   "var(--color-text-faint)",
    border:      "var(--color-border)",
    danger:      "var(--color-danger)",
    warn:        "var(--color-warn)",
    ok:          "var(--color-ok)",
  },
  font: {
    display: "'Syne', sans-serif",
    body:    "'DM Sans', sans-serif",
    mono:    "'JetBrains Mono', monospace",
  },
};
```
CSS variables are injected into the root container as inline styles so dark/light mode switching is instant without class toggling.

---

## Data Fetching Method
Fetches from **two public APIs in parallel** using `Promise.all`:
- `https://jsonplaceholder.typicode.com/users` — provides team member names for each cluster
- `https://dummyjson.com/products?limit=20` — provides pricing data mapped to CPU/RAM/Storage/GPU/Network costs

API data is transformed in `fetchClusterData()` into cluster metrics using deterministic math so the dashboard always renders meaningful, varied data.

---

## Caching Method
**TanStack Query (React Query v5)**:
```js
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,   // 5 min — data is fresh
      gcTime:    1000 * 60 * 10,  // 10 min — cache kept in memory
      retry: 2,
    },
  },
});
```
Subsequent page visits within 5 minutes serve from cache instantly. Manual refresh available via the ⟳ button which calls `refetch()`.

---

## Libraries Used
| Library | Purpose |
|---------|---------|
| React 18 | UI framework |
| @tanstack/react-query v5 | Server state management + caching |
| Google Fonts (Syne, DM Sans, JetBrains Mono) | Typography |
| Vite | Build tool |
| Tailwind CSS (optional) | Utility layer (tokens used via CSS vars instead) |

**Not used** (per requirements): MUI, Chakra UI, Ant Design, shadcn

All components (cards, badges, bars, rings, toggles, skeletons) are built from scratch.

---

## Modern CSS Used
- `clamp(28px, 4vw, 48px)` — responsive hero heading
- `repeat(auto-fill, minmax(min(100%, 300px), 1fr))` — responsive grid
- CSS custom properties for entire design token system
- `backdrop-filter: blur(20px)` — sticky header glass effect
- `@media (prefers-reduced-motion: reduce)` — accessibility

---

## Accessibility
- Semantic HTML: `<header>`, `<main>`, `<nav>`, `<article>`, `<section>`, `<footer>`
- `aria-label` on all interactive and region elements
- `aria-pressed` on filter buttons
- `role="alert"` on error state
- `role="img"` + `aria-label` on SVG rings
- All buttons have visible `:focus-visible` outlines
- Keyboard navigable throughout

---

## Tradeoffs
- **CSS vars vs Tailwind**: Used CSS variables directly for tokens rather than Tailwind utilities because token-based theming (dark/light toggle) is cleaner with CSS vars. Tailwind would require `dark:` variant classes everywhere.
- **Inline styles vs classes**: Used inline styles with token variables for component isolation — no CSS file needed, every component is self-contained.
- **API mapping**: Real APIs don't expose cluster cost data, so numeric transformations map product prices → infrastructure costs. This is deterministic but not "real" data.
- **SVG rings**: Hand-rolled rather than using a chart library — keeps bundle size tiny.

---

## What I'd Improve Later
- [ ] Real WebSocket connection for live metric updates
- [ ] Historical trend sparklines per cluster (7-day, 30-day, 90-day)
- [ ] Drill-down modal for per-node breakdown
- [ ] Alert threshold configuration UI
- [ ] CSV/PDF export of cost report
- [ ] Multi-cloud provider badges (AWS, GCP, Azure)
- [ ] Anomaly detection highlighting (cost spikes)
- [ ] Persistent filter/theme preferences via localStorage
