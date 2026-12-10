# Third-party notices

Oriel is MIT, © 2026 Kurvball (see [LICENSE](LICENSE)). Some of its code comes from other projects, under their own
licenses, which this file keeps.

## t3code

`NodeMap`'s view maths, in `src/components/node-map/view.ts` (fitting the map to its width, zooming about a point,
bringing a card into view, and the nearest card in an arrow key's direction), its wheel and pinch zoom, in
`src/primitives/useWheelZoom.ts`, and the way `NodeMap` pans, zooms, fits its canvas and keeps its view when the nodes
change, in `src/components/node-map/canvas.tsx`, come from the settings map of
[t3code](https://github.com/pingdotgg/t3code) (`apps/web/src/components/settings/environmentsMap.logic.ts` and
`EnvironmentsMap.tsx`).

```text title="LICENSE"
MIT License

Copyright (c) 2026 T3 Tools Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
