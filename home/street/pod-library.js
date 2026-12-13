const films = {
  Meditate: [
    ['EvgyDAfKMRk','Cherry Blossom Falls','Guided mindfulness · 5 min'],
    ['3VjuRNaZ1Nk','A Calm Reset Under the Stars','Guided breathing · 5 min'],
    ['UgKjd7K9ojg','Woodland Cascade','Waterfall breathing · 10 min'],
    ['a94HFMT6MV4','Neon Energy Flow','Ambient music · 1 hour'],
  ],
  Sleep: [
    ['FXK70b_bpd0','Rain in a Cosy Forest Tent','Rain and stream · 10 hours'],
    ['5hOQQKkCB3I','Snowy Steam Train','Rail clatter and wind · 10 hours'],
    ['vaRV3uZksko','Campfire by a Moonlit Lake','Crackling fire · 10 hours'],
    ['F7rAMg7YG5U','Under a Meteor Shower','Ocean waves and fire · 8 hours'],
  ],
};
const calmURL = 'https://calm-moments-cqf.pages.dev/';
export function createPodLibrary(onLeave, onPlayback) {
  const dialog=document.querySelector('.pod-library'),list=dialog.querySelector('.pod-films');
  const playback=dialog.querySelector('.pod-playback'), choice=dialog.querySelector('.pod-choice');
  const title=dialog.querySelector('.pod-title'), exit=dialog.querySelector('.pod-leave');
  const other=dialog.querySelector('.pod-other'), again=dialog.querySelector('.pod-again');
  const player=dialog.querySelector('.pod-player'), link=dialog.querySelector('.pod-youtube');
  const calm=dialog.querySelector('.pod-calm');
  const calmLink=document.createElement('a');
  calmLink.className='calm-external';
  calmLink.href=calmURL;
  calmLink.target='_blank';
  calmLink.rel='noopener';
  calmLink.textContent='Open separately ↗';
  calmLink.hidden=true;
  exit.before(calmLink);
  let fitObserver;
  let mode,selected;
  function stop(){
    fitObserver?.disconnect();fitObserver=undefined;
    calmLink.hidden=true;
    player.replaceChildren();dialog.classList.remove('calm-session');playback.hidden=true;choice.hidden=false;onPlayback(false);
  }
  function showFilms(category){
    mode=category;title.textContent=category;stop();list.replaceChildren();
    other.textContent=category==='Sleep'?'Meditation videos':'Sleep videos';
    again.hidden=false;again.textContent='Choose another video';link.textContent='Watch on YouTube ↗';
    for(const [id,name,details] of films[category]){
      const button=document.createElement('button');button.type='button';
      const text=document.createElement('strong'),sub=document.createElement('span');
      const image=document.createElement('img');
      image.src=new URL('./thumbnails/'+id+'.webp',import.meta.url).href;
      image.alt='';image.width=320;image.height=180;
      const caption=document.createElement('div');
      text.textContent=name;sub.textContent=details;caption.append(text,sub);
      button.append(image,caption);list.append(button);
      button.addEventListener('click',()=>{
        selected=button;choice.hidden=true;playback.hidden=false;onPlayback(true);
        title.textContent=name;link.href='https://youtu.be/'+id;
        const frame=document.createElement('iframe');frame.title=name;
        frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
        frame.referrerPolicy='strict-origin-when-cross-origin';
        frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1';
        player.replaceChildren(frame);again.focus();
      });
    }
  }
  other.addEventListener('click',()=>{showFilms(mode==='Sleep'?'Meditate':'Sleep');list.firstElementChild.focus();});
  function showCalm(fromLibrary) {
    selected=fromLibrary ? calm : null;
    dialog.classList.add('calm-session');
    calmLink.hidden=false;
    exit.textContent=fromLibrary?'Back to videos':'Leave pod';
    title.textContent='Calm Moments';
    choice.hidden=true;
    playback.hidden=false;
    again.hidden=!fromLibrary;
    again.textContent='Back to videos';
    link.href=calmURL;
    link.textContent='Open Calm Moments separately ↗';
    const frame=document.createElement('iframe');
    frame.title='Calm Moments guided breathing';
    frame.allow='autoplay';
    frame.src=calmURL;
    player.replaceChildren(frame);
    // The embedded site has a taller minimum layout than some screens. Give it
    // a large enough viewport, then fit that viewport inside the pod.
    fitObserver=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if(!width || !height)return;
      let minimum = width >= height && height <= 510 ? 390 : width <= 540 ? 480 : 670;
      if(minimum===480 && width*480/height>540)minimum=670;
      const scale=Math.min(1,height/minimum);
      frame.style.width=width/scale+'px';
      frame.style.height=height/scale+'px';
      frame.style.transform='scale('+scale+')';
    });
    fitObserver.observe(player);
    onPlayback(true);
    exit.focus();
  }
  calm.addEventListener('click',()=>showCalm(true));
  again.addEventListener('click',()=>{
    stop();title.textContent=mode;again.textContent='Choose another video';link.textContent='Watch on YouTube ↗';selected?.focus();
  });
  exit.addEventListener('click',()=>{
    if(dialog.classList.contains('calm-session') && !calm.hidden){
      showFilms(mode);
      exit.textContent='Back to library';
      calm.focus();
    } else dialog.close();
  });
  dialog.addEventListener('close',()=>{stop();onLeave();});
  return {
    open(category,flat=false){
      other.hidden=calm.hidden=!flat;
      exit.textContent=flat?'Back to library':'Leave pod';dialog.showModal();
      if(category==='Calm Moments') showCalm(false);
      else {showFilms(category);list.firstElementChild.focus();}
    },
    close(){if(dialog.open)dialog.close();}
  };
}
