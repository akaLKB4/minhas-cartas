"""Gera data/index.bin (assinatura visual de cada carta) baixando as imagens pequenas."""
import json,os,io,sys,time,urllib.request,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'..','data'); CACHE=sys.argv[1] if __name__=='__main__' else None
GW,GH=12,16
# grid() ignora ~8% de cada lado: só o miolo da carta conta, nunca o fundo da mesa
def box(a,r):  # média em janela (2r+1)², cortada nas bordas
    h,w=a.shape; p=np.zeros((h+1,w+1)); p[1:,1:]=a.cumsum(0).cumsum(1); y,x=np.arange(h),np.arange(w)
    y0,y1,x0,x1=np.clip(y-r,0,h),np.clip(y+r+1,0,h),np.clip(x-r,0,w),np.clip(x+r+1,0,w)
    return (p[y1][:,x1]-p[y0][:,x1]-p[y1][:,x0]+p[y0][:,x0])/((y1-y0)[:,None]*(x1-x0)[None])
def desc(a):  # GHxGWx3 -> 192 de contraste local + 2x48 de cor. Igual a describe() em matcher.js
    k=np.array([.299,.587,.114]); l=a@k; d=l-box(l,2); d=np.clip(d/(np.sqrt(box(d*d,2))+6),-2,2)
    c=a.reshape(GH//2,2,GW//2,2,3).mean((1,3)); cl=c@k; out=[d.ravel()]
    for i in(0,2):
        u=(c[...,i]-cl)/(cl+20); out.append((u-u.mean()).ravel()*3)
    return np.concatenate(out).astype('f4')
def grid(im):
    t=np.asarray(im.convert('RGB').resize((72,96),Image.BOX),dtype='f4')[8:88,6:66]
    return t.reshape(GH,5,GW,5,3).mean((1,3))
def urls(c,s):
    if c[6]==0:b=f"https://images.pokemontcg.io/{s}/{c[4]}";return b+'.png',b+'_hires.png'
    if isinstance(c[6],str):b=f"https://assets.tcgdex.net/en/{c[6]}";return b+'/low.webp',b+'/high.webp'
    return c[6]
def fetch(u):
    for k in range(4):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
            if len(b)==186316: raise ValueError('imagem genérica de "não encontrada"')
            return Image.open(io.BytesIO(b))
        except Exception as e:
            err=e; time.sleep(1.5*k)
    raise err
if __name__=='__main__':
    J=json.load(open(f'{D}/cards.json')); C=J['cards']; done={}
    if os.path.exists(CACHE):
        z=np.load(CACHE); done=dict(zip(z['ids'].tolist(),z['v']))
    todo=[c for c in C if c[0] not in done]; fail=[]
    def save(): np.savez(CACHE,ids=np.array(list(done)),v=np.array(list(done.values())))
    def one(c):
        try: return c[0],desc(grid(fetch(urls(c,J['sets'][c[3]][0])[0])))
        except Exception as e: return c[0],e
    with ThreadPoolExecutor(24) as ex:
        for i,(k,v) in enumerate(ex.map(one,todo)):
            if isinstance(v,Exception): fail.append((k,str(v)[:60]))
            else: done[k]=v
            if i%2000==1999: save(); print(i+1,'/',len(todo),'falhas',len(fail),flush=True)
    save(); print('falhas',len(fail),fail[:8])
    ok=np.array([c[0] in done for c in C]); V=np.zeros((len(C),GW*GH*3//2),'f4')
    for i,c in enumerate(C):
        if ok[i]: V[i]=done[c[0]]
    m=V[ok].mean(0); W=V-m; W[~ok]=0
    W/=np.linalg.norm(W,axis=1,keepdims=True)+1e-9
    with open(f'{D}/index.bin','wb') as f:  # média (float32) + assinaturas (int8)
        f.write(m.astype('<f4').tobytes()+np.clip(np.round(W*600),-127,127).astype('i1').tobytes())
    print('index.bin',os.path.getsize(f'{D}/index.bin')//1024,'KB')
