import re
p='/home/user/kit/index.html'; s=open(p).read()
done=[l.strip() for l in open('/home/user/kit/done.txt') if l.strip()]
tags="\n".join(f'<script src="vehicles/{d}.js"></script>' for d in sorted(done))
s=re.sub(r'<!-- VEHICLES.*?<!-- /VEHICLES -->','<!-- VEHICLES (one file each, built independently) -->\n'+tags+'\n<!-- /VEHICLES -->',s,flags=re.S)
open(p,'w').write(s)
