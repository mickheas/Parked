# Parked — Design System & Product Design Guide

*Landing page through every role's dashboard. Written to the standard of better-auth.com, translated entirely into parking's own vocabulary — plates, gates, sessions, signage.*

---

## How this document was built

This wasn't built from a vague memory of "dark SaaS site." better-auth.com was pulled up directly and read for its actual patterns:

- A short, declarative headline that stakes a category claim ("The most comprehensive authentication framework")
- Numbered feature cards (01–09), each with a tiny *live-feeling* micro-preview inside it, not just an icon
- A code block that shows the real product config, not a stylized illustration of it
- A "Trusted By" logo bar
- A theme toggle — the marketing site and the product both support light and dark
- A "Sentinel" section: bold claim + a cloud of tag pills naming specific things it protects against
- A plugin-ecosystem grid: small pills grouped by category, "browse all →"
- A tabbed, theme-adaptive product demo panel (`demo-dark.mp4` / `demo-light.mp4`)
- A plain, minimal footer

Every one of those patterns is translated below into something true about Parked — not reskinned. Where a pattern didn't have a real Parked equivalent (a GitHub contributor wall, for instance — Parked isn't open source), it was dropped rather than faked.

## Table of Contents

1. [North-Star Principles](#1-north-star-principles)
2. [Brand Identity](#2-brand-identity)
3. [The Live Grid — Signature Interactive Background](#3-the-live-grid--signature-interactive-background)
4. [Landing Page](#4-landing-page)
5. [Core Component Library](#5-core-component-library)
6. [Application Shell](#6-application-shell)
7. [Driver Experience](#7-driver-experience)
8. [Building Owner / Operator Experience](#8-building-owner--operator-experience)
9. [Security Guard Experience](#9-security-guard-experience)
10. [Responsive & Platform Strategy](#10-responsive--platform-strategy)
11. [Accessibility & Motion Safety](#11-accessibility--motion-safety)
12. [Appendix — CSS Custom Properties](#12-appendix--css-custom-properties)

---

## 1. North-Star Principles

- **Darkness is the brand, not a theme.** The marketing site is dark — no toggle, no debate, same conviction better-auth applies. The *product*, once someone's logged in, supports both themes properly, because the people running it work variable hours and the Security Guard view specifically needs to survive daylight glare (see §9).
- **One hue, two jobs.** Signal Blue is the only color in the system with no fixed real-world meaning — it's spent on action and identity: buttons, links, focus rings, the Live Grid. Green, amber, and red are never decorative. They only ever describe the physical state of a space, and they never appear anywhere else — not in charts, not in wallet ledgers, not as brand flourish.
- **Real data instead of decoration.** Every card, chart, and background either visualizes something Parked actually measures, or shows a real-shaped snippet of the platform's own API. No stock illustration, no generic icon standing in for a concept that has a real one.
- **Monospace means "this number matters."** Timers, prices, plate numbers, coordinates, IDs — anything you'd want to align in a column — is always set in Geist Mono with tabular figures.
- **Motion reports, it doesn't perform.** Every animation corresponds to something happening in the system: a gate lifting, a session starting, a payment clearing. Nothing moves just to look alive.

---

## 2. Brand Identity

### 2.1 Logo System

**Construction**
A 100×100 unit badge, corner radius 14 units — closer to a road sign than an app icon; enough softening to feel manufactured, not enough to feel like a bubble.

- **Fill:** solid `#000000` — pure black, not the UI's near-black `--void`, so the mark reproduces identically anywhere: favicon, print, embossed gate signage, a t-shirt.
- **Border:** an inset stroke, white, 6 units wide, sitting 10 units in from the edge, following the same corner radius. It has one deliberate interruption — a 12-unit gap centered on the bottom edge, like a barrier arm mid-lift. It's the one place the mark admits it's about *gates*, not just parking in general.
- **Glyph:** a geometric "P," centered, drawn at the same 6-unit stroke weight as the border, so the whole mark reads as one consistent line weight rather than a badge-plus-unrelated-letterform. White.

```svg
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="100" height="100" rx="14" fill="#000000"/>
  <path d="M16,10 H84 A6,6 0 0,1 90,16 V84 A6,6 0 0,1 84,90 H56
           M44,90 H16 A6,6 0 0,1 10,84 V16 A6,6 0 0,1 16,10 Z"
        fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
  <path d="M36,28 V72 M36,28 H56 A12,12 0 0,1 56,52 H36"
        fill="none" stroke="#FFFFFF" stroke-width="6"
        stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```
*(Illustrative — communicates proportion and construction logic. Hand-vectorize the final P so its curves match the border's stroke weight exactly.)*

**How it survives both themes — and the assumption this is built on**
The brief says: black sign, and the P plus the border go white against both a white background and a black one. Read literally, that means the mark is never redrawn — there's no separate "dark mode logo." It's one asset:

- **On a light surface:** the black badge sits as a solid, confident block. The white P and white border do the detail work inside it. This is the mark in its normal reading.
- **On a black or near-black surface:** that same black fill has nowhere to go — it recedes into whatever it's sitting on — and what's left floating is only the white P and the white border. One file, and the reading changes for free depending on what's behind it, with zero extra production and no second asset to keep in sync.

That's the interpretation this whole system is built around. If the intent was instead a genuine two-asset system (a solid badge for light contexts, a separate line-only mark for dark ones), that's a quick, contained change — everything else in this guide holds either way.

**Clear space & minimum size**
- Clear space: 1× badge height on all sides, minimum.
- Minimum size: 20px digital (drop the bottom gap below 16px — it stops reading and just looks like a broken line), 25mm for print or physical signage.
- On the Live Grid specifically (an active, mid-tone background): always place the mark inside its own small solid-black tile rather than directly on the grid, so the P and border still have genuine black to disappear into.

**Do / don't**
- Don't recolor the P or border to Signal Blue, or anything else — the mark is strictly black / white / transparent.
- Don't add a gradient or drop shadow to the badge fill.
- Don't rotate, skew, or crop it into a circle.
- Do let it sit directly on photography or the Live Grid *only* inside its dark tile, per above.

### 2.2 Color System

Six named hues carry the entire system. Signal Blue is fixed across both themes — it's calibrated to hold contrast on both `#0A0A0B` and `#FAFAF9`, so it never needs a light-mode/dark-mode variant.

| Token | Dark value | Light value | Use |
|---|---|---|---|
| `--void` / `--paper` | `#0A0A0B` | `#FAFAF9` | Base page background |
| `--surface` | `#131316` | `#FFFFFF` | Cards, nav, panels |
| `--surface-sunken` | `#08080A` | `#F1F1EF` | Inputs, code blocks, recessed areas |
| `--border` | `rgba(255,255,255,.08)` | `rgba(10,10,11,.08)` | Hairline dividers |
| `--border-strong` | `rgba(255,255,255,.16)` | `rgba(10,10,11,.16)` | Hover / focus borders |
| `--ink` | `#F5F5F4` | `#0A0A0B` | Primary text |
| `--ink-muted` | `#A0A0A6` | `#62626B` | Secondary text |
| `--ink-faint` | `#6B6B70` | `#9B9BA1` | Placeholder, disabled |
| `--signal` | `#2E5EFF` | `#2E5EFF` | Primary actions, links, focus rings, Live Grid |
| `--vacant` | `#2FBF71` | `#229A5B` | A space is available — status only |
| `--caution` | `#E2A93B` | `#B9822A` | Pending, inside grace period — status only |
| `--alert` | `#E5484D` | `#C93033` | Errors, offline devices, failed payment — status only |

**Why blue, not the expected dark-mode green.** The near-black-plus-acid-green pairing is the single most common AI-generated SaaS default right now — it would have been the easy choice here too. Blue is instead the literal color of parking and road signage worldwide (the reflective blue on a "P" sign). It's a more specific reference and it frees green up to mean exactly one thing everywhere it appears: *a space is open.* Occupied is deliberately **not** red — a full garage isn't an error, so it renders in plain `--ink-muted`. Red is reserved for things that are actually broken: a camera offline, a payment that failed. That keeps it rare, which keeps it meaningful.

### 2.3 Typography

| Role | Face | Size / Line | Weight | Tracking | Use |
|---|---|---|---|---|---|
| Display | Geist Sans | 64/68 → 40/44 mobile | 600 | −0.02em | Hero headline only |
| H1 | Geist Sans | 40/46 | 600 | −0.01em | Section headers |
| H2 | Geist Sans | 28/34 | 600 | −0.01em | Card / panel headers |
| H3 | Geist Sans | 20/28 | 500 | 0 | Sub-headers |
| Body | Geist Sans | 16/26 | 400 | 0 | Paragraph copy |
| Small | Geist Sans | 14/20 | 400 | 0 | Captions, helper text |
| Label | Geist Mono | 12/16 | 500 | 0.04em, uppercase | Eyebrows, badges, table headers |
| Data | Geist Mono | 16/24, tabular-nums | 500 | 0 | Prices, timers, plate numbers, IDs |

Stacks: `'Geist Sans', 'Inter', system-ui, sans-serif` and `'Geist Mono', 'JetBrains Mono', ui-monospace, monospace`. Geist is the deliberate pick, not the default one — better-auth sits in the Vercel ecosystem that produces it, so matching it is matching the brief, not reaching for a habit.

*If Amharic labels are added later: Noto Sans Ethiopic sits at a comparable x-height to Geist Sans at matching weights, and every mono figure (plates, currency, timers) keeps working regardless of script.*

### 2.4 Iconography

Base set: **Lucide** — 1.5px stroke, geometric, matches Geist's own construction. Single-color only (`--ink` or `--ink-muted`), never filled, sized on an 8px grid (16 / 20 / 24px).

Parking has no off-the-shelf icons for its own core actions, so five are custom-drawn in the same stroke weight as the rest of Lucide:

| Icon | Represents |
|---|---|
| `parking-badge` | The logo mark itself, for nav/favicon contexts |
| `gate-arm` | Closed / open states — two icon variants, not a rotation animation |
| `plate-scan` | A camera detection event |
| `grace-clock` | Inside the grace period |
| `bulk-generate` | The space generator action |

### 2.5 Spacing, Radius, Elevation

- **Spacing scale** (base-4, matches the existing Tailwind stack): 4, 8, 12, 16, 24, 32, 48, 64, 96px.
- **Radius:** `--radius-sm` 6px (inputs, badges) · `--radius-md` 10px (cards) · `--radius-lg` 16px (modals, sheets) · `--radius-full` (pills, avatars).
- **Elevation without shadows.** In dark mode, elevation is a lighter surface tone plus a 1px hairline — never a shadow; shadows barely register on near-black and read as muddy rather than premium. Light mode allows exactly one soft shadow token, for modals and popovers only: `0 8px 24px rgba(10,10,11,0.08)`.

### 2.6 Motion Principles

- **Durations:** 120ms micro (hover/press) · 200ms standard transitions · 400–600ms panel/sheet entrances · 900–1400ms Live Grid pulses only.
- **Easing:** `cubic-bezier(0.22, 1, 0.36, 1)` for anything entering. Linear only for continuous, looping motion (the grid's ring expansion). No bounce or spring overshoot anywhere in the system.
- **`prefers-reduced-motion: reduce` is load-bearing, not optional.** The Live Grid freezes to a static, slightly-brighter dot field. Live timers keep updating their digits but drop the pulse glow. Page transitions cut instead of sliding.

### 2.7 Voice & Microcopy

- Name things by what a person controls, never by how the system is built. "Your vehicles," not "registered plate records."
- Active voice, and the vocabulary stays constant through a whole flow: a button that says "Generate 100 spaces" is followed by a toast that says "100 spaces created" — never "Submit" into "Success."
- Errors don't apologize and they're never vague. "Camera CAM-014 is offline" beats "Something went wrong."
- An empty state is an invitation, not an apology: "No active session — drive up to any Parked location and the gate handles the rest," not "You have no data to display."

---

## 3. The Live Grid — Signature Interactive Background

better-auth's hero says, in effect, *authentication is happening everywhere, right now.* Parked's version of that claim is smaller and more concrete: **sessions are happening in this city, right now.** So instead of a world map, the hero background is an abstracted aerial view of a city grid — the way a satellite photo dissolves into points at low resolution — with a handful of those points marked as Parked-enabled buildings. Every so often, one fires: a short, bright pulse standing in for something real — a plate recognized, a gate lifting, a session starting.

**Construction, in three layers**

1. **Streets (base layer).** A field of small dots, ~2px, on a 20px grid, at low opacity (~10–14% white) — with rectangular gaps cut out at irregular intervals to suggest blocks and roads. Generated once from a fixed seed and reused, not regenerated per page load; a shifting layout reads as glitchy, not alive.
2. **Buildings (node layer).** 18–28 fixed points laid over the grid at higher opacity (~35–45% white) — the Parked-enabled locations.
3. **Events (pulse layer).** On a randomized 1.5–4s interval, one node fires: it flashes to full Signal Blue for ~250ms, and a ring expands outward from it (0→56px radius, opacity 0.45→0, over ~1.1s). Roughly 1 in 5 pulses instead draws a thin animated line from that node to a second point over ~1.4s before fading — a nod to the OSRM-routed "find parking" feature, not just an entry event.

**Composition:** full-bleed behind the hero, masked with a soft radial vignette at the edges and a linear fade to solid `--void` across the bottom ~30% of the hero, so body copy always sits on a clean field and the section below begins seamlessly.

**Build approach:** at only 20–30 static points with a handful of concurrent animations, this doesn't need canvas or WebGL — a static SVG for the dot field and node positions, plus a small script that toggles a `.pulse` class on a random node per tick, is easier to inspect, cache, and hand-tune than a generative canvas loop.

```html
<div class="live-grid" aria-hidden="true">
  <svg class="live-grid__dots" viewBox="0 0 960 540"><!-- generated dot field --></svg>
  <svg class="live-grid__nodes" viewBox="0 0 960 540">
    <circle class="node" cx="220" cy="140" r="3" data-id="n1" />
    <circle class="node" cx="610" cy="90"  r="3" data-id="n2" />
    <!-- 18–28 total, hand-placed along the "blocks" -->
  </svg>
</div>
```

```css
.node { fill: rgba(255,255,255,.4); transition: fill 250ms ease-out; }
.node.is-pulsing { fill: var(--signal); }

@keyframes grid-ring {
  from { r: 3;  opacity: .45; stroke-width: 2; }
  to   { r: 28; opacity: 0;   stroke-width: .5; }
}
.ring { animation: grid-ring 1100ms cubic-bezier(0.22,1,0.36,1) forwards; }

@media (prefers-reduced-motion: reduce) {
  .node { fill: rgba(255,255,255,.5); }
  .ring { animation: none; display: none; }
}
```

```js
// Fires a random node every 1.5–4s: a brief flash plus an expanding ring.
function firePulse(svg) {
  const nodes = svg.querySelectorAll('.node');
  const node = nodes[Math.floor(Math.random() * nodes.length)];
  node.classList.add('is-pulsing');
  setTimeout(() => node.classList.remove('is-pulsing'), 250);

  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  ring.setAttribute('cx', node.getAttribute('cx'));
  ring.setAttribute('cy', node.getAttribute('cy'));
  ring.setAttribute('class', 'ring');
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', 'var(--signal)');
  svg.appendChild(ring);
  ring.addEventListener('animationend', () => ring.remove());
}

function schedule(svg) {
  const wait = 1500 + Math.random() * 2500;
  setTimeout(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) firePulse(svg);
    schedule(svg);
  }, wait);
}
```

**Reuse.** A quieter version — fewer nodes, slower interval — belongs behind the sign-in screen and any full-page loading state too, the same way better-auth's own visual language isn't just a one-off hero moment. It shouldn't feel like a piece of hero decoration that happens once and is never seen again.

---

## 4. Landing Page

### 4.1 Navigation

Fixed top bar, 64px tall, transparent over the hero and transitioning to `--void` at 80% opacity + `backdrop-filter: blur(12px)` with a hairline bottom border once the page scrolls past the fold.

- **Left:** logo mark + "Parked" wordmark (Geist Sans 600, −0.01em).
- **Center-left:** Product · For Buildings · For Drivers · Pricing
- **Right:** theme toggle (sun/moon glyph) · Sign in (text link) · **Get Started** (small, Signal Blue filled button)

### 4.2 Hero

- **Eyebrow pill**, above the headline, bordered, mono, with a small live dot: `● NOW LIVE — 340 BUILDINGS` *(placeholder figure — wire to the real count at launch)*.
- **Headline** (Display): **"The gate opens before you stop the car."** — specific and sensory rather than a category claim, because unlike better-auth's developer audience, the person reading this hero is as likely to be a building owner as a driver, and the driver's actual moment of delight is the fastest way to make an owner understand the pitch.
- **Subheadline** (Body, `--ink-muted`): "Parked recognizes the plate, lifts the barrier, and settles the bill automatically — with zero duplicate charges, ever."
- **CTA row:** primary "Get started" (Signal Blue, → owner signup) · secondary "See how it works" (ghost, → scrolls to §4.4)
- **Stat row**, mono, small, `--ink-muted`, hairline-separated: `340 buildings live  ·  12,400 sessions today  ·  99.9% gate uptime` *(placeholders, same caveat)*
- **Background:** the Live Grid, full-bleed, per §3.

### 4.3 Trust bar

Small label `WORKS WITH`, followed by a logo row: **TeleBirr** and **CBE Birr** (the platform's real payment integrations), alongside two or three placeholder property names in muted wordmark treatment — e.g. *Kazanchis Plaza, Bole Lane Towers* — clearly swapped for real customer logos before launch.

### 4.4 The Pipeline — how it works

Unlike the feature grid below, this section is a genuine sequence — the actual LPR pipeline from the architecture doc — so numbered steps are earned here, not decorative.

```
01 Drive up          Camera reads the plate on approach.
02 Gate lifts         Idempotency-checked, gate opens in under a second.
03 Session runs       Live timer + running cost, grace period included.
04 Auto-settle        TeleBirr/CBE charged on exit; gate opens again.
```

Laid out horizontally with a connecting hairline between steps. Beside or beneath it, a real-shaped event log in a code panel:

```
POST /api/cameras/CAM-014/detect
Idempotency-Key: 7f9e2a1c-4b3d-4e51-9c6a-1d2f3a4b5c6d
{ "plate": "2|AA|B01243", "direction": "entry" }

200 OK · session started · gate open · 0.4s
```

Value line beneath: "No ticket to lose, no button to press, no one standing at the barrier. The car is the credential."

### 4.5 Feature grid

Six numbered cards (mirroring better-auth's 01–09 pattern), each with a small *live-feeling* micro-preview inside — not a generic icon:

| # | Feature | Line | Micro-preview |
|---|---|---|---|
| 01 | Plate recognition | No app to open at the gate — the camera does the work. | `2\|AA\|B01243 → matched` |
| 02 | Idempotent by design | Every retry and duplicate signal resolves to exactly one session. | two identical POSTs, second marked `cached` |
| 03 | Live billing | The running cost updates while the car is still parked, not after. | `ETB 42.00 · 00:18:32` ticking |
| 04 | Map search & routing | Drivers see price and availability before they arrive, routed via OSRM. | a short animated line between two dots |
| 05 | Bulk space generator | Index hundreds of spaces from one prefix — A-1 through A-100 in a click. | a small grid of generated tags |
| 06 | Wallet & push payments | Top up once. Every exit charges automatically, or asks first if preferred. | Approve / Decline pill pair |

### 4.6 Built for everyone at the gate

Three columns — Driver, Building Owner, Security Guard — each with its icon, a one-line description, three capability bullets, and "Explore the [role] view →". This section is the hinge between the marketing page and the full per-role specs in §7–9.

### 4.7 See it live

Mirrors better-auth's tabbed `OverviewUsersOrgsEvents` demo panel. Tabs: **Overview · Buildings · Revenue · Live Gate**. A theme-adaptive product capture sits beneath (ship both a light and dark recording, swapped by the same toggle as the rest of the site — exactly the `demo-dark.mp4` / `demo-light.mp4` pattern), framed in a thin bordered window with a 4%-opacity Signal Blue inner glow. No browser chrome — the product is the content.

### 4.8 Exactly Once — reliability

The direct parallel to better-auth's "Sentinel" section: same shape, swapping *threats to block* for *failure modes made impossible* — which is Parked's real trust story, straight from the architecture doc's idempotency section.

- **Headline:** "Exactly once. Every time."
- **Line:** "Camera retries, dropped connections, duplicate signals — all of it resolves to a single correct session and a single correct charge."
- **Tag cloud:** `Duplicate Detection` `Idempotency Keys` `Detection Ledger` `Grace-Period Accrual` `Payment Fallback Queue` `Camera Health Monitoring` `Manual Override Audit Trail` `Provisional Account Flagging`

### 4.9 What's built in

The plugin-ecosystem chip wall, grouped by category, "Browse the full architecture →":

- **Payments** — TeleBirr · CBE Birr · Wallet Top-up
- **Automation** — LPR Detection · SignalR Live Push · Idempotency Ledger · Bulk Space Generator
- **Maps** — Leaflet · OSRM Routing · Geocoder Pin Drop
- **Access** — Role-Based Policies · Provisional Accounts · Refresh Tokens

### 4.10 Pricing

Kept light — three tiers, a handful of compared line items, not a calculator: **Starter** (single building) · **Growth** (multi-building, marked "Most buildings choose this") · **Enterprise** (custom — a contact form, mirroring better-auth's own enterprise page rather than a self-serve price).

### 4.11 Final CTA

Centered band, the Live Grid reprising very faintly behind it. Headline: **"Stop staffing the barrier."** Single button: "Get started free."

### 4.12 Footer

Four columns — **Product** (Features, Pricing, Security) · **Roles** (Drivers, Buildings, Guards) · **Company** (About, Careers, Blog) · **Legal** (Terms, Privacy) — logo mark, "© 2026 Parked," social icons. better-auth's footer swaps "Community/Changelog" for OSS reasons that don't apply here; Parked's equivalents are **Security** and **Status**.

---

## 5. Core Component Library

This is a reference, not an exhaustive spec — enough that any new screen can be assembled from the same parts rather than inventing new ones.

**Buttons.** Primary (Signal Blue fill, `--void`/white text) · Secondary (hairline border, transparent fill) · Ghost (no border, text only) · Destructive (Alert Red — reserved for irreversible actions like "Revoke guard access"). Heights: sm 32px / md 40px / lg 48px. States: hover brightens fill 8% · active darkens 4% and scales to 0.98 · disabled drops to 40% opacity · focus is always a 2px Signal Blue ring, 2px offset, regardless of button style.

**Inputs.** `--surface-sunken` fill, hairline border, focus state swaps the border to Signal Blue and adds the same 2px ring. Plate-number and currency fields always use the Data (mono) type role, never Body.

**Badges / status pills.** Rounded-full, a small dot plus a text label — color alone never carries the status (see §11). Strictly limited to the four-color status palette from §2.2: Vacant (green dot), Pending (amber dot), Occupied (no color — `--ink-muted` dot, since a full garage isn't an alarm state), Offline/Error (red dot).

**Cards.** `--surface` fill, hairline border, `--radius-md`, 24px padding. Border brightens to `--border-strong` on hover only if the card is itself clickable — a static metric card never gets a hover state, so hover state alone tells you whether something's interactive.

**Tables.** Used for revenue, transactions, and session history. Hairline row dividers only — no zebra striping, which reads as decorative noise against this system's restraint. Numeric columns are always mono, right-aligned, with a sticky header on scroll.

**Modals & sheets.** `--surface`, `--radius-lg`. Centered modal for confirmations on desktop. Bottom sheet on mobile for anything time-pressured — most notably the driver's Pending Payment approval (§7.5), which should feel like a native payment prompt, not a boxed dialog.

**Toasts.** Bottom-center, `--surface` + hairline border, icon + message only — no action buttons inside a toast; if an action is needed, it belongs in a real piece of UI, not bolted onto a notification. Auto-dismiss at 4s, except errors, which require manual dismissal.

**Live timer / running-cost component.** Mono, tabular-nums, fixed-width digit slots so a digit change never shifts layout, with a 150ms cross-fade rather than a hard snap. A small Signal-Blue pulse dot sits beside it — the *exact same* ring-expansion animation as a Live Grid node, reused at component scale. The hero's ambient background and a driver's real, personal, ticking session share one animation primitive; the system stays one thing rather than hero-decoration-plus-unrelated-app.

**Map component.** Leaflet, with a custom dark tile layer for dark mode — default OSM tiles are light-only and would otherwise punch a bright hole through the UI. Either a dark-styled tile provider or, as a fallback, a CSS filter on the tile layer (`filter: invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)`). Markers speak the Live Grid's own visual language: a plain dot, Signal Blue when selected, Vacant Green when showing an available space.

---

## 6. Application Shell

The logged-in product uses a different navigational shape than the marketing site on purpose: the marketing site is a scroll-based narrative (top nav suits it), while the product is a dense, revisit-heavy tool (a persistent side rail suits that instead).

- **Rail:** 64px collapsed (icon-only), expands to 220px with labels on hover or pin. Each role gets its own distinct set of rail items — never a shared generic nav (see §7–9).
- **Top bar within the shell:** search (`⌘K`), notification bell, theme toggle, account menu.
- **Notification panel:** a slide-out that reuses the Live Grid's pulse-dot for "new event" indicators — another point where the ambient hero motif resolves into a working piece of UI rather than staying decorative.

---

## 7. Driver Experience

Mobile-first — a driver is never at a desk. **Rail:** Home · Find Parking · Vehicles · Wallet · History · Settings.

### 7.1 Home / Active Ticket

The flagship screen — the driver's equivalent of a boarding pass.

```
┌─────────────────────────────────────┐
│  Parked                    🔔   ⚙   │
├─────────────────────────────────────┤
│                                       │
│   ● LIVE                             │
│   Kazanchis Plaza — Level 2, B-14    │
│                                       │
│   00:42:17                           │
│   ETB 84.00                          │
│                                       │
│   Entered 14:08      Rate ETB 20/hr  │
│                                       │
│   [    Get Directions Back    ]      │
│                                       │
├─────────────────────────────────────┤
│  Your Vehicles                 + Add │
│  ▸ 2|AA|B01243   (active)            │
│  ▸ 3|AA|C88210                       │
├─────────────────────────────────────┤
│  Recent Sessions                     │
│  Bole Lane Towers    ETB 36   Jul 18 │
│  Meskel Sq.           ETB 58   Jul 14│
└─────────────────────────────────────┘
```

- The live timer and cost use the Data type role with the Signal-Blue pulse dot from §5 beside "● LIVE."
- **Grace period:** while inside the 5-minute window, the cost line reads `ETB 0.00 · grace period` in `--ink-muted` rather than the emphasized `--ink` price treatment, so it visually reads as *not counting yet* before it switches over.
- **Empty state** (no active session): the card is replaced with "No active session — drive up to any Parked location and the gate handles the rest," plus a small map teaser beneath it.

### 7.2 Find Parking / Map Search

Split view on desktop-width screens — list at 40%, map at 60%; map-first with a bottom-sheet list on phones. Search bar: current-location chip + destination input. Each result card shows name, distance (mono), price/hour (mono), and a small dot-cluster indicating availability at a glance rather than a raw number — a small-scale echo of the Live Grid's own dot language. Selecting a result draws the OSRM route in Signal Blue.

### 7.3 Vehicles

Each row shows the plate in mono with subtle hairlines separating the `Code | Region | Serial` segments, so the Ethiopian format stays legible at a glance, plus co-driver initials and an active/inactive pill. Adding a vehicle uses a live-formatting input that inserts the `|` separators as the person types.

### 7.4 Wallet

Balance set larger than the standard Data size — e.g. "ETB 214.50" — with a top-up action, linked TeleBirr/CBE accounts (masked identifiers), and a transaction table beneath. Deliberately **not** colored with the vacant/caution/alert palette — that palette means something specific about physical spaces, and bleeding it into a financial ledger would blur that meaning. Credits get a plain "+" prefix, nothing more.

### 7.5 Pending Payment (approval sheet)

The single most time-pressured screen in the product — the driver is at a barrier with cars behind them. Bottom sheet on mobile, centered modal on desktop: building name, duration, amount (large mono), a countdown ring showing time left before it escalates to "unpaid," and two buttons — **Approve** (Signal Blue, full width) and **Decline** (ghost). Everything needed is visible without scrolling; resolving it never takes more than two taps.

### 7.6 History & Settings

**History:** a filterable session list (date, building), each row expanding into a receipt. **Settings:** account details, notification preferences, shortcuts to vehicles and wallet, sign out.

---

## 8. Building Owner / Operator Experience

Desktop-first — dense tables and bulk operations are genuinely painful on a phone, so this role is designed for a 1280px+ canvas first (see §10). **Rail:** Dashboard · Buildings · Spaces · Revenue · Cameras & Gates · Staff · Settings.

### 8.1 Dashboard

```
┌──────────────────────────────────────────────────┐
│ Overview                        Jul 20 ▾   Export │
├────────────────┬────────────────┬─────────────────┤
│ Occupancy       │ Revenue Today  │ Unpaid          │
│ 78%             │ ETB 18,240     │ ETB 640         │
│ ▂▃▅▆▇▆▅  7d     │ ▁▃▂▅▇▆▄  7d    │ 4 sessions      │
├────────────────┴────────────────┴─────────────────┤
│ ● 12 cameras online     ○ 1 offline — CAM-014      │
├─────────────────────────────────────────────────────┤
│ Live Activity                                        │
│ 14:32  2|AA|B01243   entered   Kazanchis B-14        │
│ 14:29  3|AA|C88210   exited    Kazanchis A-02        │
│ 14:26  CAM-014       went offline                    │
└──────────────────────────────────────────────────┘
```

Metric cards carry a small 7-day mono sparkline — a plain line plus a single Signal Blue endpoint dot, no filled gradient area beneath it (the filled-gradient chart is its own kind of template default). The camera status row and the Live Activity feed both speak the vacant/alert palette and the pulse-log visual established in the hero's own code panel (§4.4) — real data now filling the shape the marketing page only gestured at.

### 8.2 Buildings

List view, plus an "Add Building" flow where a Leaflet map occupies roughly 60% of the space — clicking drops a pin and auto-fills latitude/longitude as a read-only mono display, editable only by re-clicking the map, never by typing coordinates by hand. Form fields: name, address (geocoder autocomplete), hourly rate, grace period, total spaces — which feeds directly into the generator below.

### 8.3 Spaces & Bulk Generator

```
┌───────────────────────────────────┐
│ Bulk Generate Spaces                │
│                                      │
│ Prefix    [ A- ]                    │
│ Range     [ 1 ]  to  [ 100 ]        │
│                                      │
│ Preview                             │
│ A-1  A-2  A-3  A-4  A-5  …  A-100   │
│                                      │
│           [ Generate 100 spaces ]   │
└───────────────────────────────────┘
```

The preview chips update live as the prefix or range changes. The button states the exact count before anything is written, and the confirming toast echoes the same words back — "100 spaces created" — never "Submit" resolving into "Success."

### 8.4 Revenue / Transactions

A standard data table: date, building, plate, duration, amount, status pill (Paid / Unpaid / Refunded), filterable by date range, building, and status, with CSV export.

### 8.5 Cameras & Gates

A grid of devices per building — status dot, last-seen timestamp (mono, relative: "2m ago"), and a manual gate override control. The override sits behind a confirmation step: it's a physical-world action and gets the same weight as a destructive one.

### 8.6 Staff

A guard list per building, an email invite flow, permission toggles, and a link into each guard's own shift log (§9.4) — giving an owner visibility without duplicating the guard's own tool.

### 8.7 Settings

Rate and grace-period configuration, payment provider keys, notification preferences, and a danger zone — deleting a building requires typing its name to confirm, in Alert Red.

---

## 9. Security Guard Experience

A field tool used standing at a barrier, not a desk dashboard — the navigation is deliberately thin: **Gate Monitor** (home), **Shift Log**, Settings tucked away behind the account menu rather than in the rail.

### 9.1 Gate Monitor

```
┌───────────────────────────────────┐
│ Kazanchis Plaza — Gate 1      ● ON │
├───────────────────────────────────┤
│                                     │
│         [ live camera feed ]       │
│                                     │
│   Detected: 2|AA|B01243            │
│   Match: ✓ registered driver       │
│                                     │
│   [    Open Gate    ]   [ Flag ]   │
│                                     │
├───────────────────────────────────┤
│ Manual Entry                       │
│ [ Enter plate manually...      ] → │
└───────────────────────────────────┘
```

Large touch targets, minimal text, designed for a quick glance rather than a considered read. **One deliberate exception to §1's dark-by-default rule:** this screen should default to *light* mode. Guards work outdoors, often in direct sun, and a dark UI is genuinely hard to read against high glare — a well-known problem, not an aesthetic call. This is exactly why the product (unlike the marketing site) was built to support both themes properly from the start (§1) — it pays off concretely here.

### 9.2 Manual Vehicle Verification

Used when OCR fails on a dirty or damaged plate: a simple form with the same live-formatting mono plate input as the driver's own Vehicles screen (§7.3), a building/space selector, and a submit that creates or matches a session exactly as the camera path would have.

### 9.3 Provisional Driver Account

If the plate isn't in the system at all, the guard can create a provisional account in two fields — name and phone number, nothing more, no email or password up front — clearly labeled "Provisional — the driver can claim this account later," so it's obvious this isn't a full sign-up, just enough to attach a session to someone accountable. Designed to complete in under ten seconds; guards are working with cars queued behind the one in front of them.

### 9.4 Shift Log

A chronological list of the guard's own actions during the shift — manual verifications, overrides, provisional accounts created — for accountability. Read-only, no editing.

---

## 10. Responsive & Platform Strategy

Three roles, three different starting canvases — stated explicitly rather than left implicit, because "responsive" isn't one strategy here:

- **Drivers & Guards — mobile-first, full stop.** Neither role is at a desk in any normal circumstance. Design and test the phone layout first; a wider viewport is a courtesy for these two, not a target.
- **Building Owners — desktop-first.** Dense tables, multi-metric dashboards, and bulk actions like the space generator are genuinely painful on a phone. Design for 1280px+ first, then adapt down to a smaller, secondary mobile view — today's revenue, occupancy, and alerts, not the full table suite.
- **Marketing site** — fully responsive; below the mobile breakpoint, the Live Grid's node count thins out (same logic, fewer points) and the hero CTA row stacks vertically.

## 11. Accessibility & Motion Safety

- **Contrast:** `--ink` on `--void`/`--paper` clears 15:1. `--ink-muted` is calibrated to stay above 4.5:1 on both surfaces — verify the specific pairing before shipping any new one. Signal Blue clears 4.5:1 for text on both `--void` and white, and the lower 3:1 bar for large text or icons.
- **Focus is never color-only.** Every interactive element gets a visible 2px Signal Blue ring, 2px offset — its presence or absence is the signal, not a shift in hue alone.
- **`prefers-reduced-motion` is a hard requirement**, covered in §2.6 and §3 — restated here because it's easy to treat as a nice-to-have and it isn't one.
- **Status is never color-only**, anywhere. Every pill pairs its color with a text label — "Vacant," not just a green dot — which matters even more here than usual, since the palette is deliberately built on literal traffic-light semantics.
- **Physical-world actions get a confirmation step, always.** The driver's Pending Payment approval (§7.5) and the owner or guard's manual gate override (§8.5) both have real-world, non-undoable consequences and are never a single accidental tap away.

## 12. Appendix — CSS Custom Properties

```css
:root {
  /* Dark (default — marketing site always uses this) */
  --void: #0A0A0B;
  --surface: #131316;
  --surface-sunken: #08080A;
  --border: rgba(255,255,255,.08);
  --border-strong: rgba(255,255,255,.16);
  --ink: #F5F5F4;
  --ink-muted: #A0A0A6;
  --ink-faint: #6B6B70;

  --signal: #2E5EFF;   /* constant across both themes */
  --vacant: #2FBF71;
  --caution: #E2A93B;
  --alert: #E5484D;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-full: 999px;

  --font-sans: 'Geist Sans', 'Inter', system-ui, sans-serif;
  --font-mono: 'Geist Mono', 'JetBrains Mono', ui-monospace, monospace;

  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}

[data-theme="light"] {
  --void: #FAFAF9;
  --surface: #FFFFFF;
  --surface-sunken: #F1F1EF;
  --border: rgba(10,10,11,.08);
  --border-strong: rgba(10,10,11,.16);
  --ink: #0A0A0B;
  --ink-muted: #62626B;
  --ink-faint: #9B9BA1;
  /* --signal / --vacant / --caution / --alert stay as defined above */
}
```
