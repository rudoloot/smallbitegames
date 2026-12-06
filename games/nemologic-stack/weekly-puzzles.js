/* A cumulative data-only feed. Cache a complete, validated edition in one transaction. */
(() => {
  const endpoint='https://rudoloot.github.io/smallbitegames/games/nemologic-stack/weekly-v1.json';
  const baseCount=850;
  // Published weekly records are immutable. Apply these subject colors at display time.
  const subjectFamily={
    '복화술가방':'brown', '기타앰프스택':'purple', '승객용자전거트레일러':'orange',
    '자기균형이륜차':'teal', '아이아이원숭이':'brown', '안경원숭이':'wood',
    '이층침대':'wood', '공항관제탑':'blue', '바이킹롱십':'wood',
    '소프트아이스크림기계':'cream', '텔레프롬프터':'blue', '회중시계든흰토끼':'gold',
    '카드병정':'red', '커튼걷기':'purple', '가든일 군락':'teal', '대나무 물통':'leaf',
    '피그미해마':'pink', '사과꽃 모양 브리오슈':'gold', '카르다몸 매듭빵':'brown',
    '과일 껍질깎이':'leaf', '셰케레':'gold', '개구리 귀로':'green', '사자 문고리':'gold',
    '설상 구급차':'red', '바람 부채':'teal', '원통축음기':'gold',
    '자라에 올라탄 토끼':'green', '페르세우스':'blue', '크레인 보급선':'orange'
  };
  const displayPalettes={
    brown:['#faf7f5','#dbc6b3','#ac7d53','#4c3724'],
    purple:['#f8f4fb','#cdafdf','#8e49b6','#3f2050'],
    orange:['#fdf7f1','#f3c39b','#e3761c','#64340c'],
    teal:['#f4fbfb','#acdfe2','#42b7bd','#1d5053'],
    wood:['#fbf8f4','#e2caac','#bd8842','#533c1d'],
    blue:['#f3f7fc','#a7c7e7','#3780c8','#183858'],
    cream:['#f9f8f5','#d7cdb7','#a38e5c','#483e28'],
    gold:['#fcfaf2','#ebd7a2','#d2a32d','#5d4814'],
    red:['#fcf3f3','#eaa6a4','#d0352f','#5b1715'],
    leaf:['#f8fbf4','#c9e1ad','#83ba45','#3a521e'],
    pink:['#fcf3f6','#e6a8bf','#c6396d','#571930'],
    green:['#f4faf5','#b1ddb6','#4eb159','#224e27']
  };
  function displayPalette(p){
    if(p.number>=872&&p.number<=900&&Object.hasOwn(subjectFamily,p.subject)){
      return displayPalettes[subjectFamily[p.subject]];
    }
    return p.palette;
  }
  let database,loaded,entries=[];
  function extendsEdition(next,prior){
    return next.length>=prior.length&&prior.every((p,i)=>JSON.stringify(p)===JSON.stringify(next[i]));
  }
  function validate(feed,baseIds){
    if(feed?.schema!==1||feed.baseCount!==baseCount||!Array.isArray(feed.puzzles))throw Error('Unsupported weekly feed');
    const seen=new Set(baseIds);
    return feed.puzzles.map((p,index)=>{
      if(!p||typeof p.id!=='string'||!/^\d{4}$/.test(p.id)||seen.has(p.id)||p.number!==baseCount+index+1||
        !/^[a-f0-9]{64}$/.test(p.imageSha256)||typeof p.subject!=='string'||!p.subject.trim()||p.subject.length>160||
        !Array.isArray(p.rows)||![5,10,15,20,25].includes(p.rows.length)||
        !p.rows.every(r=>typeof r==='string'&&r.length===p.rows.length&&/^[0-3]+$/.test(r))||
        !Array.isArray(p.palette)||p.palette.length!==4||!p.palette.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))throw Error('Invalid weekly puzzle');
      seen.add(p.id);
      return {id:p.id,number:p.number,imageSha256:p.imageSha256,subject:p.subject,rows:p.rows,palette:p.palette};
    });
  }
  function open(){
    if(!database)database=new Promise((resolve,reject)=>{
      const req=indexedDB.open('nonogram-weekly-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('feed');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    return database;
  }
  async function loadStored(baseIds){
    try{
      const db=await open();
      const stored=await new Promise((resolve,reject)=>{
        const req=db.transaction('feed').objectStore('feed').get('edition');
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      });
      return stored?validate(stored,baseIds):[];
    }catch{/* Bundled puzzles remain available. */}
    return [];
  }
  async function loadBundled(baseIds){
    try{
      const response=await fetch('weekly-v1.json',{signal:AbortSignal.timeout(3000)});
      if(response.ok)return validate(await response.json(),baseIds);
    }catch{/* A cached edition can still be used. */}
    return [];
  }
  function load(baseIds){
    loaded??=Promise.all([loadStored(baseIds),loadBundled(baseIds)]).then(async ([stored,bundled])=>{
      const hasNewerBundle=bundled.length>stored.length&&extendsEdition(bundled,stored);
      entries=hasNewerBundle?bundled:stored;
      if(hasNewerBundle){
        await saveEdition(bundled).catch(()=>{});
      }
    });
    return loaded.then(()=>entries);
  }
  async function refresh(baseIds){
    await load(baseIds);
    const response=await fetch(endpoint,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Weekly feed unavailable');
    const next=validate(await response.json(),baseIds);
    if(!next.length)return entries;
    if(!extendsEdition(next,entries))throw Error('Weekly update must append puzzles');
    if(next.length===entries.length)return entries;
    await saveEdition(next);
    entries=next;return entries;
  }
  async function saveEdition(next){
    const db=await open();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('feed','readwrite'),store=tx.objectStore('feed'),req=store.get('edition');
      req.onsuccess=()=>{
        const prior=req.result?.puzzles||[];
        if(!extendsEdition(next,prior)){tx.abort();return;}
        if(next.length>prior.length)store.put({schema:1,baseCount,puzzles:next},'edition');
      };
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Weekly update must append puzzles'));
    });
  }
  function puzzle(p){
    const key=p.id+'-'+p.imageSha256.slice(0,16);
    return {id:'monochrome-'+p.id,number:p.number,size:p.rows.length,subject:p.subject,colorPalette:displayPalette(p),
      storageKey:'nonogram-stack-approved-v1-'+key,statusKey:'nonogram-stack-approved-status-'+key,mode:'monochrome'};
  }
  function spec(p){
    return {id:p.id,width:p.rows.length,height:p.rows.length,channels:1,maxStack:3,paletteSize:4,levels:[0,1/3,2/3,1],
      rule:'height-runs-max',omitAllZeros:true,omitOuterZeros:true,givens:[],storageKey:puzzle(p).storageKey,
      cells:p.rows.join('').split('').map(v=>[Number(v)]),source:{subject:p.subject,colorPalette:displayPalette(p)}};
  }
  window.StackWeekly={load,refresh,puzzle,spec,get entries(){return entries;}};
})();
