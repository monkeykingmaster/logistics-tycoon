# Russia map asset

`russia.svg` is taken from Wikimedia Commons:
[`File:Russia_edcp_location_map.svg`](https://commons.wikimedia.org/wiki/File:Russia_edcp_location_map.svg).

License: CC BY-SA 4.0 (most location_map.svg files in this Wikimedia
namespace; check the file page for the exact terms). Attribution: Wikimedia
Commons contributors.

It is loaded by `MapScene` as a background image and rasterized by Phaser at
runtime. Cities and routes are drawn on top using the existing
`latLonToMap` rectangular projection — alignment with the SVG is approximate
(the SVG uses an EDCP / equidistant cylindrical projection).
