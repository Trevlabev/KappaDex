# KappaLink runtime preview · KD-LINK-02/03

Experimental, disabled by default. Target Rejuvenation 14.0.27. Ruby 3.3 synthetic objects exercised the adapter. A real mod loader, runtime globals, version field, map transitions, frame cost, filesystem replacement on Windows and installed Studio folder permission remain unverified. Keep ordinary save watching available.

## Install in a disposable copy

1. Exit the game. Verify the version independently. Use a separate test installation, a copied adventure and a private local working directory outside any synced folder. Do not proceed if the installation lacks the v14 patch/Mods loader, has an existing KappaLink directory or already has a KappaLink.rb mod.
2. Create an empty KappaLink folder at the working directory used to launch the game. Copy **only KappaLink.rb** to patch/Mods. Never install fixture.rb. No game file needs replacement. Run only one game per folder.
3. Start the game from that directory and load the copied adventure. Walk onto a map. Look for KappaLink/live.kdl. Absence or stale time means no usable signal. Check working directory and version. Do not relax the version check.
4. In KappaDex, import or restore the matching save in Connect your game. Enable ordinary save watching if desired. Expand Experimental, click Connect live folder and grant read access only to KappaLink. Verify a party change before saving. The private display should change while the editable roster and Program remain unchanged. Save normally and verify the existing watch or review workflow applies the change once.
5. For a reset, trainer change, older save or new slot, disconnect and review the persisted source before pairing again. Same-trainer clones can be indistinguishable. Use one explicitly matched adventure. The preview cannot verify which disk slot is active.
6. Disconnect clears the projection. **The game continues writing while the mod is installed.** Exit the game, remove only the added mod, then remove its dedicated output and empty directory. Restart without it. The local spool contains sensitive numeric identity fields, nicknames, placements and progress. Do not share it. No game files or saves should be restored as part of removal.

## Contract and rationale

The community v14 [loader example](https://github.com/yrsegal/rejuvenation-modpack/tree/6412d0b6b78c44258c678b25a1154b09b3a3f86c) demonstrates patch/Mods, trainer use and Scene_Map checks. No upstream code or assets included. KappaDex rejuv-link.mjs supplies the serialized field contract. Live global names are hypotheses pending an actual installation. A Ruby prepend observes successful Graphics.update returns on Scene_Map. No addresses, game mutation, open port, server, OS process access or execution of input data. Sampling may miss brief states and cannot establish capture, trade, battle, hatch or evolution causes.

A single latest-value file bounds the queue. A producer checks at most once per second on map frames, replacing the file for changes or a three-second heartbeat. Each frame is a complete snapshot. A temporary exclusive file and same-directory rename avoid partial writes. A failed write backs off five seconds. No background threads access game objects. Sampling and disk latency can affect frame time. Benchmark before enabling for a creator.

Wire format is one ASCII line (128 bytes maximum before LF) followed by a restricted Ruby Marshal 4.8 projection, at most 2 MiB. Header fields separated by one space are KDL1, rejuv14, roster,map,badges, session (epoch milliseconds and trainer object identity separated by a hyphen), increasing positive sequence, sample Unix milliseconds and payload byte count. Exact capabilities required. This is one-way capability advertisement and local acceptance. There is no upstream command channel or authentication. Trust only a private game-owned folder. Future adapters need their own explicit decoder and manifest.

The client polls serially every 750 ms after the preceding read finishes. It parses in an isolated, time-limited worker through the bounded save decoder, using the same session HMAC key as the paired save. Six seconds without a fresh frame clears the visible preview. Duplicate frames cannot extend freshness. Gaps suppress event inference. Reversed counters, different sessions, unsupported shapes and ambiguous identities stop the preview. A private in-memory schema-1 roster reuses the current binding, geometry, catalog and compatible art. New individuals have provisional IDs. Only ordinary save review can create durable individuals. No provisional history, effects, draft writes, recording or publication. A matching comparison covers tracked fields only. Keep existing saves and their approval gates authoritative.

## Reproduce

From the repository root run `node --test standalone/tests/kappalink-live.test.mjs` with Ruby on PATH. The Ruby case skips explicitly when Ruby is missing. The test launches the adapter in an isolated temporary directory. Desktop and Lite browser suites exercise the picker double, worker, real panel, private preview and disconnect. No real save or game data is included.
