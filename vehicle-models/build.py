"""Write dist/index.html with every finished model listed in done.txt and ground-vehicles/done.txt.

--tags also refreshes the script tags in the source index.html.
"""
import re, shutil, os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
FOLDERS = ['ground-vehicles', 'vehicles']
LISTS = {'ground-vehicles': 'ground-vehicles/done.txt', 'vehicles': 'done.txt'}
models = [(f, d) for f in FOLDERS for d in sorted(l.strip() for l in open(LISTS[f]) if l.strip())]
tags = "\n".join(f'<script src="{f}/{d}.js"></script>' for f, d in models)
s = open('index.html').read()
s = re.sub(r'<!-- VEHICLES.*?<!-- /VEHICLES -->', lambda m: '<!-- VEHICLES -->\n' + tags + '\n<!-- /VEHICLES -->', s, flags=re.S)
if '--tags' in sys.argv: open('index.html', 'w').write(s)
shutil.rmtree('dist', ignore_errors=True)
for f in FOLDERS: os.makedirs('dist/' + f)
open('dist/index.html', 'w').write(s)
for f, d in models: shutil.copy(f'{f}/{d}.js', f'dist/{f}/{d}.js')
print(len(models), 'models')
