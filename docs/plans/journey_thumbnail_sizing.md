# Journey thumbnail sizing

Journey thumbnails should enlarge and shrink with their existing 16:9 slots,
preserve proportions, show the full image, and keep rounded corners against the
image edges. Resume previews stay unchanged.

Use preview metadata, with loaded image dimensions as a fallback, to supply the
image aspect ratio. CSS fits the image width to the slot's aspect ratio and lets
height follow naturally. Viewport changes require no resize handler or reload.
Keep existing card layouts, thumbnail slot limits, and detail dialogs.

Validation completed: local WebKit and Chrome checks on both portfolio pages at
390, 850, 1100, 1440, and 2560 pixels, resizing the same page in both directions.
Checked real thumbnails and small portrait, landscape, and wide image fixtures
without generated variants. Images fit their slots proportionally, including
enlargement, with rounded image bounds. Inspected a WebKit card screenshot.
Sass compilation, existing accessibility checks, and diff whitespace checks passed.

Rui Heng reported that the resizing appears to work after trying the change in
Safari. The exact physical TV transition was not separately recorded.
