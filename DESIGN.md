---
name: Likenoother Studio
description: Sculptural, made-to-order objects printed slowly in Bangkok.
colors:
  cream: "#f4f1ea"
  paper: "#f4f1ea"
  ink: "#171717"
  red: "#b21f35"
  yellow: "#f2b521"
  blue: "#07566d"
  grey: "#c8c4bc"
  muted-text: "#62605b"
typography:
  display:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(62px, 7.5vw, 118px)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "-0.065em"
  editorial-headline:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(70px, 9vw, 135px)"
    fontWeight: 500
    lineHeight: 0.82
    letterSpacing: "-0.07em"
  title:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(25px, 3.2vw, 34px)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.18em"
rounded:
  none: "0px"
  thumbnail: "3px"
  circle: "50%"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "18px"
  lg: "30px"
  xl: "70px"
  touch: "44px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "18px 20px"
    height: "52px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 16px"
    height: "44px"
  filter-chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  filter-chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  product-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "18px"
  input-underline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "8px 0"
    height: "44px"
---

# Design System: Likenoother Studio

## Overview

**Creative North Star: "The Editorial Object Studio"**

Likenoother presents functional lighting and objects as collectible design. The interface uses the discipline of an editorial catalogue—large typographic statements, measured labels, thin rules, and generous negative space—while keeping the product itself tactile through warm photography and sculptural color.

The system is intentionally restrained at rest. Cream paper, black ink, and a single typographic voice create a quiet stage; red, yellow, and blue appear as deliberate signals for emphasis, process, and action. The visual world is persuasive and image-led, but the shopping path remains direct: browse, choose a variant, add to bag, and check out.

**Key Characteristics:**

- High-contrast editorial scale with compressed display headlines.
- Warm paper surfaces and ink typography as the default canvas.
- Color accents used as punctuation, not decoration everywhere.
- Image-first product browsing with short, uppercase metadata.
- Pill-shaped actions against mostly square editorial containers.
- Flat-by-default surfaces with depth supplied by photography and restrained shadows.

## Colors

The palette is a warm-paper neutral system punctuated by a studio red, mustard yellow, and deep teal-blue. Product colors may vary freely inside the catalogue; the interface palette should remain recognizable.

### Primary

- **Studio Red** (`#b21f35`): The primary expressive accent for italic headline phrases, new badges, hover states, and brand-led emphasis.
- **Ink Black** (`#171717`): The primary action and type color; it carries the strongest functional contrast.

### Secondary

- **Mustard Signal** (`#f2b521`): A warm highlight for taglines, status moments, and selected brand details.
- **Bangkok Teal** (`#07566d`): A cool counterpoint used for announcements, process surfaces, focus rings, and editorial status states.

### Neutral

- **Warm Paper** (`#f4f1ea`): The default page and card surface.
- **Studio Grey** (`#c8c4bc`): A quiet media-stage fallback and neutral object background.
- **Muted Text** (`#62605b`): Supporting copy, descriptions, and secondary metadata.

### Named Rules

**The Accent Rarity Rule.** Keep the paper-and-ink base dominant. Red, yellow, and blue should make a specific message or state more memorable, not compete with the object being sold.

## Typography

**Display Font:** Helvetica Neue (with Helvetica, Arial, sans-serif fallbacks)

**Body Font:** Helvetica Neue (with Helvetica, Arial, sans-serif fallbacks)

**Character:** The current implementation uses one pragmatic sans-serif stack across all roles. Editorial contrast comes from scale, weight, tracking, and italic emphasis rather than a separate serif family; this keeps the storefront crisp and contemporary.

### Hierarchy

- **Display** (700, `clamp(62px, 7.5vw, 118px)`, `0.92` line-height): The homepage hero statement and other identity-defining moments.
- **Editorial headline** (500, `clamp(70px, 9vw, 135px)`, `0.82` line-height): Collection and section introductions.
- **Title** (700, `clamp(25px, 3.2vw, 34px)`, `1.08` line-height): Product names and high-priority object labels.
- **Body** (400, `16px`, `1.55` line-height): Product descriptions, process explanations, and supporting narrative.
- **Label** (400, `11px`, `0.18em` tracking, uppercase where used): Eyebrows, navigation, availability, and compact metadata.

### Named Rules

**The Split Voice Rule.** Let the sans-serif carry facts and structure; use italic emphasis for the human or atmospheric half of a statement. Do not introduce another display family without a clear brand reason.

## Layout

Desktop layouts use wide editorial gutters, generally `4vw`, with a centered header and a two-part hero. The homepage hero gives the copy approximately 45% of the width and the image approximately 55%, letting the product environment carry equal visual authority. Collection pages use an editorial hero, a compact filter/search row, and a four-column product grid on wide screens.

The layout becomes intentionally simpler rather than merely smaller. Around `1050px`, catalogue grids move toward two columns and product pages become image-first. Around `700px`, the header collapses to a menu, collection tools stack, product cards become browse-first, and product detail pages use a square gallery followed by the purchase panel. Interactive controls preserve at least a `44px` touch target on small screens.

**The Framed Catalogue Rule.** Keep the content framed by calm outer gutters and clear horizontal rules. Let the product image establish the rhythm; do not fill every gap with UI chrome.

## Elevation & Depth

This is a flat-by-default system. Paper and ink surfaces sit directly against one another, while depth comes from object photography, tonal media backgrounds, and occasional state-based shadows. Shadows are reserved for floating or dimensional things such as the mobile menu, cart drawer, and sculptural hero object.

### Shadow Vocabulary

- **Object depth:** `inset 30px 8px 40px rgba(255,255,255,.16), 20px 38px 60px rgba(85,34,16,.28)` for the homepage sculptural object.
- **Drawer lift:** `-24px 0 70px #17171766` for the mobile menu entering from the edge.
- **Image lift:** Low-opacity product shadows inside visual cards; never a generic card shadow.

### Named Rules

**The Flat-By-Default Rule.** Surfaces are flat at rest. A shadow must explain movement, object volume, or a floating layer; it should not be used to make every card look like a separate tile.

## Shapes

Editorial containers and media frames are mostly square-cornered and separated with one-pixel rules. Actions, filter chips, quantity controls, and status badges use pill or circular geometry. Color swatches are circular; product thumbnails use a restrained `3px` radius. The contrast between rigid frames and soft action silhouettes is a signature of the system.

## Components

### Buttons

- **Shape:** Primary actions are pill-shaped (`999px`); quiet text actions may use an underline instead.
- **Primary:** Ink background with paper text, uppercase label, compact tracking, and generous vertical padding (`18px 20px`). Used for Add to Bag and Secure Checkout.
- **Hover / Focus:** Primary actions shift to Studio Red on hover. All interactive elements use a visible blue focus outline with `3px` offset.
- **Secondary / Ghost:** Transparent paper-surface buttons use a one-pixel ink outline and the same pill silhouette. Editorial links may be represented by a thin underline and directional arrow.

### Chips

- **Style:** Filter chips are outlined pills with compact uppercase labels and a `44px` minimum height.
- **State:** The selected filter fills with Ink Black and switches to Warm Paper text; unselected chips remain transparent with an ink outline.

### Cards / Containers

- **Corner Style:** Product media and catalogue cards are square; only small thumbnails and interactive controls are rounded.
- **Background:** Warm Paper for the card shell; neutral grey or product-specific tones for media.
- **Shadow Strategy:** Use the Elevation vocabulary only for object depth or state. Product cards should not become generic floating tiles.
- **Border:** One-pixel rules organize grids, sections, and form rows.
- **Internal Padding:** Product metadata starts around `18px`; compact mobile card metadata uses `12px`.

### Inputs / Fields

- **Style:** Transparent fields with an underline rather than a filled rectangle. Search and newsletter inputs are intentionally quiet so the prompt and result remain primary.
- **Focus:** Use the blue focus ring (`2px` with `3px` offset) and preserve the underline; never rely on color change alone.
- **Error / Disabled:** Keep the field in the layout, explain the recovery path in adjacent copy, and reserve Studio Red or Mustard Signal for the state message.

### Navigation

- **Desktop:** A centered uppercase nav sits between the logo and right-side Search, Bag, and menu actions. Header height is approximately `74px` after brand overrides.
- **Mobile:** The header keeps the logo centered and exposes a `44px` menu target plus a `44px` bag target. Menu and search are full-height modal surfaces with focus trapping and Escape-to-close behavior.
- **Active behavior:** Navigation is quiet by default; hover uses an underline or a tonal shift rather than a large animation.

### Cart Drawer

The cart is a right-edge floating surface with a dark scrim, a clear bag count, product thumbnails, quantity controls, and a single View bag & checkout action. It should remain a task surface: concise, scannable, and never visually louder than the product page.

## Do's and Don'ts

### Do:

- **Do** keep Warm Paper as the dominant background and Ink Black as the primary reading/action color.
- **Do** use large type to establish section hierarchy before adding more UI.
- **Do** preserve the 44px touch-target floor on mobile controls.
- **Do** pair every product image with descriptive alternative text and a clear product/variant label.
- **Do** use one clear action per decision point: Explore, Add to Bag, View bag, or Secure checkout.
- **Do** use Studio Red, Mustard Signal, and Bangkok Teal as deliberate signals with a reason.

### Don't:

- **Don't** turn the catalogue into a grid of identical floating cards with heavy shadows.
- **Don't** introduce a second decorative font without a specific editorial role.
- **Don't** let long product names or variant labels collide with controls at compact widths.
- **Don't** use vague action labels when the action can be named directly; prefer Subscribe, Add to Bag, or Secure checkout.
- **Don't** hide loading or error states without preserving layout and explaining what is happening.
- **Don't** use the Journal as an unannounced primary navigation destination while it is intentionally kept hidden from the public shell.
