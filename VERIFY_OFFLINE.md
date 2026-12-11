# Offline verification

With the network disabled, test the release ZIP’s `index.html` and `index.self-extract.html` (under `dist/` in a local build).

1. Open the file directly with `file://`.
2. Confirm the UI loads, the top-left album icon matches `assets/favicon.svg`, and language switching works.
3. Add at least three local JPEG/PNG/WebP images. Confirm the post-add feedback shows the count, recent thumbnails, and a clear next-step action.
4. Open Organize. Confirm each card has a selection control and a delete button, without up/down ordering buttons.
5. Select multiple images and drag a non-button area on a selected card. On a phone, hold the card briefly before moving it. Confirm the selected cards keep their relative order.
6. Use bulk delete and Undo and confirm the selected images are restored.
7. Choose **Keep originals / そのまま入れる**. Confirm WebP-only size/quality controls are hidden and prepare the images.
8. Generate a viewer HTML, download/extract a current image from it, and compare the extracted bytes with the source file. They should be identical in Keep originals mode.
9. Choose **Make lighter with WebP / WebPで軽量化**. Confirm maximum long edge defaults to **Original size**. Select **Custom**, try values outside 320-16384 px, and confirm they are normalized into the allowed range.
10. Prepare images in WebP mode and confirm per-image sizes and totals update. Change WebP settings and confirm prepared results are invalidated until prepared again.
11. Confirm the generated-HTML favicon picker exposes four SVG presets. Add a custom raster/SVG image and confirm a preview appears.
12. Edit the output filename and generate the viewer HTML.
13. Open the generated viewer with the network still disabled and confirm the selected favicon appears.
14. Confirm thumbnails, previous/next, keyboard navigation, swipe when unzoomed, zoom controls, and slideshow.
15. On a touch device, pinch the main image with two fingers to zoom and then pan with one finger.
16. Enter fullscreen and confirm the thumbnail sidebar is hidden. Exit fullscreen and confirm it returns.
17. In the viewer, open More and save the current image. Confirm a converted image has the `.webp` extension and an unchanged image keeps its original extension.
18. In developer tools, confirm there are no external network requests and the CSP keeps `connect-src 'none'`.
