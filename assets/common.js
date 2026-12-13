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
  // Cỡ ảnh theo màn hình (bội số 400 px, 800–2000) để điện thoại không phải tải ảnh 2000 px
  function viewWidth(){const dpr=Math.min(3,window.devicePixelRatio||1);return Math.max(800,Math.min(2000,Math.ceil((window.innerWidth||800)*dpr/400)*400))}
  const validColor=(c)=>/^[0-9a-fA-F]{6}$/.test(String(c||''));
  // Nhận diện studio (white-label): tên, logo, màu chủ đạo, chân trang. Chỉ dùng textContent, không chèn HTML.
  function applyBrand(brand){
    const b=brand||{};const studio=String(b.studio||'').trim().slice(0,60);if(!studio)return false;
    const root=document.documentElement;
    if(validColor(b.color)){const hex=String(b.color);root.style.setProperty('--accent','#'+hex);const r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),bl=parseInt(hex.slice(4,6),16);const lum=(0.299*r+0.587*g+0.114*bl)/255;root.style.setProperty('--accent-ink',lum>0.6?'#0F1E3A':'#FFFFFF');const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.setAttribute('content','#'+hex)}
    const head=document.querySelector('.site-header');
    if(head){const label=document.createElement('span');label.className='brand';if(validId(String(b.logo||''))){const logo=document.createElement('img');logo.className='brand-logo';logo.alt='';logo.src=driveImage(String(b.logo),160);logo.onerror=()=>logo.remove();label.appendChild(logo)}const name=document.createElement('span');name.textContent=studio;label.appendChild(name);head.replaceChildren(label)}
    const foot=document.querySelector('.site-footer');if(foot)foot.textContent=String(b.footer||'').trim().slice(0,80)||('© '+studio);
    return true;
  }
  window.TY={qs,validId,validColor,driveImage,driveThumb,drivePreview,driveDownload,download,toast,viewWidth,applyBrand};
})();
