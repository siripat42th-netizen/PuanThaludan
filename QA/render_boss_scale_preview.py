#!/usr/bin/env python3
"""Headless Chromium visual harness for the real renderer helpers and delivered boss assets."""
from pathlib import Path
import base64
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
def data_uri(path):
    import mimetypes
    mime = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')

assets = {}
for boss in ['octopus', 'owl', 'dragon']:
    assets[f'monster_{boss}'] = data_uri(ROOT / f'assets/monsters/monster_{boss}.png')
    bg = 'aeiou_octopus' if boss == 'octopus' else ('aeiou_owl' if boss == 'owl' else 'aeiou_dragon')
    assets[f'bg_{boss}'] = data_uri(ROOT / f'assets/backgrounds/{bg}.jpg')

constants = (ROOT / 'src/core/constants.js').read_text(encoding='utf-8')
renderer = (ROOT / 'src/render/renderer.js').read_text(encoding='utf-8')
# Keep the QA artifact generated from the project renderer, rather than reimplementing its geometry.
html = '''<!doctype html><html lang="th"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:#081020;color:white;font:16px sans-serif}
main{display:grid;grid-template-columns:1fr;gap:14px;padding:14px}
section{border:1px solid #536176;border-radius:8px;overflow:hidden;background:#182238}
header{padding:8px 12px;font-weight:700;background:#101a2d}canvas{display:block;width:100%;height:auto}
</style><main>
<section><header>Wide User Join preview · 1536 × 648</header><canvas id="stageCanvas" width="1536" height="648"></canvas></section>
<section><header>Host Web preview · 1440 × 640</header><canvas id="hostCanvas" width="1440" height="640"></canvas></section>
<section><header>Desktop preview · 1280 × 720</header><canvas id="desktopCanvas" width="1280" height="720"></canvas></section>
</main><script>
window.HOST={reducedMotion:true}; window._qaImages={};
window.AssetLoader={getReady:(key)=>window._qaImages[key]||null};
</script>'''
html += '<script>' + constants + '</script>'
html += '<script>' + renderer + '</script>'
html += '<script>window.__qaAssetSrc=' + repr(assets).replace("'", '"') + ';</script>'
html += '''<script>
(async()=>{
 const load=(src)=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
 const ids=['octopus','owl','dragon'];
 for(const id of ids){window._qaImages['monster_'+id]=await load(window.__qaAssetSrc['monster_'+id]);window._qaImages['bg_'+id]=await load(window.__qaAssetSrc['bg_'+id]);}
 const configs=[['stageCanvas','octopus'],['hostCanvas','owl'],['desktopCanvas','dragon']];
 for(const [id,boss] of configs){
  const cv=document.getElementById(id), c=cv.getContext('2d'), w=cv.width,h=cv.height;
  const bg=window._qaImages['bg_'+boss];
  drawCoverImageTo(c,bg,0,0,w,h,1);
  const bossSize=getGiantMonsterSize(w,h);
  const center=getAeiouBossCenterX(w,bossSize);
  drawGiantMonsterTo(c,w,h,center,h*0.54,{monsterKey:boss,active:true,phase:'red',enraged:true,elapsed:10},0,false,true);
  drawFinishLineTo(c,w,h,AEIOU_BOSS_LAYOUT.finishLineX,false);
  c.fillStyle='rgba(5,10,25,.72)';c.fillRect(12,h-44,420,30);
  c.fillStyle='#fff';c.font='bold 18px sans-serif';c.textAlign='left';
  const peakRight=center+bossSize*AEIOU_BOSS_LAYOUT.maxLungeScale*.5+5;
  c.fillText('Boss size '+Math.round(bossSize)+' px · finish clearance '+Math.round(AEIOU_BOSS_LAYOUT.finishLineX*w-peakRight)+' px',22,h-23);
 }
 window.__qaReady=true;
})();
</script></html>'''

out = ROOT / 'QA' / 'boss_scale_visual_preview.png'
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1600, 'height': 1500}, device_scale_factor=1)
    page.set_content(html, wait_until='load')
    page.wait_for_function('window.__qaReady === true', timeout=60000)
    page.screenshot(path=str(out), full_page=True)
    browser.close()
print(out)
