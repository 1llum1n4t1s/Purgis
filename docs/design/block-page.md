# Block Page

The page shown instead of a blocked document. MV2 (`document-blocked.html`) and MV3 (`strictblock.html`) share one stylesheet (`blocked-page-common.css`), one markup partial (`src/partials/blocked-page.html`) and `src/js/shared/blocked-page.js`. Other parts are in [Components](components.md).

One centred Lift card holding:
- a 72px Teal Halo warning badge
- the 17px headline
- the blocked URL in mono on Well
- one plain-language sentence with the reason, naming the filter lists when these are known
- the matching filter in mono on Well, always visible: it is what the user needs to find or report the cause. MV2 adds links to its lists; MV3 names the lists under each filter when many match. MV3 rebuilds the filter from the compiled rule, so its options may be written differently than in the list
- the option not to warn again
- an action row above a hairline divider

**"Back" is the primary button** (Deep Teal, 40px, 8px corners, 600 weight) and leads the row; "Close" takes its place and style when there is no page to go back to. **"Proceed" is subdued** (the neutral Hover-coloured button) and sits at the far end. Both stack full-width on mobile.
