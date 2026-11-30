# Personalized ticket revision

The user's ticket sketch replaces the earlier 50/50 cyber board direction. Guest entry and a three-piece tear interaction are the central experience. Keep the existing portfolio fonts; cream ticket, muted green ground, dark green ink, gold route. No portfolio navigation.

Six fields follow the sketch: full name, origin, event, date, destination, degree. December 12, 2026 is transcribed from the sketch. Destination label is University of South Florida. Origin is a resolved city with explicit selection for multiple matches. Approximate distance is city center to Tampa.

Visual review: native headless Chrome screenshots at 1440, 768 and 390px. Form, ticket, actual live location lookup, origin tile loading, Tampa map and portrait checked. All six fields visible and no horizontal overflow at all three widths. Mobile rearranges the photo stub below the ticket. Origin uses a grayscale street map; destination uses supplied silhouette reference. The single invitation layout and supplied photo/map take precedence over the skill's multi-section and picture-count requirements. Servers were restarted only when subsequently requested by the user.

Automated checks cover the entry heading, cover/reveal, split-piece markup, six fields and two maps, no-result/network errors, ambiguity selection and distance/projection edges. Build passes. No deployment.

## City-border and inline-form revision

The visitor sees the form inside the ticket from the beginning; no intermediate page or cover. The left tear control validates and submits the form, then reveals the pass in the same ticket. Ambiguous city names stay in place with a choice field. Ticket centered with maximum width 1180px.

Replaced street tiles and reference raster with true city-boundary polygons rendered through the same JavaScript SVG component. Tampa comes from the official city GIS service; Ho Chi Minh City from OSM relation 1973756. Both are bundled to avoid network delays for common guests. Other cities use the documented VK Maps Overpass endpoint, with cached requests and a retry state. The default German OSM endpoint returned 502; the old Kumi endpoint timed out; neither is used. No generic geocoding endpoint has been introduced.

Browser checks at 1440, 768, and 390px: same ticket width and position before and after reveal, no horizontal overflow, all six fields, two SVG boundaries, no street-map tiles. Opened and reviewed all desktop/mobile screenshots. Form and tear strip are on the ticket on mobile as well. Nine focused tests and production build pass.
