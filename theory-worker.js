/* Hosted worker; offline build embeds the same engine scripts into a Blob. */
if(typeof ArmorTheoryEngine==='undefined')importScripts('engine.js?v=0.6.4','theory-engine.js?v=0.6.4');
self.onmessage=e=>{try{const result=ArmorTheoryEngine.explore(e.data,(done,total)=>self.postMessage({type:'progress',done,total}));self.postMessage({type:'result',result})}catch(error){self.postMessage({type:'error',message:error.message})}};
