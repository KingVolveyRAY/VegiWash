# VegiWash Design Direction (Material You Expressive)

## Design Read
Reading this as: Full-stack IoT vegetable washing, sterilization, and drying control web app for operators, QC staff, and ESP32 makers, in a progressive animated Material You style with botanical emerald and aquatic blue tonal surfaces, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Dials
Dial: ENERGY 3 / RHYTHM 3 / MOTION 3

## Identity & Character
- **Product Name**: VegiWash (subtitle: WashOps IoT)
- **Mascot Motif**: Vegi, a translucent aquatic droplet companion with a twin botanical leaf sprout and mint sensor belt. Used as our signature identity motif across the hero stage, interactive companion badge, empty states, and launch videos.
- **Voice**: Warm, direct, Indonesian-first engineering clarity. Specific product actions, zero generic SaaS buzzwords, zero em dashes (`—`).

## Palette (2 Core Colors + 1 Accent + Tonal Neutrals)
- **Core 1 (Botanical Emerald)**: Light `#126E43` (container `#B9F3CE`), Dark `#6FE3A4` (container `#0D5231`)
- **Core 2 (Aquatic Water Blue)**: Light `#0B6B8A` (container `#C5EEFA`), Dark `#6CD8F7` (container `#084F68`)
- **Accent (Harvest Amber / Alert)**: Light `#9A5706` (container `#FFE3B8`), Dark `#FFBD59` (container `#663900`)
- **Tonal Surfaces**:
  - Light: Background `#F4FAF5`, Surface Low `#EBF4ED`, Surface `#E1EEE4`, Elevated Card `#FFFFFF`, Border `#C8DFCD`, Text `#0F291A`, Muted `#365442`
  - Dark: Background `#0B1410`, Surface Low `#111E18`, Surface `#16261F`, Elevated Card `#1C3027`, Border `#2A4639`, Text `#E4F2E8`, Muted `#A3C4B0`
- **Reason (R-31)**: Botanical emerald represents fresh washed vegetables, aquatic blue represents water sensors (pH & turbidity) and active rinsing, and harvest amber isolates warning states and threshold alerts while passing WCAG AA (>= 4.5:1) in both Light and Dark modes.

## Typography
- **Display**: `Bricolage Grotesque` (expressive organic proportions suited to Material 3 Expressive headlines; avoids generic Inter/Space Grotesk defaults).
- **UI & Body**: `Plus Jakarta Sans` (clear Indonesian diacritic/word legibility, geometric warmth).
- **Numeric Telemetry**: `IBM Plex Mono` (tabular numerals for pH, NTU, PWM %, and firmware code; avoids AI-default JetBrains/Geist Mono).

## Shape, Elevation & Surface Discipline
- **Contrasting Radius Scale (R-11)**: Large organic tonal containers (`28px` / `24px`), nested instrument panels (`16px`), inputs (`14px`), primary CTAs (`9999px` pill per Material 3 Expressive), status tags (`10px` soft rectangle, NOT capsule pills).
- **Tonal Elevation over Heavy Shadows (R-12)**: Surface contrast separates sections; soft directional elevation appears only on the floating scrolled navbar and interactive primary FAB/CTAs.
- **Glassmorphism Cap (R-10)**: Backdrop blur ONLY on the adaptive shrinking floating top navbar when scrolled (`1` element).
- **Shimmer / Focus Accent Cap (R-13)**: Soft light shimmer accent strictly on active primary Wash CTA and active live stage indicator (max 2 focal points).

## Motion & Choreography
- **Smooth Scroll**: Lenis synced directly to `gsap.ticker` with `ScrollTrigger.update`.
- **Headline Word Reveal**: GSAP + ScrollTrigger animates display headlines word-by-word (`y: 26`, `opacity: 0`, `stagger: 0.055`, `ease: "power3.out"`) with `prefers-reduced-motion` guard.
- **Cards & Interactive Micro-motion**: Motion (`motion/react`) spring entrances (`stiffness: 260, damping: 24`), tactile hover lift, active pipeline water-flow pulse, and adaptive navbar shrink-and-float on scroll.
- **Ambient Liveliness**: Organic drifting water-caustic botanical aura behind the hero stage, gently breathing mascot Vegi, and live sensor sparklines/gauges so the workspace feels genuinely alive without visual noise.

## Icons
- **Library**: Phosphor Icons (`@phosphor-icons/react`) using `duotone` for primary stage/telemetry identity and `regular`/`bold` for compact UI actions. No Lucide default icon look, no emojis as structural UI icons.
