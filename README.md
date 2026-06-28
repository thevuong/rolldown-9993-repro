# Reproduction: `__commonJSMin is not a function` (rolldown/rolldown#9993)

The runtime CJS-interop helper (`__commonJSMin`) is lifted into an **entry chunk**
and re-imported by a sibling chunk that ESM evaluates *before* the entry body runs,
so the helper is still uninitialized at the call site:

```
TypeError: __commonJSMin is not a function
```

## Run

```bash
npm install
npm run repro      # builds, then runs dist/entry-2.js → throws
```

## Module graph (minimal)

- `src/node4.cjs` — CJS, **entry-1**
- `src/node3.cjs` — CJS, **entry-2**; does `require('./node5.js')`
- `src/node5.js` — plain ESM, deliberately **outside** the chunk group's `test`
- group `v` matches `node[0-4]`, with `codeSplitting.includeDependenciesRecursively: false`

## What rolldown emits (1.1.1 – 1.1.3)

`__commonJSMin` is defined in **entry-2** and exported, then imported by **entry-1**;
entry-2 imports entry-1 at its top → circular init:

```js
// dist/entry-1.js
import { r as __commonJSMin /*…*/ } from "./entry-2.js";
var require_node4 = /* @__PURE__ */ __commonJSMin((exports) => { … }); // top-level call → throws

// dist/entry-2.js
var __commonJSMin = (cb, mod) => () => …;          // assigned only when entry-2 body runs
export { … __commonJSMin as r };
export default require_node3();
```

Running either entry throws because the importer evaluates first:

- `node dist/entry-1.js` → `TypeError: require_node3 is not a function`
- `node dist/entry-2.js` → `TypeError: __commonJSMin is not a function`

## Affected versions (bisect)

| rolldown | result |
| --- | --- |
| 1.0.3 | ✅ ok (helper in a dependency-free leaf chunk) |
| 1.1.0 | ✅ ok |
| **1.1.1** | ❌ regression introduced here |
| 1.1.2 | ❌ (originally reported) |
| **1.1.3** (latest) | ❌ still broken |

## Expected

The `__commonJSMin` / `__commonJS` helper must be initialized before any consumer —
inlined into the chunk that needs it, or kept in a dependency-free leaf module (as
1.0.3 emitted) — never lifted into an entry chunk that imports its own consumers.
