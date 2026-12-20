# oss-matt

Matt Pocock's engineering & productivity skills, vendored from
[github.com/mattpocock/skills](https://github.com/mattpocock/skills) (MIT).
The current vendor snapshot is upstream tag `v1.2.3` at commit
`6acc160e4e0cd062dbbbd7a1b26ae92855edf07e`.

The skills are checked in verbatim rather than pulled from an external marketplace,
so they flow through the same `.plugins-catalog.yaml` + `bin/builder plugin-sync-check`
generation as first-party plugins. `oss-matt` is enabled by default for every engineer
on Claude Code (`.claude/settings.json` `enabledPlugins`) and Codex (the `codex-plugins`
step in `bin/local-setup`), and for PSI complex-task runs on both Claude and Codex.

Skills surface in the agent UI under this plugin's name, e.g. `oss-matt:tdd`.

## Updating from upstream

1. Clone `github.com/mattpocock/skills`, check out the latest released tag, and copy
   each directory declared in the tag's `.claude-plugin/plugin.json` `skills` list
   into `skills/<name>/`, flattening upstream's `skills/engineering/*` and
   `skills/productivity/*`. Do not vendor unreleased content from upstream `main`.
2. Re-apply the local deltas below.
3. Bump `version` in `plugin.yaml` so Claude Code loads the new content instead of a
   cached copy.
4. Run `bin/builder plugin-sync-check` to regenerate the marketplace files and the
   per-surface manifests. Do not hand-edit `.claude-plugin/plugin.json` or
   `.codex-plugin/plugin.json` — they are generated.
5. Diff the resulting skill tree against the pinned tag. Every difference must be one
   of the documented local deltas below.

## Local deltas from upstream (re-apply on every re-vendor)

- **Dropped `setup-matt-pocock-skills` and `code-review`** and stripped their command
  references from the remaining skills. The setup skill was a one-time bootstrap for
  Matt's own issue-tracker / triage-label / doc-layout conventions and conflicted with
  repo conventions (bare `gh`, `CLAUDE.md`-as-canonical); the dependent skills fall
  back to their documented local-markdown tracker default instead. `code-review`
  overlaps with the repo's own review skills and depended on configuration created by
  the dropped setup skill. Do not restore either skill or their references during an
  upstream update.
- **Adapted CLI references to this repo**: bare `gh` examples and invocations (e.g.
  in `triage` and `wizard`) were switched to `bin/gh` per the root `AGENTS.md`.
- **Patched the vendored wizard shell library**: removed its unused `RED` color variable
  for AGI's shellcheck gate, and redirect each browser opener individually so the manual
  URL warning remains visible when no opener is installed.
- **Skill names left as the upstream bare names** (e.g. `tdd`, not `oss-matt/tdd`); the
  `(oss-matt)` plugin label already provides provenance.
- **Excluded from the `oxfmt` fixer** via `.lefthook.yaml` — the `SKILL.md` files are
  LLM prompts that the formatter would corrupt (escaping characters the model then reads
  literally) and reformatting would drift from upstream.
