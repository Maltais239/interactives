# Abyssal Garden

Created by **Maksymilian Dendura (Noniv)**.


The exploration update adds a second, larger great white, a 16-metre Megalodon reconstruction patrolling a canyon about 125 metres deep, three bottlenose dolphins, a fin whale and a detailed reef manta. A fictional Spanish-style galleon lies on the northeast shelf. A tunnel in the canyon wall leads into a larger cave chamber. The headlamp fades on automatically in deep water and inside the cave. Select an animal or destination in the tracker and press **Visit selected** to begin nearby.

[Dive at the canyon](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=canyon&turtle=green) · [Cave entrance](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=cave&turtle=green) · [Spanish galleon](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=galleon&turtle=green) · [Megalodon](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=megalodon&turtle=green)

Model sources, licences and preparation changes are documented in [ASSETS.md](ASSETS.md). Run the terrain, collision and model checks with `node --test worlds/kelp-garden/tests/exploration.test.mjs` from the repository root.

Original source and project documentation are at [Noniv/abyssal-garden](https://github.com/Noniv/abyssal-garden).

This version extends the underwater world with four loggerhead turtles, three blacktip reef sharks, two great white sharks, nine goldfish, six jellyfish, four garibaldi, five kelp bass, and a school of 24 Pacific sardines. The turtle meshes use curved cross-sections in `wildlife.js`. A Web Worker generates the shark and goldfish meshes and colors on the device using [Procedural Animals](https://github.com/majidmanzarpour/threejs-procedural-animals) by Majid Manzarpour and contributors. `marine-life.js` adapts their swim tables to the kelp routes and shades the animals in WebGPU. The default dive generates its wildlife on the device. The three kelp-forest fish have species-specific body profiles, fins, colouring, and tail beats in `kelp-fish.js`.

The Alder is a fictional sidewheel steamer grounded on the southwest shelf. The dive tracker can guide you to all four wrecks. The Alder waypoint leads through the broken hull beneath its stern deck. [Dive beside the Alder](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=alder&turtle=green).

[Dive beside the Kestrel](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=tug&turtle=green), or select **WWII harbour tug** in the dive tracker. The fictional 35-metre tug lies east of the Alder in about 43 metres of water. Its raised pilothouse, single funnel and towing gear draw on the [National Park Service survey of the 1943 Army tug LT-5](https://npgallery.nps.gov/GetAsset/e9120f48-938b-4319-a008-ca0db8d77e2a). The starboard breach exposes the engine and the stern still carries its three-bladed screw. The geometry is built on the device in `harbour-tug.js`.

![The Kestrel in the kelp forest, seen from its stern quarter](kestrel-wreck.jpg)

[Dive beside the Tribal-class destroyer](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=destroyer&turtle=green), or select **Tribal-class destroyer** in the dive tracker. This fictional wreck sits in the northwest basin. It uses [Tribal-class Destroyer (1936) by kriss50](https://sketchfab.com/3d-models/tribal-class-destroyer-1936-97dce925c4044ba4aa03674289d54b4a), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This adaptation simplifies and packs the supplied GLB, removes the flag, bends the upper mast, and adds weathering and marine growth. The terrain follows the hull with drifted sediment and a shallow scour near the bow.

![Diver’s view of the Tribal-class destroyer listing into the sand in the northwest basin](tribal-destroyer.jpg)

At startup, `reef-routes.js` charts the rendered seabed, rock outcrops, props and wrecks. It checks a whole loop with clearance for the animal or school, then fits that loop into open water before the renderer and tracker use it.

The [green sea turtle preview](https://maltais239.github.io/interactives/worlds/kelp-garden/?turtle=green) starts beside one of the four turtles. It loads a local adaptation of [tevy’s Sea Turtle v1](https://tevy.dev/models/sea-turtle), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The asset retains the source mesh, skin weights, colour and normal maps, and swim and glide clips. The WebGPU renderer plays the source foreflipper stroke and articulates both rear flippers, shoulders, and neck through each turn. Stroke phase controls forward surges, and the tracker samples the same diving path and body orientation as the renderer.

The bundled worker is generated from `marine-worker-entry.js` and the upstream project at commit [c95ae493](https://github.com/majidmanzarpour/threejs-procedural-animals/tree/c95ae49346aa8e140a924376cec6cf0073d99512). Its header includes the upstream MIT notice. To rebuild, check out that revision and run `npx esbuild@0.28.2 marine-worker-entry.js --bundle --minify --format=esm --target=es2022 --alias:procedural-animals=/absolute/path/to/upstream --outfile=marine-worker.js --banner:js="$(printf '/*\n'; cat /absolute/path/to/upstream/LICENSE; printf '*/')"`.

Copyright (c) 2026 Maksymilian Dendura. See [LICENSE](LICENSE).

Open the [GitHub Pages build](https://maltais239.github.io/interactives/worlds/kelp-garden/) in a browser with WebGPU support. For local development, serve this folder over HTTP.

## Western Sandy Basin

[Start in the Sandy Basin](https://maltais239.github.io/interactives/worlds/kelp-garden/?site=sandy-basin&turtle=green). A rippled sandy floor and sparse vegetation form a western habitat pocket. A narrow passage extends the original circular dive area 24 metres west, to x = -174 m, within the existing terrain grid. Two smaller manta rays circle nearer the inner basin. The tracker includes the new destination and the HUD names the current habitat.

The extension uses analytic floor collision only in the fully carved western passage, outside the original collision chart. Geometry is generated before vegetation and shadowing. Run `node --test worlds/kelp-garden/tests/*.test.mjs` for the exploration and basin checks.
