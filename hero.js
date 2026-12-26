// 첫 화면: 사과가 떨어지며 격자가 휘는 그림. 사과를 누르면 다시 떨어진다.
{
const c=document.querySelector('.slides canvas'),g=c.getContext('2d');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W=0,H=0,t0=0,raf=0,hit=[0,0,0];
const CREAM='#efe8d8',BG='#141213';
function draw(t){ // t: 떨어진 뒤 지난 초
  g.clearRect(0,0,W,H);
  const R=Math.min(W*(W<600?.66:.47),H*.66),cx=W/2,cy=H*.635,land=.55;
  const p=Math.min(t/land,1),s=t-land;
  const depth=s<=0?0:.3*(1-Math.exp(-3.2*s)*Math.cos(9*s));
  const a=.16,ca=Math.cos(a),sa=Math.sin(a);
  const P=(x,z)=>{const y=depth/(1+(x*x+z*z)/.07)*.9,X=x*R,Y=z*R*.36+y*R;return[cx+X*ca-Y*sa,cy+X*sa+Y*ca]};
  g.strokeStyle=CREAM;g.lineJoin='round';
  const line=(f,n)=>{g.beginPath();for(let i=0;i<=n;i++){const q=f(i/n);i?g.lineTo(...q):g.moveTo(...q)}g.stroke()};
  g.lineWidth=Math.max(1,R*.0045);g.globalAlpha=.8;
  for(let i=-7;i<=7;i++){const k=i/8,m=Math.sqrt(1-k*k);line(u=>P(k,(u*2-1)*m),48);line(u=>P((u*2-1)*m,k),48)}
  g.globalAlpha=1;g.lineWidth=Math.max(1.5,R*.008);line(u=>P(Math.cos(u*6.2832),Math.sin(u*6.2832)),90);
  // 사과
  const r=R*(W<600?.29:.25),[bx,by]=P(0,0),y=by-r*.92-(1-p*p)*(H*.75);
  hit=[bx,y,r*1.2];
  g.save();g.translate(bx,y);g.rotate(a);g.scale(r,r);g.lineWidth=.045;g.lineCap='round';
  g.fillStyle='#8b2e35';g.beginPath();g.moveTo(0,-.72);
  g.bezierCurveTo(.35,-.98,1.05,-.9,1.04,-.1);g.bezierCurveTo(1.02,.6,.55,1.08,0,.94);
  g.bezierCurveTo(-.55,1.08,-1.02,.6,-1.04,-.1);g.bezierCurveTo(-1.05,-.9,-.35,-.98,0,-.72);g.fill();
  g.save();g.clip();g.fillStyle='#64202a';g.beginPath();g.ellipse(.52,.38,.95,1.05,.3,0,7);g.rect(-3,-3,6,6);g.fill('evenodd');
  g.fillStyle='#8b2e35';g.beginPath();g.ellipse(-.16,-.24,1.1,1.14,0,0,7);g.fill();
  g.strokeStyle='#d9948a';g.lineWidth=.07;g.beginPath();g.arc(-.05,.02,.78,3.35,4.15);g.stroke();g.restore();
  g.strokeStyle=CREAM;g.lineWidth=.045;g.stroke();
  g.beginPath();g.moveTo(-.27,-.68);g.quadraticCurveTo(0,-.4,.27,-.68);g.stroke();
  g.lineWidth=.08;g.beginPath();g.moveTo(0,-.55);g.quadraticCurveTo(.02,-.95,-.1,-1.22);g.stroke();
  g.lineWidth=.045;g.fillStyle=BG;g.beginPath();g.moveTo(.1,-.92);g.quadraticCurveTo(.2,-1.35,.75,-1.38);g.quadraticCurveTo(.68,-.92,.1,-.92);g.fill();g.stroke();
  g.restore();
}
function tick(now){const t=(now-t0)/1000;draw(Math.min(t,4));raf=t<4?requestAnimationFrame(tick):0}
function drop(){cancelAnimationFrame(raf);if(still){draw(4);return}t0=performance.now();raf=requestAnimationFrame(tick)}
const heroRO=new ResizeObserver(()=>{const w=c.clientWidth,h=c.clientHeight;if(!w||w===W&&h===H)return;const first=!W;W=w;H=h;const d=Math.min(devicePixelRatio||1,2);c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0);if(first)drop();else if(!raf)draw(4)});
heroRO.observe(c);
c.addEventListener('click',e=>{const b=c.getBoundingClientRect();if(Math.hypot(e.clientX-b.left-hit[0],e.clientY-b.top-hit[1])<hit[2])drop()});

const s=document.querySelector('.slides'),ctl=document.querySelector('.ctl'),n=s.children.length;
const arrow=d=>`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="${d}"/></svg>`;
ctl.innerHTML=`<button data-d="-1" aria-label="이전 화면">${arrow('M12 4l-6 6 6 6')}</button>`+[...s.children].map((_,i)=>`<button data-i="${i}" aria-label="${i+1}번째 화면"><i></i></button>`).join('')+`<button data-d="1" aria-label="다음 화면">${arrow('M8 4l6 6-6 6')}</button>`;
const at=()=>Math.round(s.scrollLeft/(s.clientWidth||1)),to=i=>s.scrollTo({left:((i+n)%n)*s.clientWidth,behavior:still?'auto':'smooth'});
const mark=()=>ctl.querySelectorAll('[data-i]').forEach((b,i)=>i===at()?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
ctl.addEventListener('click',e=>{const b=e.target.closest('button');if(b)to(b.dataset.i?+b.dataset.i:at()+ +b.dataset.d)});
s.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();to(at()+(e.key==='ArrowRight'?1:-1))}});
s.addEventListener('scroll',mark,{passive:true});mark();
}
