# Dashboard Sidebar

The page navigation of the dashboards of both editions. Other dashboard parts are in [Dashboard components](dashboard-components.md).

A 232px Surface column with a hairline inline-end border, fixed while the page scrolls. It holds the icon and edition name, then one 40px item per page: an icon and a 14px/600 Muted Ink label with 8px corners. Hover adds a Well fill and ink. The current page has a Teal Halo fill and Teal Text and carries `aria-current="page"`. In MV2 "My rules" is listed only while "Show features for advanced users" is on (the body gets `advancedUser`, set from the user settings when the dashboard opens and from a message the settings page posts when the switch changes); the page that is open is never hidden. The MV2 help link sits at the bottom. At 760px and below the column becomes a one-row top bar that scrolls sideways (it never wraps into several rows) and keeps only the icon from the brand; the current item is scrolled into view.
