import { rolldown } from "rolldown";

const bundle = await rolldown({
  input: {
    "entry-1": "src/node4.cjs",
    "entry-2": "src/node3.cjs",
  },
  preserveEntrySignatures: "allow-extension",
});

await bundle.write({
  dir: "dist",
  format: "esm",
  codeSplitting: {
    // With `includeDependenciesRecursively: false` the runtime helper module is
    // not pulled into the matched group chunk, so rolldown lifts `__commonJSMin`
    // into one of the *entry* chunks and has the sibling entry import it back —
    // producing a circular ESM init where the helper is still uninitialized.
    includeDependenciesRecursively: false,
    groups: [{ name: "v", test: "node[0-4]" }],
  },
});

await bundle.close();
console.log("built dist/");
