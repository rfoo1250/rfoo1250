# Keyboard accessibility fixes

Preserve the existing brand palette and brown/gold focus rings. Respect Safari's native Tab preference; native links remain links.

- [x] Use native home links and menu buttons, with named navigation landmarks, expanded state and Escape focus return, on both portfolios and all three hobby pages.
- [x] Add skip links and main landmarks to all five pages.
- [x] Move focus to the destination heading for intercepted section navigation without disrupting smooth scrolling.
- [x] Show resume preview feedback on keyboard focus.
- [x] Label Journey dialogs and provide a visible Close button with initial focus. Preserve native modal focus containment and return.
- [x] Place the white cross close control at the viewport's top right, outside the scrolling detail card but inside the native dialog, with a spoken label and phone safe-area spacing.
- [x] Provide persistent live regions for contact form results.
- [x] Add runnable markup and interaction checks and document manual checks in [the development guide](../how_to_dev.md#accessibility-checks).
- [ ] Verify visually in Safari at desktop and phone widths, and with VoiceOver. The browser access host was unavailable during implementation; automated checks use a DOM substitute.

This covers the identified keyboard/navigation gaps, not a complete accessibility audit. No new dependencies are required.
