---
title: Troubleshooting
description: Fix common problems in StencilCraft and check current development limitations.
sidebar:
  order: 4
---

## StencilCraft doesn't open

If the window fails to open, check that your graphics driver is up to date. On Linux Wayland sessions, if a window fails to initialize or file dialogs misbehave, try launching under XWayland:

```bash
WAYLAND_DISPLAY= stencilcraft
```

If you are running on a headless machine or virtual machine without a GPU, you can still use `stencilcraft-cli` for imports, kerf compensation, tiling, dry-runs and exports.

## An imported SVG looks incomplete

StencilCraft handles common SVG paths, basic shapes, groups, transforms and styles. Some advanced SVG features are still in progress:

- Complex CSS stylesheets and external `<use>` references
- Automatic `<text>`-to-outline conversion on import
- Clipping paths, masks and SVG filters

As a workaround, convert text to paths and flatten masks or filters in your vector editor (such as [VectorCraft](/apps/vectorcraft/overview/)) before importing the SVG into StencilCraft.

## Unexpected lines in a cut

1. Save a working copy with **File › Save As**.
2. Expand each row in **Operations**. Use the eye icon to isolate a pass and locate the line. Check for open strokes, duplicate shapes and engraving paths.
3. Remove unwanted geometry from the working copy. A green line labelled **Engrave** can still produce a blade movement in a cutter job.
4. Restore visibility for every intended pass. Save the edited copy, reopen **Make** and check the included path count. When you [inspect the dry run](/apps/stencilcraft/workflows/#check-a-cutter-job-without-sending-it), pass the edited file to `--in`, for example `--in "my-stencil.stencilcraft"`.

The [current botanical example](https://github.com/storytold/stencilcraft/blob/9eb57890f80e713c59907e1fc31141cadec176b0/examples/botanical-stencil.stencilcraft) has one operation with 33 closed paths. The earlier 37-object example included four open engraving lines. Two crossed the top petal of the lower flower.

## Cutters and hardware transport

Choose **Design only** in **Make** to export an SVG or DXF without connecting a device. Direct USB, serial and Bluetooth support depends on the build, operating system and machine. Check the [machine and transport notes](https://github.com/storytold/stencilcraft/blob/main/docs/machine.md) for your exact model.

If a connection drops during a job, check the cutter and material before retrying. A missing reply does not establish how much of the job the cutter received. Retrying the entire job can repeat completed cuts.

## Current limitations

The editor supports on-canvas node editing, and a browser preview exists. Some editing gestures and browser file workflows are still in development. Check small enclosed areas manually for bridges and plan for manual alignment when using registration marks.

See [ROADMAP.md](https://github.com/storytold/stencilcraft/blob/main/ROADMAP.md) and [docs/gaps.md](https://github.com/storytold/stencilcraft/blob/main/docs/gaps.md) in the repository for current progress.

## Locked or hidden shapes won't edit or export

- **Locked** shapes reject all editing commands and are skipped by selections until unlocked.
- **Hidden** shapes are excluded from SVG, DXF, G-code, tiling and cut output until made visible again.

## Still stuck?

- Ask in the [ArtCraft Discord](https://discord.gg/artcraft).
- [Report a bug on GitHub](https://github.com/storytold/stencilcraft/issues). Include your operating system, build version (or commit hash if built from source) and, if possible, a minimal `.stencilcraft` or SVG file that reproduces the issue.
