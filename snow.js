(()=>{
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const c=document.createElement('canvas'),g=c.getContext('2d');
c.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:50';
document.body.append(c);
const names=[...document.querySelectorAll('.scene h1 span')];
let W,H,dots=[],big=[],loose=[],caps=[],m={x:-999,y:-999,vx:0,vy:0},last=0,wait=0;
const rnd=(a,b)=>a+Math.random()*(b-a);

/* har naam ke letters ki upar wali shape nikalna, taake barf us par tike */
function shape(el){
  const s=getComputedStyle(el),r=el.getBoundingClientRect(),o=document.createElement('canvas'),x=o.getContext('2d');
  const font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  o.width=Math.ceil(r.width)||1;o.height=Math.ceil(r.height)||1;
  x.font=font;const t=el.textContent,mt=x.measureText(t);
  const a=mt.fontBoundingBoxAscent,d=mt.fontBoundingBoxDescent;
  x.fillText(t,0,(o.height-a-d)/2+a);
  const px=x.getImageData(0,0,o.width,o.height).data,top=[];
  for(let i=0;i<o.width;i++){let y=0;while(y<o.height&&px[(y*o.width+i)*4+3]<100)y++;top[i]=y<o.height?y:null}
  return{el,top,pile:new Array(o.width).fill(0),balls:[]};
}
function size(){
  const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);
  const n=Math.min(170,W*H/8000|0);
  dots=Array.from({length:n},()=>({x:rnd(0,W),y:rnd(0,H),r:rnd(.7,1.9),s:rnd(.25,.8),p:rnd(0,6),vx:0,vy:0}));
  caps=names.map(shape);big=[];
}
function stack(cap,b){
  for(let i=Math.max(0,b.x-b.r|0);i<Math.min(cap.pile.length,b.x+b.r);i++)cap.pile[i]=Math.min(18,cap.pile[i]+b.r*.45);
}
function ball(x,y,r){
  g.fillStyle='#fff';g.shadowColor=document.documentElement.dataset.theme==='dark'?'transparent':'#0007';g.shadowBlur=5;g.beginPath();g.arc(x,y,r,0,7);g.fill();
}
addEventListener('pointermove',e=>{
  if(m.x>-999){m.vx=e.clientX-m.x;m.vy=e.clientY-m.y}
  m.x=e.clientX;m.y=e.clientY;
},{passive:true});
addEventListener('pointerup',e=>{if(e.pointerType==='touch')m.x=m.y=-999});
document.documentElement.addEventListener('mouseleave',()=>m.x=m.y=-999);

function frame(t){
  const k=Math.min((t-last)/16.7||1,3);last=t;
  g.clearRect(0,0,W,H);
  const dark=document.documentElement.dataset.theme==='dark';
  /* bareek barf: cursor se door bhagti hai aur ghoomti hai */
  g.fillStyle='#fff';g.shadowColor=dark?'transparent':'#0008';g.shadowBlur=3;
  for(const p of dots){
    const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);
    if(d<110&&d>0){const f=1-d/110;p.vx+=(dx/d*.9+m.vx*.06)*f*k;p.vy+=(dy/d*.9+m.vy*.06)*f*k}
    p.vx*=.94;p.vy*=.94;p.p+=.02*k;
    p.x+=(p.vx+Math.sin(p.p)*.25)*k;p.y+=(p.vy+p.s)*k;
    if(p.y>H+5){p.y=-5;p.x=rnd(0,W)}
    p.x=(p.x+W)%W;
    g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();
  }
  /* moti barf: zyada tar naam ke upar girti hai */
  wait-=k;
  if(wait<0&&big.length<45){
    wait=5;
    let x=rnd(0,W);
    if(caps.length&&Math.random()<.75){const r=caps[Math.random()*caps.length|0].el.getBoundingClientRect();x=rnd(r.left,r.right)}
    big.push({x,y:-8,r:rnd(3,6.5),s:rnd(1.1,2)});
  }
  const rects=caps.map(a=>a.el.getBoundingClientRect());
  big=big.filter(b=>{
    const old=b.y;b.y+=b.s*k;
    for(let j=0;j<caps.length;j++){
      const a=caps[j],r=rects[j],i=b.x-r.left|0;
      if(a.top[i]==null||a.pile[i]>=18)continue;
      const s=r.top+a.top[i]-a.pile[i];
      if(old+b.r<=s+2&&b.y+b.r>=s){
        const n={x:b.x-r.left,y:s-r.top-b.r*.6,r:b.r};
        a.balls.push(n);stack(a,n);return false;
      }
    }
    ball(b.x,b.y,b.r);return b.y<H+10;
  });
  /* naam par jami barf: cursor lagte hi gir jati hai */
  caps.forEach((a,j)=>{
    const r=rects[j];let hit=false;
    a.balls=a.balls.filter(b=>{
      const x=r.left+b.x,y=r.top+b.y;
      if(Math.hypot(x-m.x,y-m.y)<34){
        loose.push({x,y,r:b.r,vx:m.vx*.25+(x-m.x)*.08+rnd(-1,1),vy:m.vy*.15-rnd(1,3)});
        hit=true;return false;
      }
      ball(x,y,b.r);return true;
    });
    if(hit){a.pile.fill(0);a.balls.forEach(b=>stack(a,b))}
  });
  loose=loose.filter(b=>{
    b.vy+=.22*k;b.x+=b.vx*k;b.y+=b.vy*k;
    ball(b.x,b.y,b.r);return b.y<H+10;
  });
  m.vx*=.8;m.vy*=.8;
  requestAnimationFrame(frame);
}
let tm;addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(size,200)});
document.fonts.ready.then(()=>{size();requestAnimationFrame(frame)});
})();
