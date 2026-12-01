/* Searchable enhancement for long native selects. The select remains the source of truth. */
(function(){
 let opened=null;
 const normalize=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const synonyms=[[/\bbleed\b/g,'blood loss'],[/\bhealth\b/g,'hp'],[/\bmana\b/g,'fp'],[/\bregen\b/g,'regeneration'],[/\bdodge\b/g,'evasion'],[/\bcrit\b/g,'critical'],[/\bash of war\b/g,'skill'],[/\bstance damage\b/g,'poise damage']];
 const expanded=s=>{let x=normalize(s);for(const [a,b] of synonyms)if(a.test(x)){a.lastIndex=0;x=x.replace(a,b)}else a.lastIndex=0;return x};
 function close(returnFocus=false){if(!opened)return;const w=opened;opened=null;w.panel.hidden=true;w.trigger.setAttribute('aria-expanded','false');if(returnFocus&&w.trigger.isConnected)w.trigger.focus()}
 document.addEventListener('pointerdown',e=>{if(opened&&!opened.wrap.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();e.stopPropagation();close(true)}},true);
 function enhance(sel,searchText){if(!sel||sel.dataset.searchEnhanced)return;sel.dataset.searchEnhanced='true';
  const wrap=document.createElement('span');wrap.className='searchable-select';sel.before(wrap);wrap.append(sel);
  const trigger=document.createElement('button');trigger.type='button';trigger.className='secondary select-search-trigger';trigger.textContent='Search';trigger.title='Search options';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label','Search '+(sel.closest('label')?.firstChild?.textContent?.trim()||'passive options'));wrap.append(trigger);
  const panel=document.createElement('span');panel.className='select-search-panel';panel.hidden=true;wrap.append(panel);
  const input=document.createElement('input');input.type='search';input.placeholder='Search effects or armor names…';input.setAttribute('aria-label','Search dropdown options');panel.append(input);
  const results=document.createElement('span');results.className='select-search-results';results.setAttribute('aria-label','Matching options');panel.append(results);
  const w={wrap,trigger,panel};
  function render(){const tokens=expanded(input.value).split(' ').filter(Boolean);results.replaceChildren();let n=0;for(const opt of sel.options){if(opt.disabled)continue;const hay=expanded(opt.textContent+' '+(searchText?.(opt.value)||''));if(!tokens.every(t=>hay.includes(t)))continue;n++;const b=document.createElement('button');b.type='button';b.className='select-search-option';b.textContent=opt.textContent;b.setAttribute('aria-label',opt.textContent);if(opt.selected)b.setAttribute('aria-current','true');b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();sel.value=opt.value;close();sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));if(trigger.isConnected)trigger.focus();else{const next=document.querySelector(`select[data-list="${sel.dataset.list}"][data-index="${sel.dataset.index}"][data-field="key"]`);next?.focus()}});results.append(b)}if(!n){const msg=document.createElement('span');msg.className='small';msg.textContent='No matching options.';results.append(msg)}}
  trigger.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(opened===w){close(true);return}close();opened=w;panel.hidden=false;trigger.setAttribute('aria-expanded','true');input.value='';render();input.focus()});
  input.addEventListener('input',e=>{e.stopPropagation();render()});
  input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}else if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click()}});
  results.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const b=[...results.querySelectorAll('button')],i=b.indexOf(document.activeElement);if(e.key==='ArrowUp'&&i<=0)input.focus();else b[Math.max(0,Math.min(b.length-1,i+(e.key==='ArrowDown'?1:-1)))]?.focus()}});
 }
 window.enhancePassiveSelect=enhance;
})();
