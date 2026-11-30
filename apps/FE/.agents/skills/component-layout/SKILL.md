---
name: component-layout
description: Organize FE code by separating presentational from stateful components. Use when creating, moving, splitting, or refactoring components in apps/FE. Triggers on "dumb vs smart", "features", "containers", "components folder", "providers folder", "feature folder", "split component".
---

This project organizes frontend components into three top-level folders under `apps/FE/`.
Separate presentational (dumb) components from stateful feature slices, and keep context
providers separate. This is project-specific to `apps/FE` — do not apply this structure to
projects that don't use it.

## Three top-level folders

- `apps/FE/components/` — **dumb / presentational**. Stateless, no hooks, no data fetching.
  Only renders props. Base primitives live in `apps/FE/components/ui/` (button, card, badge,
  skeleton, …). The majority of components in the project must be dumb.
- `apps/FE/features/` — **stateful feature slices**. Every entry under `features/` is its
  own feature folder owning state and behavior: hooks, SWR queries/mutations, Zustand stores,
  react-hook-form, etc.
- `apps/FE/providers/` — React context providers (e.g. theme provider).

## Imports

- Dumb components: `@/components/...`
- Feature slices: `@/features/...`
- Providers: `@/providers/...`

## Feature folders (molecule pattern)

Every feature lives in its own folder under `apps/FE/features/` (no loose files mixed
alongside folders). When a child component is only ever used by one feature, keep it inside
that feature's folder:

```
features/<feature>/
  <entry>.tsx                   # stateful feature entry (organism)
  components/<child>.tsx        # child molecule, only used by this feature
  hooks/<hook>.ts               # feature hooks (one per operation)
```

Examples from this repo:
- `features/board/board.tsx` with its children `features/board/components/board-content.tsx`,
  `board-column.tsx`, and `ticket-card.tsx`.
- `features/theme/theme-toggle.tsx`.

When importing from a page, use the explicit file path `@/features/<feature>/<entry>`, not
barrel index files.

## Splitting

Split a component into two files when it contains multiple components that only share a
common parent — give each component its own file with all its child components inside.
