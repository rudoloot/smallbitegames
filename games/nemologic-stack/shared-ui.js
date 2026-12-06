/* Shared navigation and two-pointer game controls. Inlined by the builders. */
(() => {
  const header=document.querySelector('main > header');
  if(!header)return;
  const isMenu=!!document.querySelector('#monochrome-games');
  const mode=()=>isMenu?(document.body.dataset.mode||'color'):(document.body.dataset.presentation||'color');
  const heartPalette=window.StackTutorialPalette=['#ffffff','#f7bed5','#e774a2','#aa3468'];
  const icon=path=>`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${path}</svg>`;
  const questionContext=document.createElement('canvas').getContext('2d'),questionOffsets=new Map();
  window.centerStackQuestionMarks=(root=document)=>{
    for(const element of root.querySelectorAll('.card-question')){
      const style=getComputedStyle(element),font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if(!questionOffsets.has(font)){
        questionContext.font=font;
        const m=questionContext.measureText('?');
        questionOffsets.set(font,{
          x:(m.width-m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/2,
          y:Number.isFinite(m.fontBoundingBoxAscent)?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent-m.fontBoundingBoxAscent+m.fontBoundingBoxDescent)/2:0
        });
      }
      for(const [axis,offset] of Object.entries(questionOffsets.get(font))){
        const name='--question-offset-'+axis,value=offset+'px';
        if(element.style.getPropertyValue(name)!==value)element.style.setProperty(name,value);
      }
    }
  };
  const pixelGlyphs={
    N:['10001','11001','10101','10011','10001','10001','10001','00000'],
    o:['00000','00000','01110','10001','10001','10001','01110','00000'],
    n:['00000','00000','11110','10001','10001','10001','10001','00000'],
    g:['00000','00000','01111','10001','10001','01111','00001','01110'],
    r:['00000','00000','10110','11001','10000','10000','10000','00000'],
    a:['00000','00000','01110','00001','01111','10001','01111','00000'],
    m:['00000','00000','11010','10101','10101','10101','10101','00000'],
    S:['01111','10000','10000','01110','00001','00001','11110','00000'],
    t:['00100','00100','11111','00100','00100','00100','00011','00000'],
    c:['00000','00000','01111','10000','10000','10000','01111','00000'],
    k:['10000','10000','10010','10100','11000','10100','10010','00000']
  };
  let pen=0;
  const pixelLetters=['Nono','gram','Stack'].map((word,tone)=>{
    let path='';
    for(const letter of word){
      pixelGlyphs[letter].forEach((row,y)=>[...row].forEach((pixel,x)=>{if(pixel==='1')path+=`M${pen+x} ${y}h1v1h-1Z`;}));
      pen+=5.5;
    }
    return `<path class="wordmark-tone" data-tone="${tone}" d="${path}"/>`;
  }).join('');
  const logoWidth=pen-.5;
  const pixelLogo=`<svg class="wordmark-logo" viewBox="0 0 ${logoWidth} 8" width="136" height="16" preserveAspectRatio="xMinYMid meet" shape-rendering="crispEdges" aria-hidden="true"><defs><linearGradient id="wordmark-rainbow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${logoWidth}" y2="0"><stop offset="0" stop-color="#d64d55"/><stop offset=".16" stop-color="#df8739"/><stop offset=".33" stop-color="#91a83e"/><stop offset=".5" stop-color="#409665"/><stop offset=".66" stop-color="#398fba"/><stop offset=".83" stop-color="#6f68bb"/><stop offset="1" stop-color="#b559a5"/></linearGradient></defs>${pixelLetters}</svg>`;
  const gearPoints=Array.from({length:8},(_,tooth)=>[[7.2,-22.5],[7.2,-14],[9.5,-9],[9.5,9],[7.2,14]].map(([radius,offset])=>{
    const angle=(tooth*45+offset-90)*Math.PI/180;
    return `${(12+radius*Math.cos(angle)).toFixed(3)} ${(12+radius*Math.sin(angle)).toFixed(3)}`;
  })).flat();
  const gearIcon=icon(`<path d="M${gearPoints.join('L')}Z"/><circle cx="12" cy="12" r="3.2"/>`);
  const hintEntry=window.StackPuzzle?`<button class="nav-icon" id="hint-entry" aria-label="힌트" title="힌트" aria-haspopup="dialog" aria-controls="hint-dialog" disabled>${icon('<path d="M9 18h6M10 21h4M9 15c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7Z"/>')}</button>`:'<span class="header-slot" aria-hidden="true"></span>';
  header.className='header shared-header';
  const backIcon=isMenu?icon('<path d="M9 5H4v14h5M12 12h9m-4-4 4 4-4 4"/>'):icon('<path d="m12 5-7 7 7 7M5 12h14"/>');
  const reset=document.getElementById('reset-dialog');
  const restartEntry=reset?`<button class="nav-icon" id="restart" aria-label="처음부터 다시 풀기" title="처음부터 다시 풀기" aria-haspopup="dialog" aria-controls="reset-dialog">${icon('<path d="M4 4v6h6M4 10a8 8 0 1 1 0 5"/>')}</button>`:'';
  header.innerHTML=`<button class="wordmark" id="home" aria-label="메인 화면">${pixelLogo}<span class="wordmark-text">NonogramStack</span></button><div class="header-actions">${hintEntry}${restartEntry}<button class="nav-icon" id="settings" aria-label="설정" aria-haspopup="dialog" aria-controls="settings-dialog">${gearIcon}</button><button class="nav-icon" id="navigate-back" aria-label="${isMenu?'나가기':'뒤로가기'}">${backIcon}</button></div>`;
  if(reset)document.getElementById('restart').onclick=()=>{window.stopStackControls?.();window.finishStroke?.();reset.showModal();};
  window.centerStackQuestionMarks();
  const help=document.getElementById('help-dialog')||document.createElement('dialog');
  help.id='help-dialog';help.classList.add('game-help');help.setAttribute('aria-labelledby','help-title');
  const manual=window.installStackManual(help);
  if(!help.isConnected)document.body.append(help);
  help.querySelector('[data-close]').onclick=()=>help.close();
  help.addEventListener('click',e=>{if(e.target===help){const r=help.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)help.close();}});
  const showHelp=()=>{window.stopStackControls?.();window.finishStroke?.();if(!help.open){manual.start();help.showModal();}};
  const seenKey='nonogram-stack-help-seen-v1';
  setTimeout(()=>{try{const storage=globalThis.StackStorage||localStorage;if(storage.getItem(seenKey)!=='1'){showHelp();storage.setItem(seenKey,'1');}}catch{/* A storage failure leaves manual help available. */}},0);
  const dialog=document.createElement('dialog');dialog.id='settings-dialog';
  dialog.innerHTML='<div class="settings-top"><h2>설정</h2><button class="nav-icon" aria-label="설정 닫기">×</button></div><div class="settings-actions"></div>';
  document.body.append(dialog);
  const languageRow=document.createElement('label');languageRow.className='settings-language';languageRow.htmlFor='language-select';
  languageRow.innerHTML='<span>언어</span><select id="language-select"><option value="ko" lang="ko">한국어</option><option value="en" lang="en">English</option></select>';
  dialog.querySelector('.settings-top').after(languageRow);
  const soundRow=document.createElement('label');soundRow.className='settings-language';soundRow.htmlFor='sound-toggle';
  soundRow.innerHTML='<span>효과음</span><input id="sound-toggle" type="checkbox">';languageRow.after(soundRow);
  const soundToggle=soundRow.querySelector('input');soundToggle.checked=window.StackInputSound?.enabled??true;
  soundToggle.onchange=()=>window.StackInputSound?.setEnabled(soundToggle.checked);
  const languageSelect=languageRow.querySelector('select');languageSelect.value=window.StackI18n?.language||'ko';
  languageSelect.onchange=()=>window.StackI18n?.setLanguage(languageSelect.value);
  dialog.querySelector('.nav-icon').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  const helpButton=document.createElement('button');
  helpButton.id='help';helpButton.type='button';helpButton.textContent='게임 도움말';
  helpButton.setAttribute('aria-haspopup','dialog');helpButton.setAttribute('aria-controls',help.id);
  helpButton.onclick=()=>{dialog.close();showHelp();};
  dialog.querySelector('.settings-actions').append(helpButton);
  document.getElementById('settings').onclick=()=>dialog.showModal();
  if(window.StackRuntime?.isNative){
    if(isMenu){
      const sync=document.createElement('button'),status=document.createElement('p');
      status.setAttribute('role','status');
      const refresh=()=>{
        const en=window.StackI18n?.language==='en';
        sync.textContent=en?'Sync with Google Play Games':'Google Play 게임즈로 진행 기록 동기화';
        const messages={
          disconnected:['연결하면 이 기기의 퍼즐 기록을 계정에 저장해요.','Connect to save this device’s puzzle progress to your account.'],
          saved:['진행 기록을 동기화했어요.','Puzzle progress synced.'],
          retry:['동기화하지 못했어요. 연결을 확인하고 다시 시도해 주세요.','Sync unavailable. Check your connection and try again.'],
          otherAccount:['이 기기의 기록을 처음 연결한 Play 게임즈 계정을 선택해 주세요.','Select the Play Games account originally linked to this device’s progress.'],
          unconfigured:['이 빌드에서는 계정 저장을 사용할 수 없어요.','Account saves are unavailable in this build.']
        };
        status.textContent=(messages[StackRuntime.cloudState]||messages.disconnected)[en?1:0];
      };
      sync.onclick=async()=>{sync.disabled=true;try{await StackRuntime.syncProgress(true);}finally{sync.disabled=false;refresh();}};
      dialog.querySelector('.settings-actions').append(sync,status);
      window.addEventListener('stack-cloud-change',refresh);
      window.addEventListener('stack-language-change',refresh);refresh();
    }
    const privacy=document.createElement('button');privacy.textContent='개인정보 선택';privacy.hidden=!StackRuntime.privacyOptionsRequired;
    privacy.onclick=()=>{dialog.close();StackRuntime.privacyChoices().catch(()=>{});};dialog.querySelector('.settings-actions').append(privacy);
    const policy=document.createElement('a');policy.textContent='개인정보처리방침';policy.hidden=true;policy.target='_blank';policy.rel='noopener noreferrer';dialog.querySelector('.settings-actions').append(policy);
    const support=document.createElement('a');support.textContent='문의하기';support.hidden=true;dialog.querySelector('.settings-actions').append(support);
    const refreshPrivacy=()=>{privacy.hidden=!StackRuntime.privacyOptionsRequired;policy.hidden=!/^https:\/\//.test(StackRuntime.privacyPolicyUrl||'');if(!policy.hidden)policy.href=StackRuntime.privacyPolicyUrl;support.hidden=!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(StackRuntime.supportEmail||'');if(!support.hidden)support.href='mailto:'+StackRuntime.supportEmail;};
    refreshPrivacy();window.addEventListener('stack-privacy-change',refreshPrivacy);
  }
  const grayscaleRow=document.createElement('label');grayscaleRow.className='settings-language';grayscaleRow.htmlFor='grayscale-toggle';
  grayscaleRow.innerHTML='<span>흑백 모드</span><input id="grayscale-toggle" type="checkbox">';languageRow.after(grayscaleRow);
  const grayscale=grayscaleRow.querySelector('input');
  window.updateStackModeLabel=()=>{document.getElementById('home').dataset.mode=mode();grayscale.checked=mode()==='monochrome';};
  grayscale.onchange=()=>{
    const next=grayscale.checked?'monochrome':'color';
    try{(globalThis.StackStorage||localStorage).setItem('nonogram-stack-mode',next);}catch{}
    if(isMenu)window.selectStackMode(next);else if(window.StackPuzzle)window.selectStackPalette?.(next);else{document.body.dataset.presentation=next;window.updateStackModeLabel();window.updateStackTutorialPalette?.(next);}
  };
  const goHome=()=>{if(isMenu){window.resetStackCollectionPage?.();return;}window.stopStackControls?.();window.finishStroke?.();if(window.StackRuntime)StackRuntime.navigate(StackRuntime.collectionUrl()).catch(()=>{});else location.href='collection.html#'+mode();};
  document.getElementById('home').onclick=goHome;
  document.getElementById('navigate-back').onclick=()=>{if(isMenu)window.StackRuntime?.exit().catch(()=>{});else goHome();};
  window.updateStackModeLabel();
})();

window.installStackDpad=({dpad,buttons,move,apply,choose=()=>{}})=>{
  const directions=[['up','위로 이동','M6 15l6-6 6 6'],['left','왼쪽으로 이동','M15 6l-6 6 6 6'],['right','오른쪽으로 이동','M9 6l6 6-6 6'],['down','아래로 이동','M6 9l6 6 6-6']];
  dpad.innerHTML=directions.map(([value,label,path])=>`<button type="button" data-direction="${value}" aria-label="${label}" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${path}"/></svg></button>`).join('');
  const directionButtons=[...dpad.querySelectorAll('[data-direction]')];
  const pointerClicks=new WeakSet();
  function keyboardClick(e,button){
    // A pointer press was already applied on pointerdown, including zero-detail compatibility clicks.
    if(pointerClicks.delete(button))return false;
    return e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents;
  }
  function prepareKeyboardClick(e){
    if(e.key==='Enter'||e.key===' ')pointerClicks.delete(e.target.closest('button'));
  }
  let directionPointer=null,actionPointer=null,held=null,timer=0,repeatDelay=0,direction='';
  function step(value=direction){if(!value||document.querySelector('dialog[open]'))return;const moved=move(value,held);if(held!==null&&moved!==false)apply(held);}
  function setDirection(value){
    if(value===direction)return;
    direction=value;
    directionButtons.forEach(button=>{const active=button.dataset.direction===value;button.classList.toggle('held',active);button.setAttribute('aria-pressed',active);});
  }
  function beginDirection(value){
    setDirection(value);step();
    repeatDelay=setTimeout(()=>{
      repeatDelay=0;
      if(directionPointer===null)return;
      step();timer=setInterval(()=>step(),100);
    },300);
  }
  function stopDirection(){clearTimeout(repeatDelay);repeatDelay=0;clearInterval(timer);timer=0;setDirection('');directionPointer=null;}
  function stopAction(){buttons.forEach(b=>b.classList.remove('held'));held=null;actionPointer=null;}
  dpad.addEventListener('pointerdown',e=>{const button=e.target.closest('[data-direction]');if(!button||directionPointer!==null||e.button!==0||document.querySelector('dialog[open]'))return;e.preventDefault();pointerClicks.add(button);directionPointer=e.pointerId;dpad.setPointerCapture(e.pointerId);beginDirection(button.dataset.direction);});
  dpad.addEventListener('pointermove',e=>{if(e.pointerId!==directionPointer)return;e.preventDefault();const button=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-direction]');setDirection(button&&dpad.contains(button)?button.dataset.direction:'');});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])dpad.addEventListener(event,e=>{if(e.pointerId===directionPointer)stopDirection();});
  dpad.addEventListener('keydown',e=>{prepareKeyboardClick(e);const d={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key];if(d){e.preventDefault();e.stopPropagation();step(d);}});
  dpad.addEventListener('click',e=>{const button=e.target.closest('[data-direction]');if(button&&keyboardClick(e,button))step(button.dataset.direction);});
  dpad.addEventListener('contextmenu',e=>e.preventDefault());
  for(const button of buttons){
    button.onclick=e=>{if(keyboardClick(e,button)&&!button.disabled){choose(button);apply(button);}};
    button.addEventListener('keydown',prepareKeyboardClick);
    button.addEventListener('pointerdown',e=>{if(actionPointer!==null||e.button!==0||button.disabled||document.querySelector('dialog[open]'))return;e.preventDefault();pointerClicks.add(button);actionPointer=e.pointerId;held=button;button.setPointerCapture(e.pointerId);button.classList.add('held');choose(button);apply(button);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>{if(e.pointerId===actionPointer)stopAction();});
    button.addEventListener('contextmenu',e=>e.preventDefault());
  }
  const stop=()=>{stopDirection();stopAction();};
  addEventListener('blur',stop);addEventListener('pagehide',stop);addEventListener('resize',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  new MutationObserver(()=>{if(document.querySelector('dialog[open]'))stop();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  return stop;
};
