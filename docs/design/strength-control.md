# Strength Control

How hard Purgis filters this site, set from the popup. Other popup parts are in [Components](components.md).

## MV3 (Purgis Lite)
One panel with a 12px/600 muted title and a two-way segmented control (Basic, Optimal) on a Well track with 3px padding. The selected segment is a raised Segment Thumb with the Lift shadow, a 2px Teal ring, Teal Text and a check mark, so the choice does not rest on colour alone. A 12px muted hint under the control says what the selected mode does ("Basic: stops ads and trackers, no permission needed"; "Optimal: also hides ads on the page, using the read permission for this site").

When the read permission for the site is still missing, the Optimal segment carries a lock mark and a note says that pressing it asks for the permission; the note changes if the browser refused it.

A site already set to Complete shows no selected segment and the hint says it runs in Complete; pressing Optimal moves it to Optimal. "Off" is not a third segment: the power button sets it.

Only the selected segment (the first, when off, and Optimal at Complete) is a Tab stop. Arrow keys, Home and End move the focus and Space or Enter applies it, because applying Optimal can open a browser permission dialog.

## MV2 (Purgis)
The per-site switches sit in a closed disclosure ("Fine-tune this site", a bordered button row; it is closed every time the popup opens). Inside, "On by default" holds Hide ad spaces and "Block only when needed" holds Block pop-ups, Block large media, Block web fonts and Block JavaScript (with a note that some pages stop working). A switch is on when what its caption says is in effect. The stored `no-cosmetic-filtering` value means the opposite of "Hide ad spaces", so `popup-fenix.js` inverts that one for display only and the stored value stays compatible with upstream.

Each is a 36px row with an icon, a caption, an optional 12px count and a 34 by 20px pill track. The track is Resting Grey when off and Purgis Teal when on, and the icon of an active switch turns Teal Text.

A change to a switch is stored at once, whether it is made in the popup or with a keyboard command (toggle cosmetic filtering, toggle JavaScript); only the dynamic-filtering rules stay temporary until saved. The relax-blocking-mode command stays a temporary change as upstream does. When protection is off, the groups dim.
