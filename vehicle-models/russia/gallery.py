"""Build the two private galleries from the finished files: python3 gallery.py <out dir> [nation]
<out>/units      every model in roster.json that exists, in roster order
<out>/buildings  every finished file in building-standard/<nation>/"""
import json, os, re, shutil, sys
N=sys.argv[2] if len(sys.argv)>2 else 'russia'
V=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D=f'{V}/{N}'; S=V+'/building-standard'; out=sys.argv[1]
def page(src, dst, tags, edits):
    s=open(src).read()
    for a,b in edits:
        assert a in s, a; s=s.replace(a,b)
    s=re.sub(r'<!-- VEHICLES -->.*?<!-- /VEHICLES -->', lambda m:'<!-- VEHICLES -->\n'+'\n'.join(f'<script src="{t}"></script>' for t in tags)+'\n<!-- /VEHICLES -->', s, flags=re.S)
    open(dst,'w').write(s)
u=out+'/units'; shutil.rmtree(u, ignore_errors=True); os.makedirs(u+'/vehicles'); tags=[]
for k,f in json.load(open(D+'/roster.json')).items():
    if k=='_': continue
    for p in ([f] if isinstance(f,str) else f):
        if os.path.exists(f'{V}/{p}'):
            n=p.replace('/vehicles/','/').replace('/','_'); shutil.copy(f'{V}/{p}', f'{u}/vehicles/{n}'); tags.append('vehicles/'+n)
page(D+'/index.html', u+'/index.html', tags, [])
b=out+'/buildings'; shutil.rmtree(b, ignore_errors=True); os.makedirs(f'{b}/{N}'); bt=[]
KITS=['building-kit.js']+[k+'-kit.js' for k in {'france':['russia','france'],'israel':['russia','france','israel'],'iran':['russia','france','israel','iran']}.get(N,[N])]  # later kits build on the earlier ones' roofs, walls and trim
for f in KITS: shutil.copy(f'{S}/{f}', f'{b}/{f}')
order=['hq','mill']; names=sorted(f[:-3] for f in os.listdir(f'{S}/{N}') if f.endswith('.js'))
for n in [x for x in order if x in names]+[x for x in names if x not in order]:
    shutil.copy(f'{S}/{N}/{n}.js', f'{b}/{N}/{n}.js'); bt.append(f'{N}/{n}.js')
page(D+'/buildings.html', b+'/index.html', KITS+bt, [])
print(len(tags),'units',len(bt),'building files')
