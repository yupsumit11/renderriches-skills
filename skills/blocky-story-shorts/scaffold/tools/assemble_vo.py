# Join vo/<id>.mp3 lines into one story track with timed gaps.
# Writes vo/story.wav, vo/story.mp3, vo/story.json (per line: start/end, voice, words with global times) and vo/story.js (same, for pages).
import json, subprocess, pathlib, os
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((ROOT / 'vo' / 'lines.json').read_text(encoding='utf-8'))
SR = 48000
GAP = 0.34                       # default pause between lines
GAPS = cfg.get('gaps', {})       # pause AFTER a line id
LEAD = cfg.get('lead', 0.35)     # silence before the first word
def pcm(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)
parts, out, t = [np.zeros(int(LEAD * SR), np.float32)], [], LEAD
ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]
NAME = os.environ.get('NAME', 'story')
for ln in [l for l in cfg['lines'] if not ONLY or l['id'] in ONLY]:
    x = pcm(ROOT / 'vo' / f"{ln['id']}.mp3")
    words = json.loads((ROOT / 'vo' / f"{ln['id']}.words.json").read_text(encoding='utf-8'))
    out.append({'id': ln['id'], 'voice': ln['voice'], 'text': ln['text'], 's': round(t + (words[0]['s'] if words else 0), 3),
                'e': round(t + (words[-1]['e'] if words else len(x) / SR), 3),
                'words': [{'w': w['w'], 's': round(t + w['s'], 3), 'e': round(t + w['e'], 3)} for w in words]})
    parts.append(x); t += len(x) / SR
    g = GAPS.get(ln['id'], GAP); parts.append(np.zeros(int(g * SR), np.float32)); t += g
y = np.concatenate(parts)
dur = round(len(y) / SR, 3)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', str(ROOT / 'vo' / f'{NAME}.wav')], input=y.tobytes(), check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(ROOT / 'vo' / f'{NAME}.wav'), '-b:a', '192k', str(ROOT / 'vo' / f'{NAME}.mp3')], check=True)
data = {'duration': dur, 'lines': out}
(ROOT / 'vo' / f'{NAME}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'vo' / f'{NAME}.js').write_text('window.STORY = ' + json.dumps(data, ensure_ascii=False) + ';\n', encoding='utf-8')
print(f'{NAME} {dur:.2f}s, {len(out)} lines')
for l in out: print(f"{l['id']} {l['s']:6.2f}-{l['e']:6.2f} {l['voice']:5} {l['text'][:60]}")
