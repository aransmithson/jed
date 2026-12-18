export const count=(n,unit)=>n+' '+unit+(n===1?'':'s');
export const netLabel=n=>n===0 ? 'Stake returned' : (n>0?'+':'−')+count(Math.abs(n),'chip');
export function element(tag,cls,text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text!=null) node.textContent=text;
  return node;
}
export function button(title,onClick,cls='',disabled=false) {
  const b=element('button',cls,title);
  b.type='button';b.disabled=disabled;
  b.addEventListener('click',onClick);
  return b;
}


export function chipButton(value,choose) {
  const chip=button(String(value),()=>choose(value),'tender');
  chip.dataset.value=value;
  chip.setAttribute('aria-label','Bet '+count(value,'chip'));
  return chip;
}
