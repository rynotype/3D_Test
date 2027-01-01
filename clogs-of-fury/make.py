"""Packs Clogs of Fury for the arcade cabinet in Carrollton Square.

    python3 make.py path/to/Clogs-of-fury/index.html

Writes game.js next to this file. Run it again after changing Clogs of Fury.
"""
import json, pathlib, sys
html = pathlib.Path(sys.argv[1]).read_text()
# Runs before the game: lets the cabinet stop and restart its drawing loop.
head = """<script>{const raf=requestAnimationFrame.bind(self);let off=0,q=null;self.requestAnimationFrame=f=>off?(q=f,0):raf(f);self.__rest=v=>{off=v;if(!v&&q){const f=q;q=null;raf(f)}}}</script>"""
# Runs after the game: pause when the player walks away, wake when they return.
tail = """<script>addEventListener('message',e=>{if(e.source!=parent)return;if(e.data=='rest'){if(mode=='play'&&!paused)pause();AC&&AC.suspend();__rest(1)}if(e.data=='wake'){__rest(0);AC&&AC.resume();fit();self.focus()}});parent.postMessage('clogs-ready','*')</script>"""
assert html.count('<style>') == 1 and html.count('</body>') == 1
html = html.replace('<style>', head + '<style>').replace('</body>', tail + '</body>')
out = pathlib.Path(__file__).with_name('game.js')
out.write_text('self.CLOGS=' + json.dumps(html, ensure_ascii=False).replace('\u2028', '\\u2028').replace('\u2029', '\\u2029') + ';\n')
print(out, out.stat().st_size)
