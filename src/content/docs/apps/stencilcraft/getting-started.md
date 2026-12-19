---
title: Getting started
description: Open the botanical stencil, inspect 33 closed paths and export your first SVG without connecting a cutter.
sidebar:
  order: 1
---

## 1. Install StencilCraft

The quickest way to try StencilCraft is [ArtCraft Launcher](https://github.com/storytold/craft-launcher/releases/latest):

1. Open ArtCraft Launcher and enable **Developer Builds** if StencilCraft is not yet listed under stable releases.
2. Find **StencilCraft** and press **Install**.

To download a nightly package by hand or build from source, see [Install and update](/apps/stencilcraft/install-update/).

## Open the botanical stencil

1. Open [botanical-stencil.stencilcraft on GitHub](https://github.com/storytold/stencilcraft/blob/9eb57890f80e713c59907e1fc31141cadec176b0/examples/botanical-stencil.stencilcraft) and choose **Download raw file**. Keep the `.stencilcraft` extension.
2. In StencilCraft, choose **File › Open** and select the file. Press **F** to fit the design to the window.
3. Look for three flowers and six diamonds. Each flower has eight petals and a circular centre. The top bar should show **33 objects**.

If you see 37 objects and diagonal lines, you have an earlier copy. Download the current example before continuing.

## Inspect the design

In **Geometry**, expand **Layer 0** to find individual shapes. Select a petal to see which outline it controls. **Transform** provides alignment and rotation controls.

In **Operations**, expand the row with the scissors icon. All 33 shapes belong to one cut operation. An object can be visible on the canvas without belonging to an output operation, so check both panels when preparing your own designs.

Leave **Kerf** at **0 mm** for this exercise. For a project that needs compensation, enter the measured width and choose **Preview Kerf** to inspect the offset.

## Check the output in Make

Choose **Make →** at the top right. With **Design only** selected, the Make panel shows a **480 × 420 mm** sheet and the message **Export includes 33 of 33 visible paths**.

![The Make panel in Design only mode shows 33 of 33 visible paths, the sheet dimensions and the Export SVG and Export DXF buttons.](/assets/uploads/stencilcraft/botanical-make.png)

The number confirms which paths are included. It cannot tell you whether two lines cross. Zoom in on the lower flower and check that the petals are separate and no other line runs through them.

## Export your first SVG

1. In **Make**, choose **Export SVG** and save the file under a new name.
2. Open the SVG in your target application and check the dimensions and outlines. The sheet includes margins around the artwork.
3. Choose **← Design** to return to editing. Use **File › Save As** to keep a separate editable copy of the project.

For your own artwork, use the shape tools on the left or **File › Import**. The [example folder](https://github.com/storytold/stencilcraft/tree/main/examples) also includes a starter document, a frame and a poster.

## Next steps

- [Workflows](/apps/stencilcraft/workflows/): sheet tiling, Pathfinder, replicate, G-code profiles and connecting an AI assistant.
- [Troubleshooting](/apps/stencilcraft/troubleshooting/): common issues and current development limitations.
