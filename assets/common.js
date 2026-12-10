(function(){
  'use strict';
  const qs=(key)=>new URLSearchParams(window.location.search).get(key)||'';
  const validId=(id)=>/^[A-Za-z0-9_-]{10,}$/.test(id);
  const driveImage=(id,width)=>'https://lh3.googleusercontent.com/d/'+encodeURIComponent(id)+'=w'+width;
  const driveThumb=(id,width)=>'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w'+width;
  const drivePreview=(id)=>'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/preview';
  const driveDownload=(id)=>'https://drive.usercontent.google.com/download?id='+encodeURIComponent(id)+'&export=download';
  let toastTimer;
  function toast(message){let el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
  function download(id,label){const a=document.createElement('a');a.href=driveDownload(id);a.target='_blank';a.rel='noopener noreferrer';a.textContent=label||'Tải xuống';a.className='btn';return a}
  window.TY={qs,validId,driveImage,driveThumb,drivePreview,driveDownload,download,toast};
})();
