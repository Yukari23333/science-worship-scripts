# NPC portraits (experimental)

The remote status-bar source currently includes **three opt-in default cosplay portrait URLs**, not official anime artwork. The JPG files are hosted by Wikimedia Commons, **not copied into this repository**. When network access fails, the UI shows the NPC name's initial. A locally uploaded image takes priority over any default.

- 御坂美琴 — [Cosplayer of Mikoto Misaka at FFACG 20140720a.jpg](https://commons.wikimedia.org/wiki/File:Cosplayer_of_Mikoto_Misaka_at_FFACG_20140720a.jpg). Wikimedia Commons indicates **CC0**; see file page for author.
- 白井黑子 — [Cosplayer of Kuroko Shirai at CWT53 20191214b.jpg](https://commons.wikimedia.org/wiki/File:Cosplayer_of_Kuroko_Shirai_at_CWT53_20191214b.jpg). Photo by 玄史生, **CC0 1.0**.
- 佐天泪子 — [Cosplayer of Ruiko Saten standing at FF18 20110731b.jpg](https://commons.wikimedia.org/wiki/File:Cosplayer_of_Ruiko_Saten_standing_at_FF18_20110731b.jpg). Check source page for attribution and CC BY-SA conditions before redistributing the photograph.

Original characters, names and costumes may involve separate rights. These images are photographs of cosplayers, not official character illustrations. This change is **only in src/status-bar.js on main**; published tag `1.0.0` is unaffected and will not load the new defaults. Do not update `channels.json` before building, releasing and testing a new version.
