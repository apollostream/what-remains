# Parked: draft 2's credits

`cr_figure.js`, `cr_page.js`, `cr_cases.js`, `cr_footage.js` and `cr_capture.cjs` were draft 2's credits (the silent
figure, the page as a screenshot, the cases as an index). The final lock of round 3 removed their text events, so
they throw on load; nothing registers them. They were moved here from `src/scenes/` so that the scene folder holds
only scenes that load. Their import paths are as they were in `src/scenes/` and would need `../../` to run from here.
The app unit's `app_page.js` and `app_cases.js` replace the page and the cases.
