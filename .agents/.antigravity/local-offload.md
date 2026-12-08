# Local Qwen Offloading Rules (`local-qwen` MCP)

Note: `.antigravity/rules.md` takes precedence over this file (never offload `src/engine/` or `src/types/`).

1. **Always pass `reference_files`, never paste code or exact string literals.**
   When calling `generate_file` or `edit_file`, keep `instruction` under 150 words. Point `reference_files` at `src/types/pn.ts`, `docs/CLINICAL_SPEC.md`, and an existing test/component as a style example.
2. **Do NOT read back the generated file immediately.**
   Run `npx tsc --noEmit` or `npx vitest run <file>` first. Only inspect the file if typecheck or tests fail.
3. **Concurrency limit:** Run up to 2 concurrent `local-qwen` calls at a time (never more than 2).
4. **High-ROI tasks to delegate:**
   - Unit test suites (`*.test.ts`)
   - Static data/formulary JSON arrays and lookup tables
   - Mechanical UI/ARIA/Tailwind scaffolding once types/specs exist
5. **Keep in cloud (do NOT delegate):**
   - Architecture, `src/types/`, `src/engine/`, and `docs/CLINICAL_SPEC.md`
   - Small surgical edits (<30 lines) or multi-file debugging
6. **Thinking toggle:** Leave `enable_thinking: false` for boilerplate, JSON, and tests. Set `enable_thinking: true` only for complex math/logic modules.