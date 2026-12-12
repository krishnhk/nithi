# NITHI visual screen flow

- `nithi-screen-flow-complete.png`: all 11 flows on one canvas (a `.pdf` of it is generated, not committed).
- `sections/section-N.png`: one image per flow (2x). Generated, not committed.
- `nithi-screen-flow.drawio`: editable in diagrams.net (screens, arrows, outlines, labels are separate objects).
- `screens/`: the 100 raw screenshots (390x844, web build, sample data). Generated, not committed.
- `tools/`: scripts that captured and composed everything. They need `puppeteer-core`, Chrome and `npx expo start --web --port 8099`. Edit `layout.mjs` to change the flows, `capture.mjs` to re-shoot screens.
