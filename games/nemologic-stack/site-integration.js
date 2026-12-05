(() => {
  'use strict';
  const version='portrait-25',directory=new URL('.',location.href);
  const portrait=document.createElement('script');
  portrait.src=new URL('portrait-only.js?v='+version,directory).href;
  document.body.append(portrait);
  if(document.querySelector('.collection-app')){
    document.documentElement.style.backgroundColor='#fff';
    document.body.style.backgroundColor='#fff';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#fff');
    // The published collection still embeds the shared navigation.
    const moveHelp=()=>{
      const help=document.querySelector('.header-actions #help');
      const actions=document.querySelector('#settings-dialog .settings-actions');
      if(!help||!actions)return false;
      const openHelp=help.onclick;
      const label=()=>window.StackI18n?.language==='en'?'Game help':'게임 도움말';
      help.classList.remove('nav-icon');
      help.removeAttribute('aria-label');
      help.textContent=label();
      help.onclick=()=>{actions.closest('dialog').close();openHelp?.();};
      actions.append(help);
      window.addEventListener('stack-language-change',()=>{help.textContent=label();});
      return true;
    };
    if(!moveHelp()){
      const observer=new MutationObserver(()=>{if(moveHelp())observer.disconnect();});
      observer.observe(document.body,{childList:true,subtree:true});
    }
  }
  let returnUrl=null;
  try {
    const raw=new URLSearchParams(location.search).get('returnTo');
    if(raw){const target=new URL(raw);if(target.protocol==='https:'&&target.origin===location.origin&&!target.username&&!target.password)returnUrl=target.href;}
  } catch {}
  function connect(link){
    const target=new URL(link.href,location.href);
    if(target.origin!==directory.origin||!target.pathname.startsWith(directory.pathname))return;
    const name=target.pathname.slice(directory.pathname.length);
    if(!/^(?:index|game|tutorial|collection(?:-\d{2})?|monochrome-\d{2,4})\.html$/.test(name))return;
    target.searchParams.set('v',version);
    if(returnUrl)target.searchParams.set('returnTo',returnUrl);else target.searchParams.delete('returnTo');
    link.href=target.href;
  }
  document.querySelectorAll('a[href]').forEach(connect);
  document.addEventListener('click',event=>{const link=event.target.closest('a[href]');if(link)connect(link);},true);
})();
