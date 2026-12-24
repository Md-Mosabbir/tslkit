# Third-party notices

## Frameslice

Most components come from Frameslice (https://github.com/Md-Mosabbir/frameslice), MIT, by the same author:
the hill-road prop kit (`registry/props/`, `registry/lib/builder.ts`), Beacon Island's bots, Clinker, items, gems and
landmarks, and the jeep body.

## Jeep World

The tornado, explosion, leaves, wind lines, contact shadow, farm, balloon, wonders, grounds and the other components that
say so in their credit come from the game Jeep World (https://github.com/Md-Mosabbir/jeep-world), by the same author.

## folio-2025 by Bruno Simon

Source: https://github.com/brunosimon/folio-2025 (MIT).

- `registry/vehicles/jeep-body.ts` follows the layout of his car (a painted body on a dark chassis, wheels outside the
  body under their own guards, lamps as glowing faces). The shape, proportions and colours are original; no geometry
  was copied.
- The bench, bricks, crates, bowling set, cones, outhouse, lanterns and cookie stand in `registry/props/` are original
  shapes inspired by the objects in his world; no geometry was copied.

Ported from his code (through Frameslice's ports, which keep his formulas and constants):

- `registry/lib/folio.ts`: his seeded random (Alea, as in seedrandom), his perlin texture (Noises.js), his wind
  (Wind.js) and his default material's shading (Materials.js / Lighting.js).
- `registry/nature/trees.ts` and `registry/nature/folio-data.ts`: his leaf balls, foliage SDF, leaf colours, flowers,
  and his oak, birch and cherry trunk models and leaf positions, decoded from his glTF files (Trees.js, Foliage.js,
  Bushes.js, Flowers.js).
- `registry/nature/grass.ts`: his grass (Grass.js).
- `registry/nature/water.ts`: his water surface ripples and shore line (WaterSurface.js).
- `registry/fx/lightning.ts`: his lightning strikes (Lightnings.js, Geometries/LineGeometry.js).
- `registry/fx/rain.ts`: his rain and snow lines (RainLines.js).
- `registry/fx/fireflies.ts`: his fireflies (PoleLights.js, Materials.js).
- `registry/fx/boost-trail.ts`: his boost trails (Trails.js).
- `registry/fx/tornado.ts` and `registry/fx/tornado-shape.ts`: the look of his tornado's funnel (VisualTornado.js). The
  torn dust in `registry/fx/tornado-smoke.ts` follows the beam of his altar (AltarArea.js).
- `registry/fx/explosion.ts`: his ball of fire and its shader (Fireballs.js).
- `registry/fx/leaves.ts`: the behaviour of his leaves (Leaves.js).
- `registry/fx/wind-lines.ts`: his wind lines (WindLines.js, WindLineGeometry.js).

```
MIT License

Copyright (c) 2025 Bruno Simon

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

## Too Close

Source: https://github.com/spawnite/arcade/tree/main/too-close (code under MIT No Attribution, which asks for no credit;
given anyway). No model, texture or sound of it is used. The outlines of the barn, silo, grain bin, wind pump, bale and
power poles (`registry/props/`), the contact shadow, and some ideas of the tornado (it leans the way it goes, farm things
fly round in it, a ring of strokes on the ground, a cloud that comes down round it in steps) follow its code, rebuilt in
our own shapes and flat colours.

## three.js example: tornado

The swirl of dust on the ground in `registry/fx/tornado-smoke.ts` follows the floor of three.js's
`examples/webgpu_tsl_vfx_tornado.html` (MIT, © three.js authors).
