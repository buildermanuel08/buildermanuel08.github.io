/* Casual client-side shared app lock. Not an authorization boundary. */
(() => {
  'use strict';
  const revision='2', appPath=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+'/', key='manuel-app-access:'+revision+':'+appPath, saltHex='de086fd6b8bb0a368ceaa0705449fed6', verifier='5d7b9ec4a6dcf6e185880424bc7f189c3549f7104b0308f27581396a853ac245';
  const html=document.documentElement;
  let unlock;
  window.AppAccess=Object.freeze({ready:new Promise(resolve=>{unlock=resolve})});
  // Every visit to a main app asks again, even after unlocking a different app.
  // The presenter's companion projector window can inherit this tab's unlock.
  const companion=appPath==='/apps/bible-presenter/'&&new URLSearchParams(location.search).get('output')==='1';
  try{if(companion&&window.opener&&sessionStorage.getItem(key)===verifier){unlock();return}sessionStorage.removeItem(key)}catch{}
  html.classList.add('manuel-app-locked');
  const style=document.createElement('style');
  style.textContent=`html.manuel-app-locked,html.manuel-app-locked body{margin:0!important;background:#15142e!important;color:#f4f0ff!important;min-height:100vh!important;overflow:auto!important}
html.manuel-app-locked body>*:not(#app-access-gate){display:none!important}
#app-access-gate{min-height:100svh!important;width:100%!important;display:grid!important;place-items:center!important;box-sizing:border-box!important;padding:24px!important;position:fixed!important;inset:0!important;z-index:2147483647!important;background:radial-gradient(ellipse at 20% 10%,#30245d 0,#15142e 53%,#15142e 100%)!important;color:#f4f0ff!important;font:400 16px/1.5 system-ui,sans-serif!important;overflow:auto!important}
#app-access-gate *{box-sizing:border-box!important}
#app-access-gate .access-card{width:min(100%,410px)!important;padding:32px!important;border:1px solid #47406d!important;border-radius:22px!important;background:#211e40!important;box-shadow:0 22px 82px #09071c99!important}
#app-access-gate h1{font:750 28px/1.2 system-ui,sans-serif!important;letter-spacing:-.04em!important;margin:16px 0 8px!important;color:#fff!important}
#app-access-gate p{margin:0 0 20px!important;color:#c5bfdc!important;font:inherit!important}
#app-access-gate label{display:block!important;color:#f4f0ff!important;font-weight:650!important;margin-bottom:6px!important}
#app-access-gate .access-input{display:block!important;width:100%!important;background:#15142e!important;border:1px solid #6a608e!important;color:#fff!important;box-shadow:none!important;border-radius:10px!important;padding:13px!important;margin:0!important;font:inherit!important;outline-offset:3px!important}
#app-access-gate button{display:block!important;width:100%!important;margin:16px 0 0!important;background:#ff5c90!important;border:0!important;color:#15142e!important;box-shadow:none!important;border-radius:10px!important;padding:13px!important;font:700 16px system-ui,sans-serif!important;cursor:pointer!important;transform:none!important}
#app-access-gate .access-error{min-height:24px!important;font-size:14px!important;color:#ffb1c7!important;margin:8px 0!important}
#app-access-gate .access-home{color:#c5bfdc!important;text-decoration:underline!important;font-size:14px!important}
#app-access-gate .access-lock{width:46px;height:46px;background:#4e3c79;border-radius:13px;display:grid;place-items:center;color:#ffb3cc}
`;
  document.head.append(style);
  function mount(){
    const gate=document.createElement('div');gate.id='app-access-gate';
    gate.innerHTML='<section class="access-card" aria-labelledby="access-title"><div class="access-lock" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2"/></svg></div><h1 id="access-title">Unlock app</h1><p id="access-description">Enter the shared access code to continue.</p><form><label for="app-access-code">Password</label><input id="app-access-code" class="access-input" type="password" required autocomplete="off"><button type="submit">Unlock</button><div class="access-error" role="status" aria-live="polite"></div></form><a class="access-home" href="/#app">Back to My Apps</a></section>';
    document.body.append(gate);const form=gate.querySelector('form'),input=gate.querySelector('input'),btn=gate.querySelector('button'),error=gate.querySelector('.access-error');
    form.addEventListener('submit',async event=>{
      event.preventDefault();btn.disabled=true;error.textContent='Checking…';
      try{
        const salt=Uint8Array.from(saltHex.match(/../g),x=>parseInt(x,16));
        const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(input.value),'PBKDF2',false,['deriveBits']);
        const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:150000},material,256);
        const actual=Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('');
        if(actual!==verifier){error.textContent='Incorrect password. Try again.';input.select();return;}
        try{sessionStorage.setItem(key,verifier)}catch{}
        input.value='';gate.remove();html.classList.remove('manuel-app-locked');style.remove();unlock();
      }catch(e){error.textContent='Could not unlock. Please use an HTTPS connection.';}
      finally{btn.disabled=false}
    });
    input.focus();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
