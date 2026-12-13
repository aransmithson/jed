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
export function createPodLibrary(onLeave, onPlayback) {
  const dialog=document.querySelector('.pod-library'),list=dialog.querySelector('.pod-films');
  const playback=dialog.querySelector('.pod-playback'), choice=dialog.querySelector('.pod-choice');
  const title=dialog.querySelector('.pod-title'), exit=dialog.querySelector('.pod-leave');
  const other=dialog.querySelector('.pod-other'), again=dialog.querySelector('.pod-again');
  const player=dialog.querySelector('.pod-player'), link=dialog.querySelector('.pod-youtube');
  let mode,selected;
  function stop(){player.replaceChildren();playback.hidden=true;choice.hidden=false;onPlayback(false);}
  function showFilms(category){
    mode=category;title.textContent=category;stop();list.replaceChildren();
    other.textContent=category==='Sleep'?'Meditation videos':'Sleep videos';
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
  again.addEventListener('click',()=>{stop();title.textContent=mode;selected?.focus();});
  exit.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{stop();onLeave();});
  return {
    open(category,flat=false){
      showFilms(category);other.hidden=!flat;
      exit.textContent=flat?'Back to library':'Leave pod';dialog.showModal();list.firstElementChild.focus();
    },
    close(){if(dialog.open)dialog.close();}
  };
}
