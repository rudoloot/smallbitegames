(() => {
  const landscape=matchMedia('(orientation: landscape) and (pointer: coarse)');
  const notice=document.createElement('p');
  notice.id='portrait-notice';
  notice.setAttribute('role','status');
  notice.setAttribute('translate','no');
  const style=document.createElement('style');
  style.textContent=`
    #portrait-notice{display:none}
    @media (orientation:landscape) and (pointer:coarse){
      html,body{overflow:hidden;background:#fff}
      body>:not(#portrait-notice),body>dialog::backdrop{visibility:hidden}
      #portrait-notice{display:grid;position:fixed;inset:0;place-content:center;margin:0;padding:24px;
        background:#fff;color:#293e30;text-align:center;font:600 16px system-ui,sans-serif}
    }
  `;
  function translate(){
    const english=document.documentElement.lang==='en';
    const message=english?'Rotate your device to portrait to play.':'기기를 세로로 돌려서 플레이해 주세요.';
    if(notice.textContent!==message)notice.textContent=message;
  }
  function pause(){
    if(!landscape.matches)return;
    window.stopStackControls?.();
    window.finishStroke?.();
  }
  translate();
  document.head.append(style);
  document.body.append(notice);
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  landscape.addEventListener('change',pause);
  pause();
})();
