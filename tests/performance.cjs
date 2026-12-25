module.exports = async ({ js, click, assert }) => {
  await click('nav:documents');
  await js(
    'uploads.clock={setInterval(fn){window.pulse=fn},clearInterval(){window.pulse=null}};true',
  );
  await require('./dense.cjs')(js);
  const timings = await js(`(()=>{
const u=libraryUI, data={};
function measure(label,fn,index){
 document.body.offsetHeight;
 const start=performance.now();fn();document.body.offsetHeight;
 if(index>=2)(data[label]??=[]).push(+(performance.now()-start).toFixed(2));
}
for(let i=0;i<11;i++){
Object.assign(u,emptyFilters(),{limit:60,detail:null,sort:'modifiedAt',desc:true});u.selection.clear();
measure('render',()=>render(),i);
const query=value=>{const input=$('#library-search');input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}))};
measure('filename',()=>query('Retrieval'),i);
measure('content',()=>query('spectroscopy'),i);
if(typeof excerptHTML==='function')measure('excerpts',()=>u.matches.map(id=>excerptHTML(localBy(id),['spectroscopy'])),i);
measure('combined',()=>{u.collection=library.collections[0].id;u.review='Approved';updateLibraryRows()},i);
Object.assign(u,emptyFilters());updateLibraryRows();
measure('sort',()=>{u.sort='name';render()},i);
measure('select',()=>$('#all-matching').click(),i);
if(u.selection.size!==u.matches.length||u.matches.length<380)throw Error('scope');
measure('inspector',()=>inspectDocument(u.matches[0]),i)
}
return data})()`);
  for (const [key, s] of Object.entries(timings)) {
    s.sort((a, b) => a - b);
    console.log(key, s[4], s[0], s[8]);
  }
};
