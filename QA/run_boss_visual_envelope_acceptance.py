#!/usr/bin/env python3
"""Measure the real production-rendered boss sprite tail and visual envelope after the finish line."""
from pathlib import Path
import base64
import json
import mimetypes
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BOSSES = ['cat', 'octopus', 'dragon', 'ghost', 'owl', 'robot', 'witch', 'cyclops']
VIEWPORTS = [
    {'name': 'Host Web landscape', 'w': 1440, 'h': 640, 'mobile': False},
    {'name': 'Android APK landscape', 'w': 1280, 'h': 720, 'mobile': False},
    {'name': 'User Join wide mobile', 'w': 1536, 'h': 648, 'mobile': True},
    {'name': 'User Join tablet landscape', 'w': 844, 'h': 390, 'mobile': True},
    {'name': 'User Join portrait', 'w': 390, 'h': 844, 'mobile': True},
    {'name': 'Desktop 16:9', 'w': 1920, 'h': 1080, 'mobile': False},
    {'name': 'User screenshot 16:9', 'w': 1838, 'h': 1024, 'mobile': False},
    {'name': 'Superwide desktop', 'w': 2560, 'h': 900, 'mobile': False},
]
PHASES = [
    {'name': 'green', 'active': False, 'phase': 'green', 'enraged': False, 'times': [0.41]},
    {'name': 'warn', 'active': True, 'phase': 'warn', 'enraged': True, 'times': [0.0304, 0.0913]},
    {'name': 'red', 'active': True, 'phase': 'red', 'enraged': True, 'times': [0.0304, 0.0913]},
]

ASSETS = {}
for p in (ROOT / 'assets/monsters').glob('monster_*.png'):
    ASSETS['monster_' + p.stem.replace('monster_', '')] = p
for p in (ROOT / 'assets/backgrounds').glob('aeiou_*.jpg'):
    name = p.stem.replace('aeiou_', '')
    ASSETS['bg_aeiou' + (('_' + name) if name != 'courtyard' else '')] = p
ASSETS['fx_vfx_atlas'] = ROOT / 'assets/fx/vfx_atlas.png'


def uri(path: Path) -> str:
    mime = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


asset_data = {key: uri(path) for key, path in ASSETS.items()}
constants = (ROOT / 'src/core/constants.js').read_text(encoding='utf-8')
renderer = (ROOT / 'src/render/renderer.js').read_text(encoding='utf-8')

html = '''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#0a1020;color:#fff;font:14px sans-serif}
main{display:grid;grid-template-columns:1fr;gap:12px;padding:12px}
section{border:1px solid #475569;border-radius:8px;overflow:hidden;background:#111b30}
header{padding:8px 12px;background:#1b2a44;font-weight:700}
canvas{display:block;width:100%;height:auto}
</style></head><body><main id="preview"></main><canvas id="stageCanvas" width="640" height="360" style="display:none"></canvas>
<script>
window.HOST={reducedMotion:false};
window._qaImages={};
window.AssetLoader={getReady:(key)=>window._qaImages[key]||null};
</script>
<script>''' + constants + '''</script>
<script>''' + renderer + '''</script>
<script>
window.__qaAssetData=''' + json.dumps(asset_data) + ''';
window.__qaResults=[];
window.__qaVisualAlphaBounds=null;
window.__qaSpriteAlphaBounds=null;
window.__qaPlayfieldRight=null;
window.__qaFinishLineX=null;
const __origDrawImage=CanvasRenderingContext2D.prototype.drawImage;
const __spriteOnlyCanvas=document.createElement('canvas');
const __spriteOnlyCtx=__spriteOnlyCanvas.getContext('2d',{willReadFrequently:true});
function alphaBounds(canvas){
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const w=canvas.width,h=canvas.height;
  const data=ctx.getImageData(0,0,w,h).data;
  let minX=w,minY=h,maxX=-1,maxY=-1;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(data[(y*w+x)*4+3]>0){
    if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
  }
  return maxX<0?null:{left:minX,right:maxX,top:minY,bottom:maxY};
}
CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  if(img && img.__qaBossKey && window.__qaCaptureBossSprite){
    const m=this.getTransform();
    __spriteOnlyCanvas.width=this.canvas.width;
    __spriteOnlyCanvas.height=this.canvas.height;
    __spriteOnlyCtx.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
    __origDrawImage.call(__spriteOnlyCtx,img,...args);
  }
  return __origDrawImage.call(this,img,...args);
};
const __origFinish=drawFinishLineTo;
drawFinishLineTo=function(c,w,h,normX,isMobile){
  const m=c.getTransform();
  window.__qaFinishLineX=m.a*(w*normX)+m.e;
  return __origFinish(c,w,h,normX,isMobile);
};
const __origDrawBoss=drawGiantMonsterTo;
const __origBossRedVfx=drawBossRedAttackVfxTo;
const __bossMeasureCanvas=document.createElement('canvas');
const __bossMeasureCtx=__bossMeasureCanvas.getContext('2d',{willReadFrequently:true});
drawGiantMonsterTo=function(c,w,h,mx,my,a,t,isMobile,lowFx,sizeOverride){
  const m=c.getTransform();
  __bossMeasureCanvas.width=c.canvas.width;
  __bossMeasureCanvas.height=c.canvas.height;
  __bossMeasureCtx.setTransform(1,0,0,1,0,0);
  __bossMeasureCtx.clearRect(0,0,__bossMeasureCanvas.width,__bossMeasureCanvas.height);
  __bossMeasureCtx.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
  __spriteOnlyCanvas.width=c.canvas.width;
  __spriteOnlyCanvas.height=c.canvas.height;
  __spriteOnlyCtx.setTransform(1,0,0,1,0,0);
  __spriteOnlyCtx.clearRect(0,0,__spriteOnlyCanvas.width,__spriteOnlyCanvas.height);
  // Attack beams are directional attacks, not part of the boss silhouette.
  // They remain enabled in the actual render; only the body/envelope scan omits them.
  window.__qaCaptureBossSprite=true;
  drawBossRedAttackVfxTo=function(){};
  try{__origDrawBoss(__bossMeasureCtx,w,h,mx,my,a,t,isMobile,lowFx,sizeOverride);}
  finally{drawBossRedAttackVfxTo=__origBossRedVfx;window.__qaCaptureBossSprite=false;}
  window.__qaVisualAlphaBounds=alphaBounds(__bossMeasureCanvas);
  window.__qaSpriteAlphaBounds=alphaBounds(__spriteOnlyCanvas);
  window.__qaPlayfieldRight=m.e+m.a*w;
  return __origDrawBoss(c,w,h,mx,my,a,t,isMobile,lowFx,sizeOverride);
};
async function loadImg(key,src){const im=new Image();await new Promise((res,rej)=>{im.onload=res;im.onerror=rej;im.src=src;});if(key.startsWith('monster_'))im.__qaBossKey=key;window._qaImages[key]=im;}
async function run(){
 for(const [key,src] of Object.entries(window.__qaAssetData))await loadImg(key,src);
 const configs=''' + json.dumps(VIEWPORTS) + ''';
 const bosses=''' + json.dumps(BOSSES) + ''';
 const phases=''' + json.dumps(PHASES) + ''';
 for(const vp of configs){
  const section=document.createElement('section');const head=document.createElement('header');head.textContent=vp.name+' · '+vp.w+'×'+vp.h;section.appendChild(head);
  const cv=document.createElement('canvas');cv.width=vp.w;cv.height=vp.h;section.appendChild(cv);document.getElementById('preview').appendChild(section);
  const ctx=cv.getContext('2d');
  for(const boss of bosses){
   for(const state of phases){
    for(const t of state.times){
     window.__qaVisualAlphaBounds=null;window.__qaSpriteAlphaBounds=null;window.__qaFinishLineX=null;window.__qaPlayfieldRight=null;
     const world={mode:'aeiou',time:t,partyState:'PLAY',players:[],particles:[],popups:[],partyActive:true,
       aeiou:{active:state.active,phase:state.phase,monsterKey:boss,enraged:state.enraged,elapsed:10,shockTimer:state.active?0.30:0,shock:state.active,hazards:[]}};
     renderWorldToCanvas(ctx,vp.w,vp.h,world,{isMobileView:vp.mobile,lowFx:false});
     const visual=window.__qaVisualAlphaBounds;
     const sprite=window.__qaSpriteAlphaBounds;
     const layout=getAeiouBossLayout(computePlayfieldViewport(vp.w,vp.h,'aeiou').w,computePlayfieldViewport(vp.w,vp.h,'aeiou').h,vp.mobile,boss);
     const lineRight=window.__qaFinishLineX+(vp.mobile?5:8);
     const spriteGap=sprite? sprite.left-lineRight: -Infinity;
     const spriteRightMargin=sprite? window.__qaPlayfieldRight-sprite.right: -Infinity;
     const envelopeGap=visual? visual.left-lineRight: -Infinity;
     const rightMargin=visual?window.__qaPlayfieldRight-visual.right:-Infinity;
     const requiredGap=layout.clearGap;
     const rightRequired=AEIOU_BOSS_LAYOUT.minViewportEdgePx;
     // Acceptance is based on the actual rendered boss artwork (including tail)
     // and its right edge. Decorative aura is not allowed to shrink the boss.
     const passed=Boolean(sprite&&spriteGap>=requiredGap-1&&spriteRightMargin>=rightRequired-1);
     window.__qaResults.push({viewport:vp.name,boss,phase:state.name,time:t,
       lineRight:lineRight,spriteLeft:sprite?sprite.left:null,spriteRight:sprite?sprite.right:null,
       spriteGap:spriteGap,spriteRightMargin:spriteRightMargin,
       envelopeLeft:visual?visual.left:null,envelopeRight:visual?visual.right:null,
       envelopeGap:envelopeGap,rightMargin:rightMargin,size:layout.size,
       requiredGap:requiredGap,passed:passed});
    }
   }
  }
  // Landscape contact preview keeps the boss sprites easy to inspect after the line.
  const boss=vp.name.includes('User Join wide')?'octopus':(vp.name.includes('APK')?'owl':'dragon');
  const previewWorld={mode:'aeiou',time:0.41,partyState:'PLAY',players:[],particles:[],popups:[],partyActive:true,
    aeiou:{active:false,phase:'green',monsterKey:boss,enraged:false,elapsed:0,shockTimer:0,shock:false,hazards:[]}};
  renderWorldToCanvas(ctx,vp.w,vp.h,previewWorld,{isMobileView:vp.mobile,lowFx:false});
 }
 window.__qaReady=true;
}
run().catch(e=>{window.__qaError=String(e&&e.stack||e);window.__qaReady=true;});
</script></body></html>'''

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 1600, 'height': 1600}, device_scale_factor=1)
    page.set_content(html, wait_until='load')
    page.wait_for_function('window.__qaReady === true', timeout=120000)
    error = page.evaluate('window.__qaError || null')
    if error:
        raise RuntimeError(error)
    results = page.evaluate('window.__qaResults')
    preview_data = page.evaluate(
        """() => {
          function renderOne(w,h,boss,mobile=false){
            const cv=document.createElement('canvas');cv.width=w;cv.height=h;
            const c=cv.getContext('2d');
            const world={mode:'aeiou',time:0.41,partyState:'PLAY',players:[],particles:[],popups:[],partyActive:true,
              aeiou:{active:false,phase:'green',monsterKey:boss,enraged:false,elapsed:0,shockTimer:0,shock:false,hazards:[]}};
            renderWorldToCanvas(c,w,h,world,{isMobileView:mobile,lowFx:false});
            return cv;
          }
          const hero=renderOne(1838,1024,'cat',false);
          const sheet=document.createElement('canvas');sheet.width=1838;sheet.height=2048;
          const sc=sheet.getContext('2d');
          const bosses=['cat','octopus','dragon','ghost','owl','robot','witch','cyclops'];
          bosses.forEach((boss,i)=>{
            const tile=renderOne(919,512,boss,false);
            const x=(i%2)*919,y=Math.floor(i/2)*512;
            sc.drawImage(tile,x,y);
            sc.fillStyle='rgba(8,13,32,0.74)';sc.fillRect(x,y,220,30);
            sc.fillStyle='#ffffff';sc.font='700 17px sans-serif';sc.fillText(boss.toUpperCase(),x+12,y+21);
          });
          return {hero:hero.toDataURL('image/png').split(',')[1],sheet:sheet.toDataURL('image/png').split(',')[1]};
        }"""
    )
    import base64
    hero_out = ROOT / 'QA' / 'boss_after_finish_tiger_preview_v2.5.9.png'
    sheet_out = ROOT / 'QA' / 'boss_after_finish_all_8_preview_v2.5.9.png'
    hero_out.write_bytes(base64.b64decode(preview_data['hero']))
    sheet_out.write_bytes(base64.b64decode(preview_data['sheet']))
    browser.close()

fails = [r for r in results if not r['passed']]
from PIL import Image
sprite_alpha_bounds = {}
for boss in BOSSES:
    sprite_path = ROOT / 'assets' / 'monsters' / f'monster_{boss}.png'
    with Image.open(sprite_path).convert('RGBA') as sprite_image:
        sprite_alpha_bounds[boss] = {
            'source_size': list(sprite_image.size),
            'alpha_bbox': list(sprite_image.getchannel('A').getbbox() or (0, 0, 0, 0)),
        }

summary = {
    'release': '2.5.9',
    'sprite_alpha_bounds_measured_from_source_pngs': sprite_alpha_bounds,
    'engine': 'Chromium headless; production constants.js + renderer.js + renderWorldToCanvas; production drawGiantMonsterTo rendered on transparency; actual sprite-alpha and full boss-envelope pixels scanned',
    'requirement': 'The full-size boss sprite (including tail) stays after the finish marker and inside the right playfield edge. Decorative aura does not constrain boss scale.',
    'viewports': VIEWPORTS,
    'bosses': BOSSES,
    'phases': PHASES,
    'scenarios': len(results),
    'passed': len(results)-len(fails),
    'failed': len(fails),
    'minimum_sprite_clearance_px': round(min(r['spriteGap'] for r in results), 2),
    'minimum_visual_envelope_clearance_px': round(min(r['envelopeGap'] for r in results), 2),
    'minimum_sprite_right_margin_px': round(min(r['spriteRightMargin'] for r in results), 2),
    'minimum_right_playfield_margin_px': round(min(r['rightMargin'] for r in results), 2),
    'minimum_rendered_boss_size_px': round(min(r['size'] for r in results), 2),
    'failures': fails,
    'preview': str(hero_out.relative_to(ROOT)),
    'contact_sheet': str(sheet_out.relative_to(ROOT)),
    'results': results,
}
(ROOT / 'QA' / 'boss_after_finish_actual_renderer_summary_v2.5.9.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
log = ROOT / 'QA' / 'boss_after_finish_actual_renderer_log_v2.5.9.txt'
log.write_text('\n'.join([f"{r['viewport']} | {r['boss']} | {r['phase']}@{r['time']:.4f} | sprite-tail gap={r['spriteGap']:.1f}px | sprite-right margin={r['spriteRightMargin']:.1f}px | rendered size={r['size']:.1f}px | {'PASS' if r['passed'] else 'FAIL'}" for r in results]) + f"\n\nSUMMARY: {summary['passed']} PASS / {summary['failed']} FAIL; min sprite-tail gap {summary['minimum_sprite_clearance_px']}px; min sprite right margin {summary['minimum_sprite_right_margin_px']}px; min rendered boss size {summary['minimum_rendered_boss_size_px']}px\n",encoding='utf-8')
print(json.dumps({k:summary[k] for k in ['scenarios','passed','failed','minimum_sprite_clearance_px','minimum_sprite_right_margin_px','minimum_rendered_boss_size_px','preview','contact_sheet']},ensure_ascii=False,indent=2))
if fails:
    raise SystemExit(1)
