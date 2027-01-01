# Security Policy

## Supported version

Security fixes target the latest version on the default branch.

## Reporting a vulnerability

Do not publish sensitive vulnerability details in a public issue. Use the repository owner's private security reporting channel when available.

Include:

- Affected commit or version.
- Reproduction steps.
- Expected and actual behavior.
- Security impact.
- A minimal test file when file parsing is involved.

## Trust model

The default template is a static browser application with no backend. Its primary protections are:

- No runtime network connection (`connect-src 'none'`).
- Explicitly pinned and embedded third-party files.
- SHA-256 records in the generated dependency manifest.
- No analytics, telemetry, remote fonts, or silent update checks.
- User-initiated downloads rather than automatic uploads.

A generated HTML file is executable code. Distribute it through a trusted channel and verify hashes for high-trust workflows.

## Input files

**Open saved HTML** reads album metadata and image data as text without executing the selected document. Files over 250 MB require confirmation before the full read. This warning cannot guarantee enough free memory. The editor accepts JPEG, PNG and WebP declarations for full images and uses a matching download extension. Older entries without a declared type default to WebP. Before replacing an album, the editor checks each full image and thumbnail for a supported raster signature and asks the browser to decode it. Legacy PNG output mislabeled as WebP is restored as PNG. An unsupported or unreadable payload is rejected without replacing current edits. Successful decoding does not authenticate the file, guarantee metadata accuracy, or protect against defects in the browser’s image decoders. Opening an HTML file directly in a browser runs its scripts.

Applications created from this template may parse untrusted local files. Implementations should:

- Validate type, size, and structure before expensive processing.
- Avoid unbounded allocation or recursion.
- Handle malformed data without exposing stack traces to users.
- Release Blob URLs, workers, canvas resources, and large buffers.
- Make destructive transformations reversible where practical.
- Never upload a selected file unless the product explicitly requires it and the user is clearly informed.

A failed WebP conversion can leave an original photo in the generated album. Original bytes may include EXIF and GPS metadata. Check the save-step warning before sharing; this app is not a metadata scrubber.

## Dependency review

Before adding or upgrading a package:

- Confirm the package identity and exact version.
- Review its license and required notices.
- Inspect the browser bundle and package scripts.
- Confirm every runtime support asset is embedded.
- Rebuild with a clean cache.
- Test with the network disabled.
