// JMP 홈페이지 화면. 저장과 로그인은 store.js가 맡는다.
{
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const E=v=>String(v??'').replace(/[&<>"']/g,m=>`&#${m.charCodeAt()};`);
const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const dot=v=>v?v.replace(/-0?/g,'. '):'';
const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const ST=['시작 전','진행 중','완료됨','중단됨'],KIND=['동아리 내 활동','연합활동','포럼','학술교류'];
const TABS=[['home','홈'],['about','소개'],['activity','활동'],['plan','계획서'],['report','보고서'],['apply','지원'],['manage','관리']];
const D=JMPStore;
let S,role,view={plan:{m:'list'},report:{m:'list'},act:null},filt={q:'',st:'',kind:''},busy=false,checked=null;
const sync=()=>{S=D.S;role=D.role};sync();
const save=()=>D.saveDraft();

let tt;const toast=m=>{const t=$('.toast');t.textContent=m;clearTimeout(tt);tt=setTimeout(()=>t.textContent='',2600)};
const inside=()=>role!=='guest';
const MSG={'permission-denied':'권한이 없어 저장하지 못했습니다','slow':'인터넷이 불안정합니다. 창을 닫지 말고 잠시 뒤 확인해 주세요','unavailable':'인터넷 연결을 확인해 주세요','auth/popup-blocked':'로그인 창이 막혔습니다. 팝업을 허용해 주세요','auth/unauthorized-domain':'Firebase의 승인된 도메인에 이 주소를 추가해야 합니다','auth/network-request-failed':'인터넷 연결을 확인해 주세요','resource-exhausted':'오늘 무료 사용량을 넘었습니다. 내일 다시 열립니다'};
const oops=e=>{if(/popup-closed|cancelled-popup/.test(e?.code))return;console.warn(e);toast(MSG[e?.code]||'처리하지 못했습니다. 다시 시도해 주세요')};
// 저장이 끝난 뒤에만 다음 화면으로 넘어간다. 실패하면 쓰던 내용이 그대로 남는다
async function run(job,after,btn){if(btn){if(btn.disabled)return;btn.disabled=true}try{await job();sync();busy=false;after?.()}catch(e){oops(e)}finally{if(btn)btn.disabled=false}}
function login(){
  if(!D.live)return;if(D.status==='off')return toast('로그인은 준비 중입니다');if(D.status==='fail')return toast('로그인 서버에 연결하지 못했습니다. 다른 인터넷으로 시도해 주세요');if(D.status==='loading')return toast('잠시 뒤 다시 눌러 주세요');
  const ua=navigator.userAgent; // 구글은 앱 안 브라우저 로그인을 막는다
  if(/KAKAOTALK/i.test(ua)){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);return}
  if(/Instagram|FBAN|FBAV|Line\//i.test(ua))return toast('크롬이나 사파리에서 열면 로그인할 수 있습니다');
  D.login().catch(oops)}

/* ---------- 양식 ---------- */
const F={
plan:{name:'계획서',f:[
  {k:'title',l:'활동명',req:1,w:1,max:200},{k:'date',l:'활동 예정일',t:'date'},{k:'team',l:'조원',h:'쉼표로 구분'},
  {k:'body',l:'활동 내용',t:'area',w:1},{k:'items',l:'준비물',t:'area',w:1}]},
report:{name:'보고서',f:[
  {k:'title',l:'실험 제목',req:1,w:1,max:200},{k:'date',l:'실험 일자',t:'date'},{k:'cond',l:'실험실 조건',h:'온도, 습도, 기압 등'},{k:'by',l:'실험자'},{k:'team',l:'공동실험자',h:'쉼표로 구분'},
  {k:'goal',l:'실험 목적',t:'area',w:1,h:'어떤 결과를 얻으려는 실험인지 간단명료하게'},
  {k:'theory',l:'이론적 배경',t:'area',w:1,h:'실험 과정과 결과 해석에 필요한 이론'},
  {k:'items',l:'준비물',t:'area',w:1,h:'사용한 기구와 재료를 상세하게'},
  {k:'how',l:'실험 방법',t:'area',w:1,h:'장치와 과정을 순서대로 구체적으로. 가능하면 간단한 그림 함께'},
  {k:'result',l:'실험 결과',t:'area',w:1,h:'측정값으로 결과 계산. 중요한 계산 과정은 핵심만'},
  {k:'table',l:'측정값 표',t:'table',w:1,h:'첫 줄에는 항목과 단위를 함께 적기'},
  {k:'links',l:'그림과 그래프 링크',t:'links',w:1,h:'구글 드라이브 등의 주소를 한 줄에 하나씩'},
  {k:'end',l:'결론',t:'area',w:1,h:'실험 결과를 근거로 실험 목적에 답하기'},
  {k:'talk',l:'결론에 대한 논의',t:'area',w:1,h:'이론적 예상과 비교, 오차 원인의 정량적 설명, 개선점과 소감'},
  {k:'ref',l:'참고 문헌',t:'area',w:1}]}
};
const blank=()=>Array.from({length:3},()=>['','','']);
function field(kind,x,d){
  const id=kind+'-'+x.k,v=d[x.k]??'',hint=x.h?`<div class="hint" id="${id}-h">${x.h}</div>`:'',desc=`aria-describedby="${x.h?id+'-h ':''}${id}-e"`;
  let c;
  if(x.t==='table'){const T=d.table||blank();
    c=`<div class="scroll"><table class="grid">${T.map((r,i)=>`<tr>${r.map((q,j)=>`<td><input data-cell="${i},${j}" aria-label="${i+1}행 ${j+1}열" value="${E(q)}"></td>`).join('')}</tr>`).join('')}</table></div><div class="row" style="margin-top:6px">${[['행 추가','r+'],['열 추가','c+'],['행 빼기','r-'],['열 빼기','c-']].map(([l,a])=>`<button type="button" class="btn b s" data-act="grid" data-v="${a}">${l}</button>`).join('')}</div>`;
    return `<div class="w"><div class="lab">${x.l}</div>${hint}${c}</div>`}
  c=x.t==='area'||x.t==='links'?`<textarea id="${id}" data-k="${x.k}" ${x.max?`maxlength="${x.max}"`:''} ${desc}>${E(v)}</textarea>`:`<input id="${id}" data-k="${x.k}" type="${x.t||'text'}" ${x.max?`maxlength="${x.max}"`:''} value="${E(v)}" ${desc}>`;
  return `<div class="${x.w?'w':''}"><label for="${id}">${x.l}${x.req?' (필수)':''}</label>${hint}${c}<div class="err" id="${id}-e" aria-live="polite"></div></div>`;
}
const locked=(what,need='member')=>{
  const u=D.user,no=u&&!(need==='admin'&&role==='member');
  const say=!D.live?`구글 로그인 후 ${need==='admin'?'관리자':'부원'}로 등록된 계정만 볼 수 있습니다.`:D.status==='loading'?'로그인 상태를 확인하고 있습니다.':no?`${E(u.email)} 계정은 아직 부원으로 등록되지 않았습니다. 기장에게 이 이메일을 알려 주세요.`:u?'관리자 권한이 필요합니다.':'부원으로 등록된 구글 계정으로 로그인해 주세요.';
  const b=!D.live?`<button class="btn" data-role="${need}">${need==='admin'?'관리자':'부원'} 화면으로 보기</button>`:D.status==='loading'?'':u?'<button class="btn b" data-act="logout">다른 계정으로 로그인</button>':'<button class="btn" data-act="login">구글로 로그인</button>';
  return`<div class="lock">${LOCK}<h2>${what}</h2><p>${say}</p>${b}</div>`};
const del=(act,id)=>`<button class="btn b s" data-act="${act}" data-id="${id}">삭제</button>`;

function docs(kind){
  const r=$('#r-'+kind),{name,f}=F[kind],v=view[kind];
  if(!inside()){r.innerHTML=locked(`${name}는 부원만 볼 수 있습니다`);return}
  if(v.m==='edit'){const d=S.draft[kind]||(S.draft[kind]={});
    r.innerHTML=`<div class="row end"><h2>${d.id?name+' 수정':'새 '+name}</h2><button class="btn b s" data-act="list" data-kind="${kind}">목록</button></div>
    ${kind==='plan'?'<p class="note" style="margin:16px 0 0">임시 양식입니다. 정식 계획서 양식을 받으면 항목을 바꿉니다.</p>':''}
    <form class="form" data-form="${kind}" style="margin-top:24px" novalidate>${f.map(x=>field(kind,x,d)).join('')}<div class="w row"><button class="btn">저장</button><button type="button" class="btn b" data-act="drop" data-kind="${kind}">작성 취소</button><span class="hint">쓰는 동안 이 기기에 자동으로 보관됩니다</span></div></form>`;return}
  const o=v.m==='read'&&S[kind].find(x=>x.id===v.id);
  if(o){r.innerHTML=`<div class="row end"><button class="btn b s" data-act="list" data-kind="${kind}">목록</button><div class="row"><button class="btn b s" data-act="edit" data-kind="${kind}" data-id="${o.id}">수정</button>${!D.live||role==='admin'||o.uid===D.user?.uid?`<button class="btn b s" data-act="deldoc" data-kind="${kind}" data-id="${o.id}">삭제</button>`:''}${D.live?'<button class="btn b s" data-act="print">인쇄, PDF 저장</button>':''}</div></div><article class="paper"><h2 style="margin-top:24px">${E(o.title)}</h2>${f.slice(1).map(x=>{
      const q=o[x.k];
      if(x.t==='table'){const T=(q||[]).filter(l=>l.some(Boolean));return T.length?`<h3>${x.l}</h3><div class="scroll"><table>${T.map(l=>`<tr>${l.map(z=>`<td>${E(z)}</td>`).join('')}</tr>`).join('')}</table></div>`:''}
      if(!q)return'';
      if(x.t==='links')return`<h3>${x.l}</h3>`+q.split('\n').map(z=>z.trim()).filter(Boolean).map(z=>/^https?:\/\//i.test(z)?`<div><a href="${E(z)}" target="_blank" rel="noopener">${E(z)}</a></div>`:`<div>${E(z)}</div>`).join('');
      return`<h3>${x.l}</h3><div class="txt">${E(x.t==='date'?dot(q):q)}</div>`}).join('')}</article>`;return}
  const L=S[kind],dr=S.draft[kind];
  r.innerHTML=`<div class="row end"><h2>${name} ${L.length}건</h2><button class="btn" data-act="new" data-kind="${kind}">${dr?'이어서 쓰기':'새 '+name+' 쓰기'}</button></div>`+(L.length?`<ul class="list">${L.map(o=>`<li><div><b>${E(o.title)}</b><small>${[dot(o.date),o.by,o.team].filter(Boolean).map(E).join(' · ')}</small></div><button class="btn b s" data-act="read" data-kind="${kind}" data-id="${o.id}">열기</button></li>`).join('')}</ul>`:`<div class="none" style="margin-top:22px"><h3>아직 올라온 ${name}가 없습니다</h3><p style="margin-bottom:0">조에서 한 명이 대표로 작성하면 모든 부원이 여기서 볼 수 있습니다.</p></div>`);
}

/* ---------- 활동 ---------- */
const opts=(a,v,first)=>`${first?`<option value="">${first}</option>`:''}${a.map((x,i)=>`<option value="${i}" ${String(v)===String(i)?'selected':''}>${x}</option>`).join('')}`;
function rows(){
  const L=S.acts.filter(a=>(!filt.q||a.name.toLowerCase().includes(filt.q.toLowerCase()))&&(filt.st===''||a.st==filt.st)&&(filt.kind===''||a.kind!==''&&a.kind==filt.kind)),ad=role==='admin';
  $('#act-body').innerHTML=L.map(a=>`<tr><td>${E(a.name)}</td><td data-l="상태"><span class="tag t${+a.st}">${ST[a.st]}</span></td><td data-l="분류">${a.kind===''?'미정':KIND[a.kind]}</td><td data-l="인원">${a.who?E(a.who):a.n?E(a.n)+'명':''}</td><td data-l="시작일">${E(dot(a.from))}</td><td data-l="종료일">${E(dot(a.to))}</td><td data-l="문서">${/^https?:\/\//i.test(a.url||'')?`<a href="${E(a.url)}" target="_blank" rel="noopener">${E(a.doc||'열기')}</a>`:E(a.doc)}</td>${ad?`<td data-l="편집"><button class="btn b s" data-act="actedit" data-id="${a.id}">수정</button></td>`:''}</tr>`).join('')||`<tr><td colspan="8">${S.acts.length?'조건에 맞는 활동이 없습니다':'아직 등록된 활동이 없습니다'}</td></tr>`;
  $('#act-n').textContent=`${L.length}건`;
}
function activity(){
  const r=$('#r-activity'),ad=role==='admin';
  if(ad&&view.act){const a=view.act;
    r.innerHTML=`<h2>${a.id?'활동 수정':'새 활동'}</h2><form class="form" data-form="act" style="margin-top:24px" novalidate>
    <div class="w"><label for="a-name">활동명 (필수)</label><input id="a-name" data-k="name" value="${E(a.name)}" aria-describedby="a-name-e"><div class="err" id="a-name-e" aria-live="polite"></div></div>
    <div><label for="a-st">상태</label><select id="a-st" data-k="st">${opts(ST,a.st)}</select></div><div><label for="a-kind">분류</label><select id="a-kind" data-k="kind">${opts(KIND,a.kind,'미정')}</select></div>
    <div><label for="a-from">시작일</label><input id="a-from" type="date" data-k="from" value="${E(a.from)}"></div><div><label for="a-to">종료일</label><input id="a-to" type="date" data-k="to" value="${E(a.to)}"></div>
    <div class="w"><label for="a-who">참여 부원</label><input id="a-who" data-k="who" value="${E(a.who)}"></div><div><label for="a-n">인원 수</label><input id="a-n" type="number" min="1" data-k="n" value="${E(a.n)}"></div><div><label for="a-doc">문서 이름</label><input id="a-doc" data-k="doc" value="${E(a.doc)}"></div><div class="w"><label for="a-url">문서 링크</label><input id="a-url" type="url" data-k="url" value="${E(a.url)}"></div>
    <div class="w row"><button class="btn">저장</button><button type="button" class="btn b" data-act="actclose">취소</button>${a.id?del('actdel',a.id):''}</div></form>`;return}
  const pub=`<div class="pair"><figure><img src="img/ballbeam.jpg" alt="볼앤빔 장치와 아두이노 회로"><figcaption>볼앤빔 제작</figcaption></figure><figure><img src="img/coil.jpg" alt="코일과 축전기를 연결하는 실험"><figcaption>코일 실험</figcaption></figure></div>`;
  if(!inside()){r.innerHTML=pub+`<div class="gap">${locked('전체 활동 현황은 부원만 볼 수 있습니다')}</div>`;return}
  r.innerHTML=`<div class="row end"><h2>활동 현황 <span id="act-n" aria-live="polite"></span></h2>${ad?'<button class="btn" data-act="actnew">활동 추가</button>':''}</div>
  <div class="form" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:18px 0 8px;max-width:none"><input id="q" placeholder="활동명 검색" aria-label="활동명 검색" value="${E(filt.q)}"><select id="fs" aria-label="상태">${opts(ST,filt.st,'모든 상태')}</select><select id="fk" aria-label="분류">${opts(KIND,filt.kind,'모든 분류')}</select></div>
  <table class="stack"><thead><tr><th>활동명</th><th>상태</th><th>분류</th><th>인원</th><th>시작일</th><th>종료일</th><th>문서</th>${ad?'<th></th>':''}</tr></thead><tbody id="act-body"></tbody></table><h2 class="gap" style="margin-bottom:18px">홍보용 사진</h2>${pub}`;
  rows();
}

/* ---------- 지원 ---------- */
const STEP=['지원서 접수','서류 발표','면접','최종 발표'];
function apply(){
  const r=$('#r-apply'),R=S.recruit,me=S.apps.find(a=>a.id===S.mine),d=S.draft.apply||{};
  let h=`<div class="row end"><h2>모집 일정</h2><span class="tag ${R.open?'t2':'t0'}">${R.open?'접수 중':'접수 전'}</span></div><ol class="steps">${STEP.map((s,i)=>`<li><b>${s}</b><span>${R['d'+i]?E(dot(R['d'+i])):'일정 미정'}</span></li>`).join('')}</ol>${R.note&&role!=='admin'?`<p class="note" style="margin-top:22px;white-space:pre-wrap">${E(R.note)}</p>`:''}`;
  if(role==='admin')h+=`<h2 class="gap">일정과 접수 설정</h2><form class="form" data-form="recruit" style="margin-top:18px">${STEP.map((s,i)=>`<div><label for="rc${i}">${s}</label><input type="date" id="rc${i}" data-k="d${i}" value="${E(R['d'+i])}"></div>`).join('')}<div class="w"><label for="rc-note">안내문</label><div class="hint">면접 장소와 준비할 것 등. 지원 탭에서 누구나 볼 수 있습니다</div><textarea id="rc-note" data-k="note">${E(R.note)}</textarea></div><div class="w row"><button class="btn">일정 저장</button><button type="button" class="btn b" data-act="open">${R.open?'접수 닫기':'접수 열기'}</button></div></form>
    <h2 class="gap">들어온 지원서 ${S.apps.length}건</h2>${S.apps.length?`<ul class="list">${S.apps.map(a=>`<li><div style="flex:1 1 260px"><b>${E(a.name)}</b><small>${[a.num,a.email].filter(Boolean).map(E).join(' · ')}</small><div style="white-space:pre-wrap">${E(a.why)}</div></div><div style="flex:0 1 230px"><label for="iv-${a.id}">면접 일시</label><input type="datetime-local" id="iv-${a.id}" data-iv="${a.id}" value="${E(a.iv)}"></div>${del('appdel',a.id)}</li>`).join('')}</ul><p style="margin-top:18px"><button class="btn b" data-act="appsclear">지원서 전체 삭제</button></p><p class="hint">선발이 끝나면 약속한 대로 모두 지워 주세요.</p>`:'<div class="none" style="margin-top:18px"><h3>아직 들어온 지원서가 없습니다</h3><p style="margin-bottom:0">접수를 연 뒤 방문자 화면에서 시험 지원서를 내 보면 여기에 나타납니다.</p></div>'}`;
  else if(role==='member')h+=`<p class="note gap">지원서는 관리자만 볼 수 있습니다.</p>`;
  else if(me&&!view.appedit)h+=`<h2 class="gap">내 지원 현황</h2><div class="none" style="margin-top:18px;text-align:left"><h3>${E(me.name)} 님의 지원서가 접수되었습니다</h3><p>${me.iv?'면접 일시: '+E(new Date(me.iv).toLocaleString('ko-KR',{month:'long',day:'numeric',weekday:'short',hour:'numeric',minute:'2-digit'})):'면접 일시는 정해지면 이 자리에 표시됩니다.'}</p>${R.open?'<button class="btn b" data-act="appedit">지원서 고치기</button>':''} <button class="btn b" data-act="appcancel">지원 취소</button></div>`;
  else if(R.open&&D.live&&!D.user)h+=`<div class="none gap"><h3>구글 로그인 후 지원할 수 있습니다</h3><p>접수가 끝나기 전에는 언제든 다시 들어와 고칠 수 있습니다.</p><button class="btn" data-act="login">구글로 로그인</button></div>`;
  else if(R.open)h+=`<h2 class="gap">지원서</h2>${D.live?'':'<p class="note" style="margin-top:14px">확인용 임시 양식입니다. 실제로 제출되지 않으니 진짜 개인정보 대신 아무 내용이나 적어 보세요.</p>'}<form class="form" data-form="apply" style="margin-top:22px" novalidate>
    ${[{k:'name',l:'이름',req:1,max:30},{k:'num',l:'학번',req:1,max:20},{k:'why',l:'지원 동기',t:'area',w:1,req:1,max:3000}].map(x=>field('apply',x,d)).join('')}
    <div class="w"><label class="row" style="flex-wrap:nowrap;font-weight:400"><input type="checkbox" id="agree" aria-describedby="agree-e">이름, 학번, 구글 이메일을 선발에만 쓰고 선발이 끝나면 삭제하는 데 동의합니다 (동의하지 않으면 지원할 수 없습니다)</label><div class="err" id="agree-e" aria-live="polite"></div></div><div class="w"><button class="btn">지원서 내기</button></div></form>`;
  else h+=`<div class="none gap"><h3>지금은 접수 기간이 아닙니다</h3><p style="margin-bottom:0">접수가 시작되면 이 자리에서 지원서를 쓸 수 있습니다.</p></div>`;
  r.innerHTML=h;
}

/* ---------- 관리 ---------- */
const SITE=[['tag','한 줄 소개'],['teacher','지도 선생님'],['lead','기장'],['vice','부기장'],['place','활동 장소'],['n50','50기 인원'],['n51','51기 인원'],['contact','문의 방법'],['history','연혁과 수상','area']];
function manage(){
  const r=$('#r-manage');
  if(role!=='admin'){r.innerHTML=locked('관리자만 볼 수 있습니다','admin');return}
  r.innerHTML=`<h2>부원 등록</h2><p class="lead">여기에 등록한 구글 계정만 활동 현황, 계획서, 보고서를 볼 수 있습니다.${D.live?'':' 로그인 연결 전이므로 지금은 흐름만 확인하세요.'}</p>
  <form class="form" data-form="member" style="margin-top:20px" novalidate><div><label for="m-mail">구글 이메일 (필수)</label><input id="m-mail" type="email" autocomplete="off" aria-describedby="m-mail-e"><div class="err" id="m-mail-e" aria-live="polite"></div></div><div><label for="m-name">이름</label><input id="m-name" autocomplete="off"></div><div><label for="m-gen">기수</label><select id="m-gen"><option>50기</option><option selected>51기</option><option>52기</option></select></div><div><label for="m-role">권한</label><select id="m-role"><option>부원</option><option>관리자</option></select></div><div class="w"><button class="btn">등록</button></div></form>
  ${S.members.length?`<ul class="list">${S.members.map(m=>`<li><div><b>${E(m.name||m.mail)}</b><small>${E(m.mail)} · ${E(m.gen)} · ${E(m.role)}</small></div>${del('memdel',m.id)}</li>`).join('')}</ul>`:'<p class="note" style="margin-top:20px">등록된 부원이 없습니다</p>'}
  <h2 class="gap">홈페이지 문구</h2><form class="form" data-form="site" style="margin-top:18px">${SITE.map(([k,l,t])=>`<div class="${t?'w':''}"><label for="s-${k}">${l}</label>${t?`<textarea id="s-${k}" data-k="${k}">${E(S.site[k])}</textarea>`:`<input id="s-${k}" data-k="${k}" value="${E(S.site[k])}">`}</div>`).join('')}<div class="w"><button class="btn">문구 저장</button></div></form>
  ${D.live?`<h2 class="gap">잠금 점검</h2><p class="lead">로그인하지 않은 사람이 자료를 읽거나 고칠 수 있는지 실제로 시험합니다.</p><p style="margin-top:14px"><button class="btn b" data-act="check">점검하기</button></p><div aria-live="polite">${checked?`<ul class="list">${checked.map(([n,ok])=>`<li><b>${n}</b><span class="tag ${ok?'t2':ok===false?'t3':'t1'}">${ok?'막힘':ok===false?'열려 있음':'확인 못 함'}</span></li>`).join('')}</ul><p class="note">${checked.every(x=>x[1])?'모두 막혀 있습니다':'막히지 않은 항목이 있습니다. Firestore 규칙을 다시 게시해 주세요'}</p>`:''}</div>
  <h2 class="gap">기록 파일 불러오기</h2><p class="lead">동아리 정보와 활동 기록이 담긴 파일을 한 번에 올립니다. 같은 파일을 다시 올리면 같은 기록을 덮어씁니다.</p><p style="margin-top:14px"><input type="file" id="load" accept=".json,application/json" aria-label="기록 파일"></p>`
  :`<h2 class="gap">확인용 자료 초기화</h2><p class="lead">이 기기에서 시험 삼아 넣은 내용을 모두 지웁니다.</p><p style="margin-top:14px"><button class="btn b" data-act="reset">초기화</button></p>`}`;
}

/* ---------- 공통 ---------- */
const DRAW={activity,plan:()=>docs('plan'),report:()=>docs('report'),apply,manage};
const page=()=>{const h=location.hash.slice(1);return TABS.some(t=>t[0]===h)?h:'home'};
function show(top){
  const p=page();
  $('nav').innerHTML=TABS.filter(t=>t[0]!=='manage'||role==='admin').map(([k,l])=>`<a href="#${k}" ${k===p?'aria-current="page"':''}>${l}${!inside()&&(k==='plan'||k==='report')?LOCK.replace('aria-hidden="true"','role="img" aria-label="부원 전용"'):''}</a>`).join('');
  const w=$('.who');w.dataset.act=D.user?'logout':'login';w.textContent=D.live?(D.user?'로그아웃':'로그인'):{guest:'로그인',member:'부원',admin:'관리자'}[role];busy=false;
  $$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===role));
  $$('[data-site]').forEach(e=>e.textContent=S.site[e.dataset.site]??'');
  $$('[data-if]').forEach(e=>e.hidden=!S.site[e.dataset.if]);
  $$('[data-page]').forEach(s=>s.hidden=s.dataset.page!==p);
  $$('[id^=r-]').forEach(e=>e.replaceChildren()); // 다른 탭 내용은 화면에 남기지 않는다
  DRAW[p]?.();
  if(top)scrollTo(0,0);
}
const redraw=()=>{sync();save();show()};
const fail=(id,m)=>{const e=$('#'+id+'-e');e.textContent=m;$('#'+id).setAttribute('aria-invalid','true');$('#'+id).focus();return false};
const read=f=>Object.fromEntries($$('[data-k]',f).map(i=>[i.dataset.k,i.value.trim()]));
// 삭제는 한 번 더 눌러야 실행된다
const sure=b=>{if(b.dataset.sure)return true;b.dataset.sure=1;const t=b.textContent;b.textContent='한 번 더 누르면 '+t;setTimeout(()=>{delete b.dataset.sure;b.textContent=t},3000);return false};
const rm=(k,id)=>{S[k]=S[k].filter(x=>x.id!==id)};

const home=k=>{view[k]={m:'list'}};
const ACT={
  login,
  logout:b=>{if(Object.keys(S.draft).length&&!sure(b))return;run(()=>D.logout(),()=>{view={plan:{m:'list'},report:{m:'list'},act:null};checked=null;show(1)},b)},
  print:()=>window.print(),
  list:b=>{home(b.dataset.kind);show(1)},
  new:b=>{view[b.dataset.kind]={m:'edit'};show(1)},
  read:b=>{view[b.dataset.kind]={m:'read',id:b.dataset.id};show(1)},
  edit:b=>{const k=b.dataset.kind,o=S[k].find(x=>x.id===b.dataset.id),d=S.draft[k];
    if(d&&d.id!==o.id&&!b.dataset.sure){toast('쓰던 글이 있습니다. 한 번 더 누르면 지우고 이 글을 고칩니다');b.dataset.sure=1;return}
    if(d?.id!==o.id)S.draft[k]={...structuredClone(o),base:o.at};view[k]={m:'edit'};save();show(1)},
  drop:b=>{if(!sure(b))return;delete S.draft[b.dataset.kind];home(b.dataset.kind);save();show(1)},
  deldoc:b=>{if(!sure(b))return;const k=b.dataset.kind,id=b.dataset.id;run(()=>D.del(k,id),()=>{if(S.draft[k]?.id===id)delete S.draft[k];home(k);redraw();toast('삭제했습니다')},b)},
  grid:b=>{const d=S.draft.report||(S.draft.report={}),T=d.table||(d.table=blank()),v=b.dataset.v;
    if(v==='r+')T.push(T[0].map(()=>''));if(v==='c+')T.forEach(r=>r.push(''));if(v==='r-'&&T.length>1)T.pop();if(v==='c-'&&T[0].length>1)T.forEach(r=>r.pop());
    save();const y=scrollY;docs('report');scrollTo(0,y);$(`[data-v="${v}"]`).focus({preventScroll:true})},
  actnew:()=>{view.act={id:'',name:'',st:0,kind:0,n:'',who:'',from:'',to:'',doc:'',url:''};show(1)},
  actedit:b=>{view.act={...S.acts.find(a=>a.id===b.dataset.id)};show(1)},
  actclose:()=>{view.act=null;show(1)},
  actdel:b=>{if(sure(b))run(()=>D.del('acts',b.dataset.id),()=>{view.act=null;redraw();toast('삭제했습니다')},b)},
  open:b=>{const f=b.closest('form'),v=read(f);run(()=>D.put('recruit',{...v,open:!S.recruit.open}),()=>{redraw();toast(S.recruit.open?'접수를 열었습니다':'접수를 닫았습니다')},b)},
  appdel:b=>{if(sure(b))run(()=>D.del('apps',b.dataset.id),redraw,b)},
  appsclear:b=>{if(sure(b))run(async()=>{for(const a of[...S.apps])await D.del('apps',a.id)},()=>{redraw();toast('모두 삭제했습니다')},b)},
  appedit:()=>{const a=S.apps.find(x=>x.id===S.mine);S.draft.apply={...a};view.appedit=true;save();show()},
  appcancel:b=>{if(sure(b))run(()=>D.del('apps',S.mine),()=>{delete S.draft.apply;view.appedit=false;redraw();toast('지원을 취소했습니다')},b)},
  memdel:b=>{if(sure(b))run(()=>D.del('members',b.dataset.id),redraw,b)},
  check:b=>run(async()=>{b.textContent='점검 중';checked=await D.check()},show,b),
  reset:b=>{if(!sure(b))return;D.reset();view={plan:{m:'list'},report:{m:'list'},act:null};redraw();toast('초기화했습니다')}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-role],[data-act]');if(!b)return;
  if(b.dataset.role){D.setRole(b.dataset.role);sync();view.act=null;view.appedit=false;if(role!=='admin'&&page()==='manage')location.hash='home';redraw();return}
  ACT[b.dataset.act]?.(b);
});
document.addEventListener('change',e=>{
  const i=e.target;
  if(i.dataset.iv)run(()=>D.interview(i.dataset.iv,i.value),()=>toast('면접 일시를 저장했습니다'));
  if(i.id==='load'&&i.files[0]){const f=i.files[0];run(async()=>{const o=JSON.parse(await f.text());if(!Array.isArray(o.acts))throw 0;if(o.site)await D.put('site',Object.fromEntries(SITE.map(x=>x[0]).filter(k=>typeof o.site[k]==='string').map(k=>[k,o.site[k]])));for(const a of o.acts)await D.put('acts',a)},()=>{redraw();toast('불러왔습니다')})}
});
document.addEventListener('input',e=>{
  const i=e.target,f=i.closest('form')?.dataset.form;if(f)busy=true;
  if(i.id){const m=$('#'+CSS.escape(i.id)+'-e');if(m){m.textContent='';i.removeAttribute('aria-invalid')}}
  if(i.id==='q'){filt.q=i.value;rows()}if(i.id==='fs'){filt.st=i.value;rows()}if(i.id==='fk'){filt.kind=i.value;rows()}
  if(F[f]||f==='apply'){const d=S.draft[f]||(S.draft[f]={});
    if(i.dataset.cell){const[r,c]=i.dataset.cell.split(',');(d.table||(d.table=blank()))[r][c]=i.value}else if(i.dataset.k)d[i.dataset.k]=i.value;save()}
  if(f==='act'&&i.dataset.k)view.act[i.dataset.k]=i.value;
});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,k=f.dataset.form,v=read(f),b=$('button:not([type])',f);
  if(F[k]){const d=S.draft[k]||{},now=S[k].find(x=>x.id===d.id);if(!v.title)return fail(k+'-title',`${F[k].f[0].l}을 적어 주세요`);
    if(now&&d.base&&now.at!==d.base){d.base=now.at;save();return toast('쓰는 사이 다른 부원이 이 글을 고쳤습니다. 그래도 덮어쓰려면 저장을 한 번 더 누르세요')}
    const o={...d,...v,id:now?d.id:''};delete o.base;let id;
    return run(async()=>{id=await D.put(k,o)},()=>{delete S.draft[k];view[k]={m:'read',id};save();show(1);toast('저장했습니다')},b)}
  if(k==='act'){if(!v.name)return fail('a-name','활동명을 적어 주세요');return run(()=>D.put('acts',{...view.act,...v,st:+v.st,kind:v.kind===''?'':+v.kind}),()=>{view.act=null;show(1);toast('저장했습니다')},b)}
  if(k==='recruit')return run(()=>D.put('recruit',v),()=>{redraw();toast('일정을 저장했습니다')},b);
  if(k==='site')return run(()=>D.put('site',v),()=>{redraw();toast('문구를 저장했습니다')},b);
  if(k==='apply'){for(const[q,m]of[['name','이름을 적어 주세요'],['num','학번을 적어 주세요'],['why','지원 동기를 적어 주세요']])if(!v[q])return fail('apply-'+q,m);
    if(!$('#agree').checked)return fail('agree','동의해야 지원할 수 있습니다');
    return run(()=>D.put('apps',{iv:'',...S.draft.apply,...v}),()=>{delete S.draft.apply;view.appedit=false;redraw();toast('지원서를 냈습니다')},b)}
  if(k==='member'){const mail=$('#m-mail').value.trim().toLowerCase();if(!/^[^\s\/@]+@[^\s\/@]+\.[^\s\/@]+$/.test(mail))return fail('m-mail','이메일 주소를 확인해 주세요');if(S.members.some(m=>m.mail===mail))return fail('m-mail','이미 등록된 이메일입니다');
    return run(()=>D.put('members',{mail,name:$('#m-name').value.trim(),gen:$('#m-gen').value,role:$('#m-role').value}),()=>{redraw();toast('등록했습니다')},b)}
});
addEventListener('hashchange',()=>show(1));
// 다른 사람이 고친 내용이 들어오면 다시 그린다. 글을 쓰는 중이면 건드리지 않는다
D.start(force=>{sync();if(force)return show();if(busy)return;const p=page();
  if((p==='plan'||p==='report')&&view[p].m==='edit'||p==='activity'&&view.act)return;
  if(p==='activity'&&$('#act-body'))return rows();show()});
const hot=D.live?null:self.claude?.hot;hot?.snapshot(()=>({S:D.S,role,view}));
const start=d=>{if(d?.S){D.S=d.S;D.role=d.role;view=d.view}$('.peek').hidden=D.live;sync();show()};
hot?.ready?hot.ready(start):start(hot?.data);
}
