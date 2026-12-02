# Selected Works lyrics

`assets/data/selected-works-lyrics.json` is loaded only when a visitor opens a lyric section. Each track has independent `translations.zh`, `translations.en`, and `translations.ja` fields.

- Chinese wording and stanza breaks come from the existing detail-page HTML.
- English lines and stanza breaks come from that page's existing `apply…LyricsInEnglish` data in `protect-media.js`.
- Japanese translations are manually edited in `tracks.<track-id>.translations.ja`. The generator preserves this field. It never generates Japanese translations.

For a reviewed Japanese translation, use `status: "confirmed"`, retain its supplied `credit`, and enter `sections` containing `heading` and `stanzas`. A stanza is an array of individual lines. A new array starts a new stanza; preserve repeats, full-width spaces, and punctuation. For an unavailable translation, keep `status: "pending"` and `sections: []`.

All three Japanese translations were supplied and confirmed by the user. Affizieren is tied to the existing HazezZ vocal-version audio; no alternative vocal-version lyric text is substituted.

Run `python3 scripts/rebuild_selected_works_lyrics.py` after editing the existing source lyrics. `--check` verifies the generated Chinese/English text and selected audio mapping without writing files. The normal generated-assets build includes this generator.

The page module uses the existing language-change and page-swap events. A manually chosen lyric language stays independent of the page language; untouched lyric sections follow the page language. All sections start closed. No lyric action calls the audio controller or changes the page URL.
