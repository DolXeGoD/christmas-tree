import {christmasScene} from './scene.js';
import {burst} from './winter.js';
import {openVault} from './vault.js';

const $=selector=>document.querySelector(selector);

export function start(onOpen) {
  const gallery=$('#gallery'), gate=$('#gate'), pass=$('#pass'), canvas=$('#tree');
  let photos=[],which=0,tree,swipe=null;

  function show(i) {
    if(!photos.length)return;
    which=(i+photos.length)%photos.length;
    const photo=photos[which];
    $('#bigPhoto').src=photo.src;
    $('#bigPhoto').alt=photo.caption||'Photo '+(which+1);
    $('#caption').textContent=photo.caption;
    $('#caption').hidden=!photo.caption;
    $('#counter').textContent=(which+1)+' / '+photos.length;
    $('.navigation').hidden=photos.length<2;
    if(!gallery.open)gallery.showModal();
    gallery.scrollTop=0;
    tree?.turnTo(which);
  }

  try{
    tree=christmasScene(canvas,{show,twinkle:burst});
  }catch{
    canvas.hidden=true;
    $('#fallback').hidden=false;
  }

  function display(album,focusId){
    photos=album.photos;
    which=Math.max(0,photos.findIndex(item=>item.id===focusId));
    $('#view').hidden=photos.length===0;
    if(!tree)$('#view').classList.remove('sr');
    tree?.setCards(photos);
    if(focusId)tree?.turnTo(which);
  }

  $('#view').onclick=()=>show(which);
  $('#prev').onclick=()=>show(which-1);
  $('#next').onclick=()=>show(which+1);
  $('.dismiss').onclick=()=>gallery.close();
  gallery.onclose=()=>{$('#bigPhoto').removeAttribute('src');$('#caption').textContent=''};
  gallery.onkeydown=e=>{
    if(e.key==='ArrowLeft')show(which-1);
    if(e.key==='ArrowRight')show(which+1);
  };
  gallery.addEventListener('click',e=>{
    if(e.target!==gallery)return;
    const r=gallery.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gallery.close();
  });
  $('#bigPhoto').ontouchstart=e=>{swipe=e.touches.length===1?e.touches[0]:null};
  $('#bigPhoto').ontouchend=e=>{
    if(!swipe)return;
    const dx=e.changedTouches[0].clientX-swipe.clientX;
    if(Math.abs(dx)>Math.max(42,Math.abs(e.changedTouches[0].clientY-swipe.clientY)))show(which-Math.sign(dx));
    swipe=null;
  };

  $('#visible').onclick=()=>{
    const reveal=pass.type==='password';
    pass.type=reveal?'text':'password';
    $('#visible').setAttribute('aria-label',reveal?'Hide password':'Show password');
    $('#visible').setAttribute('aria-pressed',reveal);
  };
  $('#lockBtn').onclick=()=>location.reload();
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
  pass.oninput=()=>$('#warning').textContent='';
  gate.onsubmit=async e=>{
    e.preventDefault();
    const enter=$('#enter');
    if(enter.disabled)return;
    if(!pass.value.trim()){
      $('#warning').textContent='Please enter your password.';
      pass.focus();return;
    }
    enter.disabled=true;
    gate.setAttribute('aria-busy','true');
    $('#warning').textContent='';
    let album, response, encode;
    try{
      response=await fetch('./album.bin',{cache:'no-store',mode:'same-origin',redirect:'error'});
      if(!response.ok)throw new Error('Couldn’t load this tree. Refresh the page.');
      const bytes=new Uint8Array(await response.arrayBuffer());
      album=await openVault(pass.value,bytes,onOpen?fn=>{encode=fn}:null);
    }catch(error){
      $('#warning').textContent=error instanceof TypeError?'Couldn’t load this tree. Refresh the page.':error.message;
      pass.focus();pass.select();return;
    }finally{
      enter.disabled=false;gate.removeAttribute('aria-busy');
    }
    pass.value='';pass.blur();
    gate.hidden=true;
    $('#lockBtn').hidden=false;
    $('main').classList.add('open');
    display(album);
    if(onOpen)onOpen({album,encode,headers:response.headers,display});
  };
}
