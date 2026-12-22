"""Write dist/index.html containing only the finished vehicles listed in done.txt."""
import re, shutil, os
done = [l.strip() for l in open('done.txt') if l.strip()]
s = open('index.html').read()
tags = "\n".join(f'<script src="vehicles/{d}.js"></script>' for d in sorted(done, key=lambda d:int(d.split("-")[0])))
s = re.sub(r'<!-- VEHICLES.*?<!-- /VEHICLES -->', '<!-- VEHICLES -->\n'+tags+'\n<!-- /VEHICLES -->', s, flags=re.S)
os.makedirs('dist/vehicles', exist_ok=True)
open('dist/index.html','w').write(s)
for d in done: shutil.copy(f'vehicles/{d}.js', f'dist/vehicles/{d}.js')
print(len(done), 'vehicles')
