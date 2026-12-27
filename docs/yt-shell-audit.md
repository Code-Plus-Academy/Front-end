# YouTube reference → FocusGram shell audit

Screenshots: YT-1/YT-2/YT-3 = YouTube home, expanded sidebar, desktop.
YT-4 = same home, collapsed icons-only mini-rail, grid reflows wider.

## Cross-image diff (observed)
| Dimension | YT-1..3 expanded | YT-4 collapsed | Rule |
|---|---|---|---|
| Header | menu+logo left, center search+mic, Create/bell/avatar right | same | persistent anchors |
| Sidebar | grouped: Home/Shorts, You>History/Playlists/Watch later, Subscriptions+Show more, More, footer links; dividers | icons-only rail | toggle collapses, content reflows |
| Chips | category strip under header, active pill, overflow chevron | same, wider | sticky strip, horizontal scroll |
| Grid | 3-col cards | 3-col, wider cards | fluid reflow on sidebar state |
| Active item | filled icon + pill background | filled icon | aria-current equivalent |

Inferred (static shots): hover scrollbar, overlay drawer on watch pages,
mini-rail tooltips, preference persistence. Not copied: YT branding, red
accent, copy, subscriptions/music/premium features, fixed pixel widths.

## Translation to FocusGram (adapted)
- Sidebar grouped: primary (Home/Explore/Create), "You" (Material,
  Messages, Saved, Notifications), footer utility (Settings,
  Help & Support) — real routes only.
- Independent sidebar scroll; divider + heading; collapsed mini-rail
  gets short stacked labels; focus-visible ring; reduced-motion;
  aria-current="page". Existing responsive/hover-overlay behaviour
  (PR #114) preserved.
- Feed: sticky category chip strip under header — All/Explore/
  Deep Bites/Quick Bites/Material/Career/Saved, active pill,
  horizontal scroll + chevron button. Brand tokens only
  (--bg/--surface/--text/--border/--color-brand-teal).
- Header already matches anchors (brand left, search on explore,
  bell/avatar right); untouched to avoid regressions.
- OpenUI limitation: installed thesysdev open-ui skill is generative-UI,
  no lookup.py/DESIGN.md reference corpus here; spec done from
  screenshots + existing tokens instead.
