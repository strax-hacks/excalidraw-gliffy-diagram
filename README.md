# excalidraw-gliffy-diagram

OpenCode skill + repo bootstrapper for an Excalidraw → SVG/PNG/Gliffy diagram workflow.

## What you get

- An OpenCode **skill**: `diagram-workflow`
- A **bootstrap** path to add the required toolchain into any repo:
  - `tools/diagrams/*`
  - `docs/diagrams/README.md`
  - output folders are gitignored

## Install (global / user-level)

OpenCode discovers global skills in:

- `~/.config/opencode/skills/<name>/SKILL.md`

So to install manually:

```bash
mkdir -p ~/.config/opencode/skills/diagram-workflow
curl -fsSL \
  https://raw.githubusercontent.com/strax-hacks/excalidraw-gliffy-diagram/main/skills/diagram-workflow/SKILL.md \
  -o ~/.config/opencode/skills/diagram-workflow/SKILL.md
```

Then, in any repo, you can tell the agent to use `diagram-workflow`.

### Alternative: add a global skill search URL

OpenCode supports `skills.urls` in config. It expects a static endpoint like:

- `https://example.com/.well-known/skills/`

If you serve this repo via GitHub Pages, you can point `skills.urls` at your Pages base URL.

## Optional: remote skill discovery (.well-known)

This repo also mirrors the skill under:

- `.well-known/skills/diagram-workflow/SKILL.md`

If you host this repo on GitHub Pages (or any static host), you can add that base URL to:

`opencode.json` → `skills.urls`.

## Bootstrapping into a repo

Once the skill is installed, ask:

- “bootstrap diagram-workflow into this repo”

It should copy files into the current repo and then you can run:

```bash
./tools/diagrams/render-diagrams.sh
```

## What “bootstrap” means

The skill’s bootstrap instructions are designed to copy these files into whatever repo you’re currently in:

- `tools/diagrams/*`
- `docs/diagrams/README.md`

And to add these `.gitignore` entries if missing:

- `docs/diagrams-rendered/`
- `docs/diagrams-drawio/`
- `tools/diagrams/node_modules/`
