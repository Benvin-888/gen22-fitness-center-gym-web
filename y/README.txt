GEN 22 FITNESS CENTER — SELF-CONTAINED WEBSITE
===============================================

PAGES
-----
index.html     Home
about.html     About
programs.html  Programs
gallery.html   Social gallery (Instagram + TikTok only)
contact.html   Contact

Each page contains its own HTML, CSS and front-end JavaScript in one
self-contained .html file. You can open and edit each page independently.
The common brand styles and navigation behavior are embedded in every page.

IMAGES
------
The original stock image URLs have been restored on the non-gallery pages.
They are intentionally left in place so you can replace any image URL you
do not want. The original GEN 22 logo is preserved in assets/.

GALLERY
-------
The Gallery page contains only:
- Instagram profile embed for https://www.instagram.com/gen_22_fitness/
- TikTok creator profile embed for https://www.tiktok.com/@gen22.fitness.center

The Instagram embed requires a public profile with embedding enabled and
may be affected by Instagram/browser privacy settings. TikTok loads its
official creator embed script. Direct social profile links remain available.

MOBILE NAVIGATION
-----------------
The mobile hamburger menu has an accessible expanded state, animated icon,
outside-click close, Escape-key close, link-click close, and responsive
full-height navigation panel.

COLOURS
-------
White is dominant, racing red (#E5232E) is the accent, and charcoal is used
sparingly for text and selected contrast.

DEPLOYMENT
----------
The existing Cloudflare Pages functions and wrangler.toml are retained for
the optional Instagram API integration. The visible profile embed does not
require the API. Never put Instagram passwords or access tokens in client
HTML or JavaScript.
