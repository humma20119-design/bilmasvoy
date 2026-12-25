# Qayta tayyorlash: python3 tools/men_cut.py — manba rasmlar repoda saqlanmaydi. (SVU)
from PIL import Image,ImageOps,ImageFilter; import numpy as np, os, json
from rembg import remove,new_session
U='/mnt/user-data/uploads/';O='/home/claude/bilmasvoy/public/app/img/men/';os.makedirs(O,exist_ok=True);s=new_session('isnet-general-use')
def load(f): return ImageOps.exif_transpose(Image.open(U+f)).convert('RGB')
def cut(c,tail=False):
    A=np.array(remove(c,session=s)); al=np.clip((A[...,3].astype(float)-25)*255/215,0,255)
    if tail: # sichqon dumi: soya kulrang, dum pushti
        r=np.array(c).astype(float); sat=r.max(2)-r.min(2); m=np.clip((sat-16)*14,0,255); m=np.array(Image.fromarray(m.astype(np.uint8)).filter(ImageFilter.MedianFilter(5))).astype(float)
        yy=np.arange(r.shape[0])[:,None]; reg=(yy>r.shape[0]*.52)&(np.arange(r.shape[1])[None]<r.shape[1]*.62)
        dark=(r.mean(2)<205); al=np.where(reg,np.where(sat<12,al*(sat/12)**2,np.maximum(al*(sat>12),m*dark)),al)
        A[...,:3]=np.where((al>0)[...,None],np.array(c),A[...,:3])
    A[...,3]=al; return Image.fromarray(A)
F=.62; meta={}
def pose(f,name,cuts,lefts):
    im=load(f); rs=[cut(im.crop((a,300,b,1250)),name=='sichqon') for a,b in cuts]; bb=[r.getbbox() for r in rs]
    bot=max(b[3] for b in bb); top=min(b[1] for b in bb); w=max(c[0]+b[2]-l for c,b,l in zip(cuts,bb,lefts))+20; h=bot-top+20
    for r,c,l,n in zip(rs,cuts,lefts,'012'):
        W=Image.new('RGBA',(w,h)); x=c[0]-l+10
        if x<0: r=r.crop((-x,0,r.width,r.height)); x=0
        W.paste(r,(x,10-top)); W=W.resize((int(w*F),int(h*F)),Image.LANCZOS); W.save(O+f'{name}{n}.webp',quality=84,method=6)
    meta[name]=dict(w=int(w*F),h=int(h*F),top=top+300)
pose('aa223130-image.jpg','it',[(0,868),(868,1700),(1700,2576)],[55,832,1728])
pose('a211608d-image.jpg','qoy',[(0,868),(868,1690),(1690,2576)],[97,905,1727])
pose('942431e1-image.jpg','sichqon',[(0,742),(742,1770),(1770,2576)],[82,748,1800])
pose('3cea3d8c-image.jpg','tovuq',[(0,830),(830,1720),(1720,2576)],[107,888,1764])
for f,n in [('8607ff5e-image.jpg','bori'),('777a0960-image.jpg','tulki'),('d9b1fd1a-image.jpg','mushuk'),('eef18357-image.jpg','chopon')]:
    r=cut(load(f)); r=r.crop(r.getbbox()); r.thumbnail((760,760),Image.LANCZOS); r.save(O+n+'.webp',quality=84,method=6); meta[n]=r.size
# kichik portretlar (yuzlari): x,y,tomon — nisbiy
H={'bori':(-.05,0,.5),'tulki':(-.03,0,.44),'mushuk':(-.02,0,.40),'chopon':(.28,0,.45),'it0':(.62,0,.40),'qoy0':(.62,0,.40),'sichqon0':(.28,.28,.42),'tovuq0':(.50,0,.40)}
for n,(x,y,z) in H.items():
    im=Image.open(O+n+'.webp').convert('RGBA'); w,h=im.size; k=int(w*z if n!='chopon' else w*.5); 
    c=im.crop((int(x*w)-4,int(y*h)-6,int(x*w)-4+k,int(y*h)-6+k)).resize((132,132),Image.LANCZOS)
    g=np.zeros((132,132,4),np.uint8); t=np.linspace(0,1,132)[:,None]; 
    for i,(a,b) in enumerate(zip((206,220,226),(120,146,84))): g[...,i]=a*(1-t)+b*t
    g[...,3]=255; G=Image.fromarray(g); G.alpha_composite(c); G.convert('RGB').save(O+'h-'+n.rstrip('0')+'.webp',quality=82)
b=load('518fa0b4-image.jpg'); b.crop((0,470,1449,2190)).resize((940,1116),Image.LANCZOS).save(O+'otloq.webp',quality=78,method=6)
print(json.dumps(meta)); os.system(f'du -sh {O}')
o=Image.new('RGB',(1320,900),(70,100,70)); i=0
for n in ['sichqon0','sichqon1','sichqon2','it1']:
    x=Image.open(O+n+'.webp'); x.thumbnail((320,300)); o.paste(x,(i*330,0),x); i+=1
for i,n in enumerate(['bori','tulki','mushuk','chopon','it','qoy','sichqon','tovuq']): o.paste(Image.open(O+f'h-{n}.webp'),(i*160,320))
b=Image.open(O+'otloq.webp'); b.thumbnail((440,430)); o.paste(b,(0,465)); o.save('chk.png')
