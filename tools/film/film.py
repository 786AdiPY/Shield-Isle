import asyncio,sys,json,time,subprocess,os,io
from playwright.async_api import async_playwright as P
from PIL import Image
# film.py scene still 0.5,1.2 [WxH] | film.py scene roll frames
sc,mode,arg=sys.argv[1:4]; W,H=[int(x) for x in (sys.argv[4] if len(sys.argv)>4 else '1920x1080').split('x')]; pre=os.environ.get('PRE','')
async def main():
  async with P() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); g=await (await b.new_context(viewport={'width':W,'height':H})).new_page(); g.set_default_timeout(280000); g.on('pageerror',lambda e:print('ERR',str(e)[:400],(e.stack or '')[:300]))
    await g.route('**/*three.min.js',lambda r:r.fulfill(path='/home/claude/web/three.min.js',content_type='text/javascript')); await g.route('**/fonts.g*/**',lambda r:r.abort())
    await g.goto('http://127.0.0.1:8124/index.html'); await g.wait_for_timeout(5000)
    R=open('/home/claude/film/rig.js').read(); await g.add_script_tag(content=R); await g.add_script_tag(content=open('/home/claude/film/scenes.js').read())
    async def ev(x):
      try: return await g.evaluate(x)
      except Exception as e: print('FAIL',str(e)[:500]); raise SystemExit(1)
    if pre: await g.evaluate(pre)
    await ev(f"SCENES['{sc}']()"); await g.evaluate("WARM(6)"); await g.wait_for_timeout(1500); await g.evaluate("WARM(40)"); print(sc,await g.evaluate("JSON.stringify(window.INFO||0)"),flush=True)
    async def snap(): return await g.screenshot(type='jpeg',quality=92)
    if mode=='still':
      last=0; ims=[]
      for t in arg.split(','):
        f=round(float(t)*30); t0=time.time(); await g.evaluate(f"SHOOT({last},{f})"); last=f+1; ims.append(Image.open(io.BytesIO(await snap()))); print(t,round(time.time()-t0,1),'s',flush=True)
      n=len(ims) if H>W else 2 if len(ims)>1 else 1; s=Image.new('RGB',(W*n,H*((len(ims)+n-1)//n))); [s.paste(i,(W*(k%n),H*(k//n))) for k,i in enumerate(ims)]; s.save(f'/tmp/f_{sc}.jpg',quality=88)
    else:
      N=int(arg); out=f'/home/claude/film/{sc}{"_tall" if H>W else ""}.raw.mp4'; tmp=out.replace('.raw','.part'); ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','12','-preset','fast','-pix_fmt','yuv420p',tmp],stdin=subprocess.PIPE); t0=time.time()
      for i in range(N):
        await g.evaluate(f"SHOOT({i},{i})"); ff.stdin.write(await snap())
        if i%15==0: print(i,round(time.time()-t0),flush=True)
      ff.stdin.close(); 
      if ff.wait()==0: os.replace(tmp,out); print('done',out)
    await b.close()
asyncio.run(main())
