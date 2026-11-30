# Ocean exploration additions

All four imported meshes are stored locally. The application does not contact the model sites at runtime.

| Model                    | Creator and source                                                                                     | Licence                                                       | Adaptation                                                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sailing galleon v1, LOD1 | [tevy](https://tevy.dev/models/galleon)                                                                | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Fictional Spanish-style wreck. Set sails removed, furled sails retained; source materials sampled into vertex colours; heeled and grounded on the reef; algae and sediment shading added. |
| Manta ray v1, LOD0       | [tevy](https://tevy.dev/models/manta-ray)                                                              | CC0 1.0                                                       | Skin evaluated into the rest mesh, source colour map sampled into vertex colours; custom wing movement and reef route.                                                                    |
| Bottlenose dolphin       | [3DAssets.dev, Ocean Giants](https://3dassets.dev/assets/ocean-giants-kit-bottlenose-dolphin-7c58b8e8) | CC0 1.0                                                       | Source mesh and materials retained; centred for swimming, travelling vertical body wave and a three-animal pod added.                                                                     |
| Fin whale                | [3DAssets.dev, Ocean Giants](https://3dassets.dev/assets/ocean-giants-kit-fin-whale-80318f37)          | CC0 1.0                                                       | Source mesh and materials retained; centred for swimming and given a slower vertical body wave.                                                                                           |

The ocean-giants source files are static posed studies. Their swimming movement is added by this application; it is not an animation supplied by the original models.

`*.mesh.gz` uses a gzip-compressed `OCN1` stream: four-byte magic, little-endian vertex count, index count and body length, followed by 40-byte vertices (position, normal, linear RGBA) and uint32 triangle indices. Geometry compression and KTX2 decoding happen during preparation; no glTF decoder is loaded in the dive.

The 16-metre Megalodon is an imaginative living reconstruction derived from the existing MIT-licensed Procedural Animals great white, with changed proportions, colour and swim cadence. It is not presented as a downloaded Megalodon model or a scientifically definitive reconstruction. The existing upstream notice is preserved in `marine-worker.js`.

The deep canyon, connecting tunnel and cave chamber are original procedural geometry. The original reef and this extension share their surface lattice at 56 metres; the canyon floor is approximately 125 metres deep. The same signed density function drives the extension's geometry and diver collision. The headlamp fades on below 49 metres and off above 45 metres; it also stays on inside the cave. Light is shaded on terrain, wrecks and the new wildlife, with distance falloff and underwater scattering.

## Terrain refinement

The canyon now follows a winding centreline approximately 140 m long on the eastern reef, with tapered ends, layered ledges, fractured walls and a varying bed. A protected support bank keeps its cut away from the Kestrel's hull. The cave has a narrow entrance leading to a tall main hall and a lower side chamber, with solid pillars and floor formations. The Megalodon route and direct entry view follow the relocated canyon.

Headlamp shading returns immediately while switched off and uses a length-clamped normalization when active. Imported wildlife and wreck shading use the same safe normalization. Zero-area extension triangles are removed before upload.
