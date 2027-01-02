"""Builds the installable game from the working folder. Usage: python3 build.py <game> <out>"""
import sys,os,shutil,hashlib,json
G,O=sys.argv[1:3];H=os.path.dirname(os.path.abspath(__file__))
shutil.rmtree(O,ignore_errors=True);shutil.copytree(G,O);shutil.copy('/home/claude/three.min.js',O);shutil.copytree(f'{H}/icons',f'{O}/icons')
for f in ('pwa.js','manifest.webmanifest','HOW-TO-HOST.md','play-on-wifi.mjs','play-on-wifi.bat'): shutil.copy(f'{H}/{f}',O)
p=f'{O}/index.html';s=open(p).read()
def one(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
one('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js','three.min.js')
one('<title>Sword Isles</title>','<title>Sword Isles</title>\n<meta name="description" content="Lead a medieval army from behind your leader\'s shoulder. Storm castles, win duels, build a kingdom. Plays offline.">\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#24190f">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Sword Isles">\n<link rel="apple-touch-icon" href="icons/apple-180.png">\n<link rel="icon" type="image/png" href="icons/icon-192.png">')
one('<script defer src="input.js"></script>','<script defer src="input.js"></script>\n<script defer src="pwa.js"></script>');open(p,'w').write(s)
L=[];h=hashlib.sha256()
for r,_,f in os.walk(O):
    for n in f:
        q=os.path.join(r,n);rel=os.path.relpath(q,O)
        if n in('sw.js','package.json') or rel.startswith('icons/shot') or n.endswith('.md') or n.startswith('play-on-wifi'): continue
        L.append(rel)
L.sort()
for rel in L: h.update(rel.encode()+open(f'{O}/{rel}','rb').read())
w=open(f'{H}/sw.js').read().replace('%VERSION%','sword-isles-'+h.hexdigest()[:10]).replace('%FILES%',json.dumps(['./']+['./'+x for x in L]));open(f'{O}/sw.js','w').write(w);print(len(L),'files',sum(os.path.getsize(f'{O}/{x}') for x in L)//1024,'KB')
