# Soundtrack for a doc3d film: narration at -17 LUFS + the page's sound cues (drone, typewriter ticks, pops, hits), final -14 LUFS.
#   python tools/mix.py <page> <narration.wav|mp3> <out.wav>
#   e.g. python tools/mix.py examples/mona-lisa/film.html examples/mona-lisa/vo/film.mp3 out/film-mix.wav
# The page sets window.CUES = [[type, t, gain, {opts}], ...] and window.DURATION. Needs ffmpeg and numpy.
import json, subprocess, sys, os, pathlib, tempfile
page, narr, out = sys.argv[1:4]
HERE = pathlib.Path(__file__).resolve().parent
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
p = subprocess.run(['node', str(HERE / 'probe.mjs'), page, '1', 'JSON.stringify({cues: window.CUES || [], D: window.DURATION})'], capture_output=True, text=True, encoding='utf-8')
line = [l for l in p.stdout.splitlines() if l.startswith('1 ')]
if not line: sys.exit('could not read window.CUES from the page:\n' + p.stdout + p.stderr)
d = json.loads(json.loads(line[-1].split(' ', 1)[1]))
tmp = pathlib.Path(tempfile.mkdtemp())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', narr, '-af', 'loudnorm=I=-17:TP=-2:LRA=11,aresample=48000', '-ar', '48000', '-ac', '2', str(tmp / 'narr.wav')], check=True)
(tmp / 'cues.json').write_text(json.dumps({'duration': d['D'], 'cues': d['cues']}), encoding='utf-8')
subprocess.run([sys.executable, str(HERE / 'sfx.py'), str(tmp / 'cues.json'), str(tmp / 'narr.wav'), out], check=True)
print(f"{out}: {d['D']:.2f} s, {len(d['cues'])} cues")
