#!/usr/bin/env python3
"""Regression checks for texture-based VFX and safe orphan-asset cleanup."""
import os, sys, re, json
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()
RENDERER = read('src/render/renderer.js')
LOADER = read('src/assets/asset-loader.js')
CONSTANTS = read('src/core/constants.js')
DIST = read('index.html')
results=[]
def check(tid, desc, cond, detail=''):
    status='PASS' if cond else 'FAIL'
    results.append((tid, status))
    print(f'[{status}] {tid}: {desc}' + (f' ({detail})' if detail else ''))

atlas_path=os.path.join(ROOT,'assets/fx/vfx_atlas.png')
atlas_ok=False
if os.path.isfile(atlas_path):
    with Image.open(atlas_path) as im:
        alpha=im.getchannel('A')
        extrema=alpha.getextrema()
        atlas_ok=(im.mode=='RGBA' and im.size==(768,1152) and extrema[0]==0 and extrema[1]>200)
check('V257-VFX-01','2x4 transparent high-detail VFX atlas exists with expected dimensions',atlas_ok)

sprite_names=['dust','fire','lightning','ice','arcane','water','rock','spark']
check('V257-VFX-02','All eight atlas cells have renderer mappings',all(re.search(rf'\b{name}:\s*\[',RENDERER) for name in sprite_names),','.join(sprite_names))
check('V257-VFX-03','Atlas is preloaded once through the existing asset cache',LOADER.count("loadImage('fx_vfx_atlas', 'assets/fx/vfx_atlas.png')")==1 and "fx_vfx_atlas" in DIST)
check('V257-VFX-04','Boss attack, enrage, cheer, footsteps and bomb impacts use textured effects',all(k in RENDERER for k in ['bossFx','drawVfxSprite(c, \'spark\'','stepPulse','drawVfxSprite(c, \'dust\'','drawVfxSprite(c, \'fire\'']))
check('V257-VFX-05','VFX remain visual-only and respect Reduced Motion / Low FX paths',all(k in RENDERER for k in ['HOST.reducedMotion','!lowFx','lowFx ? 3']))

removed=[
    'assets/ui/crest_fantasy_shield.png','assets/ui/mmorpg_banner_wing.png',
    'assets/ui/mmorpg_btn_blue.png','assets/ui/mmorpg_btn_cyan.png',
    'assets/obstacles/obs_explosion.png'
]
check('V257-CLEAN-01','Confirmed orphan/obsolete image resources are removed',all(not os.path.exists(os.path.join(ROOT,p)) for p in removed),f'count={len(removed)}')
refs='\n'.join([RENDERER,LOADER,CONSTANTS,read('src/styles/main.css'),read('src/templates/body.html')])
check('V257-CLEAN-02','No runtime source points to deleted image resources',all(p not in refs for p in removed))
check('V257-CLEAN-03','Legacy assets needed by live UI remain present',all(os.path.isfile(os.path.join(ROOT,p)) for p in ['assets/ui/mmorpg_btn_gold.png','assets/backgrounds/mmorpg_login_bg.jpg','assets/obstacles/obs_bomb.png']))
manifest=json.loads(read('assets/asset-manifest.json'))
check('V257-CLEAN-04','Asset manifest lists all 8 bosses, all 8 Dash backgrounds and the new Atlas without stale explosion entry',len(manifest.get('monsters',{}))==8 and 'dash_8' in manifest.get('backgrounds',{}) and 'vfx_atlas.png' in manifest.get('visualEffects',{}).get('atlas','') and 'explosion' not in manifest.get('obstacles',{}))

passed=sum(1 for _,s in results if s=='PASS')
failed=len(results)-passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
