// Reconhecimento: compara a foto com a assinatura visual de todas as cartas.
// Roda como Web Worker no app e com require() no teste.
const GW=12,GH=16,DIM=288,FW=120,FH=168,PAD=30,CW=FW+2*PAD,CH=FH+2*PAD; // moldura FWxFH com margem PAD
let mean,vecs,N=0;
function load(buf){mean=new Float32Array(buf,0,DIM);vecs=new Int8Array(buf,DIM*4);N=vecs.length/DIM}
function integral(px,CW,CH){
  const W=CW+1,I=[0,1,2].map(()=>new Float64Array(W*(CH+1)));I.w=CW;I.h=CH;
  for(let c=0;c<3;c++)for(let y=0;y<CH;y++){let r=0;for(let x=0;x<CW;x++){r+=px[(y*CW+x)*4+c];I[c][(y+1)*W+x+1]=I[c][y*W+x+1]+r}}
  return I;
}
const cl2=v=>v<-2?-2:v>2?2:v;
function blur(a){const o=new Float32Array(192);
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){let s=0,n=0;
    for(let j=Math.max(0,y-2);j<=Math.min(GH-1,y+2);j++)for(let i=Math.max(0,x-2);i<=Math.min(GW-1,x+2);i++){s+=a[j*GW+i];n++}
    o[y*GW+x]=s/n}
  return o}
function describe(I,x0,y0,w,h){
  const CW=I.w,CH=I.h,W=CW+1,g=[new Float32Array(192),new Float32Array(192),new Float32Array(192)],L=new Float32Array(192),o=new Float32Array(DIM);
  const cl=(v,m)=>v<0?0:v>m?m:v;
  for(let j=0;j<GH;j++){
    const a=cl(Math.round(y0+h*j/GH),CH-1),b=Math.max(a+1,cl(Math.round(y0+h*(j+1)/GH),CH));
    for(let i=0;i<GW;i++){
      const p=cl(Math.round(x0+w*i/GW),CW-1),q=Math.max(p+1,cl(Math.round(x0+w*(i+1)/GW),CW)),n=(b-a)*(q-p),k=j*GW+i;
      for(let c=0;c<3;c++){const S=I[c];g[c][k]=(S[b*W+q]-S[a*W+q]-S[b*W+p]+S[a*W+p])/n}
      L[k]=.299*g[0][k]+.587*g[1][k]+.114*g[2][k];
    }
  }
  // contraste local: imune a sombra, reflexo e exposição
  const d=blur(L).map((m,k)=>L[k]-m),v=blur(d.map(x=>x*x));
  for(let k=0;k<192;k++)o[k]=cl2(d[k]/(Math.sqrt(v[k])+6));
  for(const[c,at]of[[0,192],[2,240]]){let m=0;
    for(let j=0;j<8;j++)for(let i=0;i<6;i++){const k=j*2*GW+i*2,f=A=>(A[k]+A[k+1]+A[k+GW]+A[k+GW+1])/4,l=f(L);m+=o[at+j*6+i]=(f(g[c])-l)/(l+20)}
    m/=48;for(let t=0;t<48;t++)o[at+t]=(o[at+t]-m)*3}
  let n=0;for(let t=0;t<DIM;t++){o[t]-=mean[t];n+=o[t]*o[t]}
  n=Math.sqrt(n)+1e-9;for(let t=0;t<DIM;t++)o[t]/=n*600;
  return o;
}
function scan(q,best,subset){
  const M=subset?subset.length:N;let top=-9;
  for(let z=0;z<M;z++){const i=subset?subset[z]:z;let s=0,k=i*DIM;
    for(let t=0;t<DIM;t+=4)s+=q[t]*vecs[k+t]+q[t+1]*vecs[k+t+1]+q[t+2]*vecs[k+t+2]+q[t+3]*vecs[k+t+3];
    if(s>best[i])best[i]=s;if(s>top)top=s}
  return top;
}
// views: a mesma foto em algumas rotações, cada uma RGBA CWxCH
function match(views,count=24){
  const best=new Float32Array(N).fill(-9),tries=[];
  const box=(I,s,a,dx,dy)=>{const w=FW*s*a*5/6,h=FH*s*5/6; /* só o miolo da carta */ return describe(I,(CW-w)/2+dx,(CH-h)/2+dy,w,h)};
  const Is=views.map(v=>integral(v,CW,CH));
  Is.forEach((I,r)=>{for(const s of[.86,.94,1.02])for(const dx of[-6,0,6])for(const dy of[-6,0,6])
    tries.push({r,s,a:1,dx,dy,v:scan(box(I,s,1,dx,dy),best)})});
  tries.sort((a,b)=>b.v-a.v);
  // refino: só as cartas promissoras, em volta dos melhores enquadramentos
  let sub=[...best.keys()].sort((a,b)=>best[b]-best[a]).slice(0,600),beam=tries.slice(0,6);
  for(const f of[1,.5,.25]){const nx=[...beam];
    for(const b of beam)for(const[s,a,x,y]of[[.05,0,0,0],[-.05,0,0,0],[0,.05,0,0],[0,-.05,0,0],[0,0,4,0],[0,0,-4,0],[0,0,0,5],[0,0,0,-5]]){
      const t={r:b.r,s:b.s+s*f,a:b.a+a*f,dx:b.dx+x*f,dy:b.dy+y*f};t.v=scan(box(Is[t.r],t.s,t.a,t.dx,t.dy),best,sub);nx.push(t)}
    beam=nx.sort((a,b)=>b.v-a.v).slice(0,4)}
  return sub.sort((a,b)=>best[b]-best[a]).slice(0,count).map(i=>({i,s:best[i]}));
}
if(typeof module!=='undefined')module.exports={load,match,CW,CH,FW,FH};
else{
  const ready=fetch('data/index.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(load);
  ready.then(()=>postMessage({ready:1}),()=>postMessage({ready:0}));
  onmessage=async e=>{try{await ready;postMessage({id:e.data.id,res:match(e.data.views)})}catch(x){postMessage({id:e.data.id,err:String(x)})}};
}
