// Native Electron does not provide window.prompt. This accessible in-page form
// keeps input local and resolves null on cancel without running an action.
let active=false;
export function askLocalInput(title,{value='',maxLength=80,options=null,readonly=false,help=''}={}){
 if(active)return Promise.resolve(null);
 const focus=document.activeElement,d=document.createElement('dialog'),form=document.createElement('form');
 d.className='media-dialog';d.setAttribute('aria-label',title);form.method='dialog';
 const heading=document.createElement('h2');heading.textContent=title;
 const label=document.createElement('label');label.textContent=readonly?'Text to copy':'Value';
 const input=document.createElement(options?'select':readonly?'textarea':'input');
 if(options){for(const option of options)input.append(new Option(option.label??option.value,option.value));}
 else{input.maxLength=readonly?Math.max(1,value.length):maxLength;input.readOnly=readonly;input.required=!readonly;}
 input.value=value;label.append(input);
 const row=document.createElement('div');row.className='actions';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent=readonly?'Close':'Cancel';cancel.onclick=()=>d.close();
 const commit=document.createElement('button');commit.type='submit';commit.textContent='Continue';commit.className='primary';
 row.append(cancel);if(!readonly)row.append(commit);
 form.append(heading);if(help){const detail=document.createElement('p');detail.textContent=help;form.append(detail);}
 form.append(label,row);d.append(form);document.body.append(d);
 active=true;
 return new Promise((resolve,reject)=>{
  let result=null;
  form.onsubmit=e=>{e.preventDefault();if(!readonly){result=input.value;d.close();}};
  d.addEventListener('close',()=>{d.remove();active=false;if(focus?.isConnected)focus.focus();resolve(result);},{once:true});
  try{d.showModal();input.focus();if(!options)input.select();}catch(e){d.remove();active=false;reject(e);}
 });
}
