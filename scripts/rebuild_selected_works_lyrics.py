#!/usr/bin/env python3
"""Generate portfolio lyrics from existing track sources; preserve manually edited Japanese fields."""
from __future__ import annotations
import argparse
import html
import json
import re
from pathlib import Path

TRACKS = {
    'affizieren': ('music/track-04.html', 'applyAffizierenLyricsInEnglish', 'assets/audio/juke/d535eae92e52004a1b3bdb88eca4f651.mp3'),
    'orchid': ('music/track-orchid.html', 'applyOrchidLyricsInEnglish', 'assets/audio/juke/orchid51513.mp3'),
    'he-and-me': ('music/track-02.html', 'applyHeAndMeLyricsInEnglish', 'assets/audio/juke/HaM51513.mp3'),
}

def array_literal(source: str, start: int) -> str:
    depth = 0
    quoted = escaped = False
    for i in range(start, len(source)):
        char = source[i]
        if quoted:
            if escaped: escaped = False
            elif char == '\\': escaped = True
            elif char == '"': quoted = False
        elif char == '"': quoted = True
        elif char == '[': depth += 1
        elif char == ']':
            depth -= 1
            if depth == 0: return source[start:i + 1]
    raise ValueError('Unclosed lyric array')

def translated_stanzas(blocks: str, lang: str) -> list[list[str]]:
    stanzas = []
    for match in re.finditer(r'\b' + lang + r':\s*(\[)', blocks):
        literal = array_literal(blocks, match.start(1))
        stanzas.append(json.loads(re.sub(r',\s*\]$', ']', literal)))
    if not stanzas or any(not stanza or not all(isinstance(line, str) for line in stanza) for stanza in stanzas):
        raise ValueError('Missing or malformed existing lyric translation')
    return stanzas

def build(root: Path) -> dict:
    output = root / 'assets/data/selected-works-lyrics.json'
    previous = json.loads(output.read_text()) if output.exists() else {'tracks': {}}
    runtime = (root / 'protect-media.js').read_text()
    portfolio = (root / 'selected-works.html').read_text()
    tracks = {}
    for key, (route, function, audio) in TRACKS.items():
        source = (root / route).read_text()
        row = re.search(r'<article\b[^>]*\bid="' + re.escape(key) + r'"[^>]*>(.*?)</article>', portfolio, re.S)
        if not row or f'src="{audio}"' not in row[1] or f'src="../{audio}"' not in source:
            raise ValueError(f'{key}: selected audio no longer matches its detail page; review lyric version')
        if key == 'affizieren' and 'Affizieren · HazezZ Vocal Ver.' not in row[1]:
            raise ValueError('Affizieren must retain the reviewed HazezZ vocal version')
        function_body = re.search(r'  function ' + function + r'\(.*?(?=\n  function |\Z)', runtime, re.S)[0]
        translations = {'zh': {'status': 'available', 'sections': []}, 'en': {'status': 'available', 'sections': []}}
        for part in (1, 2):
            match = re.search(r'<h2>歌词[（(]Part\s*' + str(part) + r'[）)]</h2>\s*<p[^>]*>(.*?)</p>', source, re.S)
            if not match: raise ValueError(f'{key}: missing Part {part} source lyrics')
            text = html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'<br\s*/?>', '\n', match[1], flags=re.I)))
            original = [stanza.split('\n') for stanza in text.split('\n\n')]
            marker = re.search(r'var part' + str(part) + r'Blocks\s*=\s*(\[)', function_body)
            blocks = array_literal(function_body, marker.start(1))
            mirrored = translated_stanzas(blocks, 'zh')
            # Existing detail-page HTML remains the source of original wording and line breaks.
            if [[line.strip() for line in stanza] for stanza in original] != mirrored:
                raise ValueError(f'{key}: original and bilingual source differ in Part {part}; review before building')
            translations['zh']['sections'].append({'heading': f'Part {part}', 'stanzas': original})
            translations['en']['sections'].append({'heading': f'Part {part}', 'stanzas': translated_stanzas(blocks, 'en')})
        translations['ja'] = previous.get('tracks', {}).get(key, {}).get('translations', {}).get('ja', {
            'status': 'pending', 'credit': '作詞：HazezZ ｜ 日本語訳', 'sections': []
        })
        japanese = translations['ja']
        if japanese.get('status') not in {'pending', 'confirmed'}:
            raise ValueError(f'{key}: Japanese translation must be pending or explicitly confirmed')
        if japanese['status'] == 'confirmed' and not japanese.get('sections'):
            raise ValueError(f'{key}: confirmed Japanese translation is empty')
        tracks[key] = {'source_page': route, 'audio_source': audio, 'translations': translations}
    return {'schema_version': 1, 'tracks': tracks}

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    path = args.root / 'assets/data/selected-works-lyrics.json'
    data = build(args.root)
    rendered = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    if args.check:
        if not path.exists() or path.read_text() != rendered:
            raise SystemExit('Portfolio lyrics are out of date; run scripts/rebuild_selected_works_lyrics.py')
        print('OK: portfolio original lyrics, translations and audio versions match existing sources')
    else:
        path.write_text(rendered)
        print(f'Wrote {path}')

if __name__ == '__main__': main()
