module.exports = async (js) => {
  await js(`(()=>{
 const groups=['Research','Field notes','Design systems','Engineering','Publications'].map(n=>saveName(library.collections,n).id);
 const tags=['Reference','Benchmark','Methods','Editorial','Planning','Accessibility','Dataset'].map(n=>saveName(library.tags,n).id);
 const names=['Retrieval quality','Field observations','Typography audit','Latency budget','Evaluation protocols','Model comparison','Seasonal variation','Interaction patterns','Pipeline architecture','Annotation guide','Corpus analysis','Sensor calibration','Color and contrast','Storage estimates','Study brief','Ranking experiments','Sampling strategy'];
 docs.length=0;active=0;
 for(let i=0;i<500;i++){
 const stem=names[i%names.length]+' — '+String(i+1).padStart(3,'0');
 const date=new Date(Date.UTC(2026,9,28)-i*3600000).toISOString();
 const d={id:'fixture-'+i,name:stem+['.pdf','.pptx','.png'][i%3],output:stem+'.md',type:['PDF','PPT','IMG'][i%3],pages:2,size:'1.4 MB',md:'# '+stem+'\\n\\n'+(i%7?'Research observations':'Spectroscopy reference'),revision:2+i%8,createdAt:date,modifiedAt:date,collectionId:groups[i%5],tagIds:[tags[i%7],tags[(i+2)%7]],imported:i%4===1,lifecycle:i%9===8?'trash':i%9===7?'archived':'active'};
 initReview(d);
 if(i%6===0)approveRevision(d,d.revision);
 if(i%6===1)markReviewed(d);
 if(i%6===2)d.review.started=true;
 if(i%6===3){approveRevision(d,d.revision);editMarkdown(d,d.md+' amended')}
 docs.push(d)}
 initializeLibrary(library,docs);render();
 for(const dest of ['workspace','research']){
 uploads.start((dest==='workspace'?[0,3,5,10]:[0]).map(i=>captureDelivery(docs[i],dest,'/',true)));
 for(let i=0;i<90;i++)window.pulse?.()}
 editMarkdown(docs[5],docs[5].md+' revised');save()
})()`);
};
