#!/usr/bin/env python3
"""Seeded random "button masher" for DADESTRUCTION.

    python3 test/masher.py SEED [ACTIONS] [phone|desktop] [--shots DIR]

Plays the built game (dist/index.html, so build first) with random input and
checks for errors, soft locks, doubled animation loops and bad HUD or save
values. Needs Python Playwright with Chromium. Prints one JSON report; exits 1
if anything was found. The same seed gives the same actions and game random
numbers. Frame time is virtual, but timers and CSS animation events are not, so
a replay can drift slightly.
"""
import argparse, json, random, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = (Path(__file__).resolve().parent.parent / 'dist' / 'index.html').as_uri()
ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']

INIT = r"""
(()=>{
let s=__SEED__>>>0
Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const nativeFrame=window.requestAnimationFrame.bind(window)
window.__q=[];window.__t=1000;let id=0
const M=new Map()
window.requestAnimationFrame=cb=>{__q.push([++id,cb]);return id}
window.cancelAnimationFrame=n=>{const i=__q.findIndex(e=>e[0]===n);if(i>=0)__q.splice(i,1)}
performance.now=()=>__t
window.__findings=[]
const found=(kind,detail)=>{if(__findings.length<40&&!__findings.some(f=>f.kind===kind&&f.detail===detail))__findings.push({kind,detail})}
addEventListener('unhandledrejection',e=>found('rejection',String(e.reason&&e.reason.stack||e.reason)))
if(!__DRAW__){
 for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])
  for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements'])
   if(C&&C.prototype[n])C.prototype[n]=function(){}
}
const q=s=>document.querySelector(s)
window.__screen=()=>{
 const b=document.body
 if(!b||q('#loading'))return 'loading'
 if(b.classList.contains('opening'))return 'title'
 if(!q('#saved').hidden)return 'saved'
 if(!q('#pause').hidden)return 'paused'
 if(b.classList.contains('victory'))return q('#finale').classList.contains('party')?'party':'finale'
 if(!q('#finish').hidden)return 'results'
 if(!q('#skip').hidden)return 'replay'
 if(b.classList.contains('intro'))return 'intro'
 return 'play'
}
let mark='',still=0,lastSum=0
window.__seen=new Set();window.__maxPrices=0;window.__maxNodes=0;window.__frames=0
function check(){
 const screen=__screen();__seen.add(screen)
 if(screen==='loading')return
 if(screen==='play'||screen==='intro'||screen==='results')__seen.add(screen+' '+q('#levelName').textContent.trim())
 // One loop at most: title, game or finale. A second one doubles the speed.
 if(__q.length>1)found('doubled loop',__q.length+' frame callbacks queued on '+screen)
 // Progress: something must move on any screen that should be running.
 const now=screen+'|'+q('#distance').style.transform+'|'+q('#levelName').textContent
 // The title rests once it says TAP TO START.
 const limit=screen==='title'&&q('#title').classList.contains('ready')?0:{play:90,intro:200,title:300,finale:450}[screen]
 still=(now===mark&&limit&&!document.hidden)?still+1:0
 mark=now
 if(limit&&still===limit)found('stall',screen+' made no progress for '+limit+' frames')
 if((screen==='play'||screen==='intro'||screen==='party'||screen==='finale')&&__q.length===0)found('stall','no frame queued on '+screen)
 const prices=document.querySelectorAll('.price').length,nodes=document.getElementsByTagName('*').length
 __maxPrices=Math.max(__maxPrices,prices);__maxNodes=Math.max(__maxNodes,nodes)
 if(nodes>600)found('DOM growth',nodes+' elements, '+prices+' price tags')
}
function hud(){
 if(__screen()==='loading')return
 const text=document.body.innerText
 const bad=text.match(/NaN|undefined|Infinity|\[object|₪-|-\d+%|−-|-\d+ M LEFT/)
 if(bad)found('HUD value',bad[0]+' on '+__screen())
 const pct=q('#percent').textContent
 if(!/^(100|[1-9]?\d)%$/.test(pct))found('boost range',pct)
 const fill=q('#boostButton').style.getPropertyValue('--fill')
 if(fill&&!(parseFloat(fill)>=0&&parseFloat(fill)<=100))found('boost range','--fill '+fill)
 const sum=q('#sum').textContent
 if(!/^₪[\d,]+\.\d\d$/.test(sum))found('HUD value','total '+sum)
 let raw=null
 try{raw=localStorage.getItem('dadestruction-save')}catch{}
 if(raw){
  if(/NaN|undefined|Infinity/.test(raw))found('save value',raw.slice(0,200))
  const walk=(v,p)=>{
   if(typeof v==='number'&&!(v>=0&&Number.isFinite(v)))found('save value',p+'='+v)
   else if(v&&typeof v==='object')for(const k in v)walk(v[k],p+'.'+k)
  }
  const data=JSON.parse(raw);walk(data,'save')
  if(data.run&&data.run.boost>100)found('boost range','saved '+data.run.boost)
 }
}
window.__step=()=>{
 __t+=1000/30;__frames++
 for(const [,cb] of __q.splice(0))cb(__t)
 for(const a of document.getAnimations()){
  if(M.get(a)===Infinity)continue
  if(!M.has(a)){a.pause();M.set(a,0)}
  else if(a.effect.target&&getComputedStyle(a.effect.target).animationPlayState!=='paused')M.set(a,M.get(a)+1000/30)
  const end=a.effect.getComputedTiming().endTime
  if(M.get(a)>=end){a.finish();M.set(a,Infinity)}else a.currentTime=M.get(a)
 }
}
// Steps n frames, yielding now and then so animationend events are delivered.
window.__run=async(n,untilStop)=>{
 for(let i=0;i<n;i++){
  __step();check()
  if(i%6===5)await new Promise(nativeFrame)
  if(untilStop&&['results','party','saved','paused'].includes(__screen()))break
 }
 hud()
}
// Buttons a player can see, whether they can be reached, and which overlap.
window.__buttons=()=>{
 const screen=__screen(),out=[]
 if(screen==='loading')return out
 for(const el of document.querySelectorAll('button')){
  if(!el.checkVisibility({visibilityProperty:true}))continue
  const r=el.getBoundingClientRect()
  if(r.width<1||r.height<1)continue
  const x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y)
  const name=el.id||('bat '+el.getAttribute('aria-label'))
  out.push({name,x,y,l:r.left,t:r.top,r:r.right,b:r.bottom,hit:!!top&&(top===el||el.contains(top)),
   topButton:top&&top.closest('button')?.id,disabled:el.disabled})
 }
 return out
}
window.__layout=()=>{
 const screen=__screen(),all=__buttons(),size=innerWidth+'x'+innerHeight
 // Anything spilling past a phone's edge widens innerWidth, which upsets touch steering.
 // The finale's slanted heading bleeds a few pixels on purpose, with no steering there.
 if(screen!=='finale'&&screen!=='party'&&Math.abs(innerWidth-visualViewport.width*visualViewport.scale)>1)
  found('page wider than screen','innerWidth '+innerWidth+', screen '+Math.round(visualViewport.width)+' on '+screen)
 for(const b of all){
  // A modal screen covers the buttons under it on purpose.
  const modal={paused:['resume','sound'],saved:['continue','restart','sound','bat '],results:['advance','retry','watch','sound','bat '],replay:['skip','sound']}[screen]
  if(modal&&!modal.some(n=>b.name.startsWith(n)))continue
  if(b.l<-1||b.t<-1||b.r>innerWidth+1||b.b>innerHeight+1)found('button off screen',b.name+' on '+screen+' at '+size)
  else if(!b.hit)found('button covered',b.name+' on '+screen+' at '+size+(b.topButton?' by '+b.topButton:''))
 }
 const live=all.filter(b=>b.hit)
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
  const a=live[i],b=live[j],w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t)
  if(w>2&&h>2)found('buttons overlap',a.name+' + '+b.name+' on '+screen+' at '+size)
 }
 const need={paused:'resume',results:'advance',replay:'skip',party:'replay'}[screen]
 if(need&&!all.some(b=>b.name===need))found('soft lock','no '+need+' button on '+screen)
}
})()
"""

PHONE_SIZES = [(405, 720), (390, 844), (320, 568), (430, 932), (360, 640)]
DESKTOP_SIZES = [(1280, 720), (1920, 1080), (1024, 768), (800, 600), (720, 900), (1366, 500)]
KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's']


class Masher:
    def __init__(self, browser, seed, profile, draw=False, shots=None):
        self.rng = random.Random(seed)
        self.seed, self.profile, self.shots = seed, profile, shots
        self.phone = profile == 'phone'
        self.base = self.rng.choice(PHONE_SIZES[:2]) if self.phone else DESKTOP_SIZES[0]
        opts = dict(viewport=dict(width=self.base[0], height=self.base[1]))
        if self.phone:
            opts.update(has_touch=True, is_mobile=True, device_scale_factor=2)
        self.context = browser.new_context(**opts)
        self.context.add_init_script(INIT.replace('__SEED__', str(seed)).replace('__DRAW__', 'true' if draw else 'false'))
        self.page = self.context.new_page()
        self.page.on('pageerror', lambda e: self.note('page error', e.stack or str(e)))
        self.page.on('console', self.console)
        self.cdp = self.context.new_cdp_session(self.page) if self.phone else None
        self.log, self.findings, self.seen, self.held = [], [], set(), set()
        self.stats = dict(maxPrices=0, maxNodes=0, frames=0)
        self.reduced = False
        self.done = 0

    def note(self, kind, detail):
        if not any(f['kind'] == kind and f['detail'] == detail for f in self.findings):
            self.findings.append(dict(kind=kind, detail=detail, action=self.done, last=self.log[-10:]))

    def console(self, message):
        text, url = message.text, message.location.get('url', '')
        if message.type == 'error' and 'fonts.g' not in text + url:
            self.note('console error', text)

    def load(self, query=''):
        if self.page.url != 'about:blank':
            self.collect()
        self.page.goto(GAME + query)
        self.page.wait_for_function('!document.querySelector("#loading")&&window.__q', timeout=200000, polling=200)
        self.held.clear()
        self.page.wait_for_timeout(300)

    def collect(self):
        state = self.page.evaluate('({f:window.__findings,s:[...(window.__seen||[])],'
                                   'maxPrices:window.__maxPrices,maxNodes:window.__maxNodes,frames:window.__frames})')
        for f in state['f'] or []:
            self.note(f['kind'], f['detail'])
        self.seen.update(state['s'])
        self.stats['maxPrices'] = max(self.stats['maxPrices'], state['maxPrices'] or 0)
        self.stats['maxNodes'] = max(self.stats['maxNodes'], state['maxNodes'] or 0)
        self.stats['frames'] += state['frames'] or 0
        self.page.evaluate('window.__frames=0')

    def run(self, frames, until_stop=False):
        self.page.evaluate('([n,u])=>__run(n,u)', [frames, until_stop])

    def screen(self):
        return self.page.evaluate('__screen()')

    def point(self):
        size = self.page.viewport_size
        return self.rng.randrange(2, size['width'] - 2), self.rng.randrange(2, size['height'] - 2)

    def touch(self, kind, points=()):
        self.cdp.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=[dict(x=x, y=y, id=i) for i, x, y in points]))

    def press(self, x, y, frames=0):
        """A tap, or a hold when frames > 0, with a finger or the mouse."""
        if self.phone:
            self.touch('touchStart', [(0, x, y)])
            if frames:
                self.run(frames)
            self.touch('touchEnd')
        else:
            self.page.mouse.move(x, y)
            self.page.mouse.down()
            if frames:
                self.run(frames)
            self.page.mouse.up()

    def release_keys(self):
        for key in list(self.held):
            self.page.keyboard.up(key)
        self.held.clear()

    def action(self):
        r, page = self.rng, self.page
        screen = self.screen()
        buttons = [b for b in page.evaluate('__buttons()') if b['hit'] and not b['disabled']]
        weights = dict(button=12, sound=2, tap=12, hold=8, swipe=10, ff=5, resize=3, blur=2, hidden=2,
                       reload=0.7, motion=1.2, escape=3, enter=3, space=6, wait=8)
        if self.phone:
            weights.update(multi=6, rotate=4, key=0, shift=0, resize=1)
        else:
            weights.update(key=22, shift=6)
        if screen in ('results', 'party', 'saved', 'paused'):
            weights.update(button=45, ff=1)
        if screen in ('play', 'intro'):
            weights.update(ff=8)
        name = r.choices(list(weights), list(weights.values()))[0]
        entry = name
        if name == 'button':
            pick = [b for b in buttons if b['name'] != 'sound']
            if pick:
                b = r.choice(pick)
                entry = 'button ' + b['name']
                self.press(b['x'], b['y'], r.choice([0, 0, 0, 20]))
                if r.random() < .15:
                    entry += ' (double)'
                    self.press(b['x'], b['y'])
            else:
                entry = 'button (none)'
        elif name == 'sound':
            b = next((b for b in buttons if b['name'] == 'sound'), None)
            if b:
                self.press(b['x'], b['y'])
        elif name in ('tap', 'hold'):
            x, y = self.point()
            frames = 0 if name == 'tap' else r.randrange(3, 60)
            entry = f'{name} {x},{y} {frames}f'
            self.press(x, y, frames)
        elif name == 'swipe':
            x, y = self.point()
            path = [(x, y)]
            for _ in range(r.randrange(1, 4)):
                x = max(1, min(page.viewport_size['width'] - 1, x + r.choice([-1, 1]) * r.randrange(20, 200)))
                y = max(1, min(page.viewport_size['height'] - 1, y + r.randrange(-60, 60)))
                path.append((x, y))
            entry = f'swipe {path}'
            if self.phone:
                self.touch('touchStart', [(0, *path[0])])
                for p in path[1:]:
                    self.touch('touchMove', [(0, *p)])
                    self.run(r.randrange(1, 6))
                self.touch('touchEnd')
            else:
                page.mouse.move(*path[0])
                page.mouse.down()
                for p in path[1:]:
                    page.mouse.move(*p, steps=3)
                    self.run(r.randrange(1, 6))
                page.mouse.up()
        elif name == 'multi':
            first, second = self.point(), self.point()
            boost = next((b for b in buttons if b['name'] == 'boostButton'), None)
            if boost and r.random() < .6:
                first = (boost['x'], boost['y'])
            a, b = r.randrange(1, 30), r.randrange(1, 30)
            entry = f'multi {first} {second} {a}f {b}f'
            self.touch('touchStart', [(0, *first)])
            self.run(a)
            self.touch('touchStart', [(0, *first), (1, *second)])
            self.run(b)
            if r.random() < .2:
                entry += ' cancel'
                self.touch('touchCancel')
            else:
                self.touch('touchEnd', [(1, *second)])
                self.run(r.randrange(1, 10))
                self.touch('touchEnd')
        elif name == 'key':
            key = r.choice(KEYS)
            if key in self.held:
                self.held.discard(key)
                page.keyboard.up(key)
                entry = 'keyup ' + key
            else:
                page.keyboard.down(key)
                if r.random() < .6:
                    self.run(r.randrange(1, 30))
                    page.keyboard.up(key)
                    entry = 'key ' + key
                else:
                    self.held.add(key)
                    entry = 'keydown ' + key
        elif name == 'shift':
            key = r.choice(['Shift', 'ShiftRight'])
            if self.held & {'Shift', 'ShiftRight'}:
                for k in self.held & {'Shift', 'ShiftRight'}:
                    page.keyboard.up(k)
                self.held -= {'Shift', 'ShiftRight'}
                entry = 'shift up'
            else:
                page.keyboard.down(key)
                self.held.add(key)
                entry = 'shift down'
        elif name in ('escape', 'enter', 'space'):
            page.keyboard.press(dict(escape='Escape', enter='Enter', space='Space')[name])
        elif name == 'ff':
            frames = r.choice([150, 300, 600, 900])
            entry = f'ff {frames}'
            self.run(frames, until_stop=True)
        elif name in ('resize', 'rotate'):
            size = r.choice(PHONE_SIZES if self.phone else DESKTOP_SIZES)
            if name == 'rotate':
                size = page.viewport_size['height'], page.viewport_size['width']
            elif self.phone and r.random() < .5:
                size = size[::-1]
            entry = f'resize {size[0]}x{size[1]}'
            page.set_viewport_size(dict(width=size[0], height=size[1]))
        elif name == 'blur':
            page.evaluate('dispatchEvent(new Event("blur"))')
        elif name == 'hidden':
            frames = r.randrange(1, 40)
            entry = f'hidden {frames}f'
            page.evaluate('''()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true})
              dispatchEvent(new Event('blur'));document.dispatchEvent(new Event('visibilitychange'))}''')
            self.run(frames)
            page.evaluate('''()=>{delete document.hidden
              document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event('focus'))}''')
        elif name == 'reload':
            query = r.choice(['', '', '', f'?level={r.randrange(1, 7)}'])
            entry = 'reload ' + query
            self.log.append(f'{self.done}:{screen}: {entry}')
            self.load(query)
            return
        elif name == 'motion':
            self.reduced = not self.reduced
            entry = 'reduced motion ' + ('on' if self.reduced else 'off')
            page.emulate_media(reduced_motion='reduce' if self.reduced else 'no-preference')
        elif name == 'wait':
            frames = r.randrange(5, 60)
            entry = f'wait {frames}f'
            self.run(frames)
        self.log.append(f'{self.done}:{screen}: {entry}')
        self.run(r.randrange(1, 6))
        now = self.screen()
        if now == 'saved':
            # The saved-run buttons only start listening after a real 400 ms.
            page.wait_for_timeout(450)
        elif r.random() < .01:
            self.release_keys()
        page.evaluate('__layout()')

    def probe(self):
        """After the mashing: every screen must still be able to move on."""
        self.release_keys()
        self.page.evaluate('dispatchEvent(new Event("blur"))')
        for _ in range(40):
            screen = self.screen()
            if screen == 'play':
                return
            if screen == 'saved':
                self.page.wait_for_timeout(450)
            want = dict(paused='resume', results='advance', replay='skip', party='replay', saved='continue').get(screen)
            if want:
                b = next((b for b in self.page.evaluate('__buttons()') if b['name'] == want and b['hit']), None)
                if b:
                    self.press(b['x'], b['y'])
            elif screen == 'title':
                self.page.keyboard.press('Enter')
            self.run(60)
        self.note('soft lock', 'could not get back to playing from ' + self.screen())

    def play(self, actions):
        self.load()
        self.run(self.rng.choice([1, 60, 200]))
        while self.done < actions:
            self.done += 1
            try:
                self.action()
                if self.done % 10 == 0:
                    self.collect()
                if self.shots and self.done % 50 == 0:
                    self.page.screenshot(path=f'{self.shots}/{self.profile}-{self.seed}-{self.done}.png')
            except Exception as error:
                self.note('harness error', repr(error)[:400])
                break
        try:
            self.probe()
            self.collect()
        except Exception as error:
            self.note('harness error', repr(error)[:400])
        return dict(seed=self.seed, profile=self.profile, actions=self.done, screens=sorted(self.seen),
                    **self.stats, findings=self.findings)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('seed', type=int)
    parser.add_argument('actions', type=int, nargs='?', default=500)
    parser.add_argument('profile', nargs='?', default='phone', choices=['phone', 'desktop'])
    parser.add_argument('--shots', help='keep the game drawing and save a screenshot every 50 actions here')
    parser.add_argument('--log', help='write the full action log to this file')
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)
        masher = Masher(browser, args.seed, args.profile, draw=bool(args.shots), shots=args.shots)
        report = masher.play(args.actions)
        browser.close()
    if args.log:
        Path(args.log).write_text('\n'.join(masher.log))
    print(json.dumps(report, indent=1, ensure_ascii=False))
    sys.exit(1 if report['findings'] else 0)


if __name__ == '__main__':
    main()
