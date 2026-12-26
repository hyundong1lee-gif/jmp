// 자료 저장 담당. JMP_PREVIEW가 있으면 이 기기에만 저장하고, 없으면 Firebase를 쓴다.
window.JMPStore=(()=>{
const P=window.JMP_PREVIEW,C=window.JMP_FIREBASE;
const base=()=>({site:{tag:'물리를 사랑하는 사람들을 위한 동아리',teacher:'',lead:'',vice:'',place:'물리실험실1',n50:'10명',n51:'9명',history:'',contact:''},
  acts:[],plan:[],report:[],members:[],apps:[],mine:'',recruit:{open:false,d0:'',d1:'',d2:'',d3:'',note:''},draft:{}});
const st={live:!P,S:base(),role:'guest',user:null,status:'ok'};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let changed=()=>{};
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};

/* ---------- 확인용(서버 없음) ---------- */
if(P){
  const KEY='jmp-preview-1',fresh=()=>{const b=base();return{...b,...structuredClone(P),site:{...b.site,...P.site}}};
  st.S=fresh();const o=get(KEY);
  if(o){const f=st.S;st.S={...f,...o.S,site:{...f.site,...o.S.site},recruit:{...f.recruit,...o.S.recruit}};st.role=o.role||'guest'}
  const save=()=>set(KEY,{S:st.S,role:st.role}),S=()=>st.S;
  return Object.assign(st,{uid,saveDraft:save,
    start(cb){changed=cb},setRole(r){st.role=r;save()},
    async put(k,o){if(k==='site'||k==='recruit')Object.assign(S()[k],o);else{o.id=o.id||uid();o.at=Date.now();const i=S()[k].findIndex(x=>x.id===o.id);i<0?S()[k].unshift(o):S()[k][i]=o;if(k==='apps'&&st.role==='guest')S().mine=o.id}save();return o.id},
    async interview(id,iv){S().apps.find(a=>a.id===id).iv=iv;save()},
    async del(k,id){S()[k]=S()[k].filter(x=>x.id!==id);if(S().mine===id)S().mine='';save()},
    reset(){st.S=fresh();save()}});
}

/* ---------- Firebase ---------- */
const COL={acts:'activities',plan:'plans',report:'reports',members:'members',apps:'applications'};
let A,U,F,auth,db,subs=[];
const dkey=()=>'jmp-draft-'+st.user.uid;
// 표는 배열 속 배열이라 Firestore에 그대로 넣을 수 없어 글자로 바꿔 저장한다
const enc=o=>{const r={};for(const[k,v]of Object.entries(o))if(!['id','base','at'].includes(k)&&v!==undefined)r[k]=k==='table'?JSON.stringify(v):v;return r};
const dec=d=>{const o={...d.data(),id:d.id};if(typeof o.table==='string')try{o.table=JSON.parse(o.table)}catch{o.table=[]}o.at=o.at?.toMillis?.()||0;return o};
const stop=()=>{subs.forEach(f=>f());subs=[]};
const fail=e=>console.warn('JMP',e.code||e);
// 인터넷이 끊기면 Firestore의 저장은 끝나지 않고 기다린다. 10초가 지나면 알린다
const wait=p=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n({code:'slow'}),10000))]);
const ref=(k,id)=>F.doc(db,COL[k],id);
async function who(u){
  stop();const b=base();st.S={...b,site:st.S.site,recruit:st.S.recruit};st.role='guest';st.user=u;
  if(u){
    st.S.draft=get(dkey())||{};
    const ok=q=>F.getDoc(q).then(d=>d,()=>null);
    const [ad,me]=await Promise.all([ok(F.doc(db,'adminOnly','probe')),ok(ref('members',u.email.toLowerCase()))]);
    if(st.user!==u)return;
    if(ad)st.role='admin';else if(me?.exists())st.role='member';
    const all=k=>subs.push(F.onSnapshot(F.collection(db,COL[k]),q=>{st.S[k]=q.docs.map(dec).sort(k==='acts'?(a,b)=>(a.from||'9')<(b.from||'9')?-1:(a.from||'9')>(b.from||'9')?1:a.id<b.id?-1:1:(a,b)=>(b.at||9e15)-(a.at||9e15));changed()},fail));
    if(st.role!=='guest')['acts','plan','report'].forEach(all);
    if(st.role==='admin')['members','apps'].forEach(all);
    if(st.role==='guest')subs.push(F.onSnapshot(ref('apps',u.uid),d=>{st.S.apps=d.exists()?[dec(d)]:[];st.S.mine=d.exists()?d.id:'';changed()},fail));
  }
  st.status='ok';changed(true);
}
return Object.assign(st,{uid,
  async start(cb){changed=cb;if(!C?.apiKey){st.status='off';return}st.status='loading';
    try{const b='https://www.gstatic.com/firebasejs/13.5.1/firebase-';[A,U,F]=await Promise.all(['app','auth','firestore'].map(n=>import(b+n+'.js')));
      const app=A.initializeApp(C);auth=U.getAuth(app);auth.languageCode='ko';db=F.getFirestore(app)}
    catch(e){fail(e);st.status='fail';changed(true);return}
    for(const[k,d]of[['site','info'],['recruit','recruit']])F.onSnapshot(F.doc(db,'site',d),x=>{if(x.exists())st.S[k]={...base()[k],...x.data()};changed()},fail);
    U.onAuthStateChanged(auth,who)},
  login(){const p=new U.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return U.signInWithPopup(auth,p)},
  async logout(){set(dkey(),null);stop();await U.signOut(auth)},
  saveDraft(){if(st.user)set(dkey(),st.S.draft)},
  async put(k,o){
    if(k==='site'||k==='recruit'){await wait(F.setDoc(F.doc(db,'site',k==='site'?'info':'recruit'),{...st.S[k],...o}));return}
    const id=k==='members'?o.mail:k==='apps'?st.user.uid:o.id||uid(),d=enc(o);
    if(k==='plan'||k==='report')d.uid=st.S[k].find(x=>x.id===id)?.uid||st.user.uid;
    if(k==='apps'){const{name,num,why}=d,v={name,num,why,email:st.user.email,at:F.serverTimestamp()};
      await wait(st.S.mine?F.updateDoc(ref(k,id),v):F.setDoc(ref(k,id),v));return id}
    d.at=F.serverTimestamp();await wait(F.setDoc(ref(k,id),d));return id},
  async interview(id,iv){await wait(F.updateDoc(ref('apps',id),{iv}))},
  async del(k,id){await wait(F.deleteDoc(ref(k,id)))},
  // 로그인하지 않은 접속을 하나 더 만들어 실제로 막히는지 시험한다. 없는 문서만 건드린다
  async check(){
    const app=A.initializeApp(C,'check'+Date.now()),d=F.getFirestore(app),R=[];
    const NAME={activities:'활동 현황',plans:'계획서',reports:'보고서',members:'부원 명단',applications:'지원서',site:'홈페이지 문구'};
    const blocked=p=>wait(p).then(()=>false,e=>e.code==='permission-denied'?true:null);
    for(const[c,n]of Object.entries(NAME)){
      if(c!=='site')R.push([n+' 읽기',await blocked(F.getDocs(F.query(F.collection(d,c),F.limit(1))))]);
      R.push([n+' 고치기',await blocked(F.deleteDoc(F.doc(d,c,'lock-check')))])}
    await A.deleteApp(app);return R}
});
})();
