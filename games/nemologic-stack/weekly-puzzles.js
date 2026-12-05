/* A cumulative data-only feed. Cache a complete, validated edition in one transaction. */
(() => {
  const endpoint='https://rudoloot.github.io/smallbitegames/games/nemologic-stack/weekly-v1.json';
  const baseCount=850;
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
    return {id:'monochrome-'+p.id,number:p.number,size:p.rows.length,subject:p.subject,colorPalette:p.palette,
      storageKey:'nonogram-stack-approved-v1-'+key,statusKey:'nonogram-stack-approved-status-'+key,mode:'monochrome'};
  }
  function spec(p){
    return {id:p.id,width:p.rows.length,height:p.rows.length,channels:1,maxStack:3,paletteSize:4,levels:[0,1/3,2/3,1],
      rule:'height-runs-max',omitAllZeros:true,omitOuterZeros:true,givens:[],storageKey:puzzle(p).storageKey,
      cells:p.rows.join('').split('').map(v=>[Number(v)]),source:{subject:p.subject,colorPalette:p.palette}};
  }
  window.StackWeekly={load,refresh,puzzle,spec,get entries(){return entries;}};
})();
