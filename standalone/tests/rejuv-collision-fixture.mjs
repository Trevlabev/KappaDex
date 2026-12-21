// Synthetic Ruby Marshal 4.8 encoder for this narrowly defined test fixture.
const buf=v=>Buffer.from(v);
const b=(...x)=>Buffer.concat(x.map(v=>typeof v==='string'?buf(v):v));
const n=v=>v===0?buf([0]):v<=122?buf([v+5]):v<256?buf([1,v]):buf([2,v&255,v>>8]);
const t=(type,s)=>b(type,n(Buffer.byteLength(s)),s),sym=s=>t(':',s),txt=s=>t('"',s),num=v=>b('i',n(v));
const arr=v=>b('[',n(v.length),...v),props=v=>Object.entries(v).flatMap(([k,x])=>[sym(k),x]);
const obj=(s,v)=>b('o',sym(s),n(Object.keys(v).length),...props(v));
export function fixture(total,swap=false,saveCount=swap?2:1,caughtAt=null,caughtCount=1) {
 const mons=Array.from({length:total},(_,i)=>obj('Pokemon',{...(caughtAt?{'@kdRuntime':num(i+1)}:{}),'@personalID':num(i>=total-6&&total===944?21+total-1-i:i+1),'@trainerID':num(672),'@species':sym('FIXTUREMON'),'@name':txt('Fixture '+i),'@shinyflag':buf('F'),'@eggsteps':num(0),'@form':num(0),'@level':num(5),'@hp':num(10),'@totalhp':num(10)}));
 if(swap)[mons[0],mons[6]]=[mons[6],mons[0]];
 const boxes=[];for(let i=6;i<total;i+=30)boxes.push(obj('PokemonBox',{'@pokemon':arr(mons.slice(i,i+30))}));
 const data={'Trainer':obj('Trainer',{'@id':num(672),'@party':arr(mons.slice(0,6))}),'PokemonStorage':obj('PokemonStorage',{'@boxes':arr(boxes)}),'system':obj('Game_System',{'@game_version':txt('14.0.27'),'@save_count':num(saveCount)})};
 if(caughtAt){
  const time=Buffer.alloc(8);time.writeBigUInt64LE(BigInt(caughtAt));
  data.KappaLinkActions=arr(Array.from({length:caughtCount},(_,i)=>{const who=total-caughtCount+1+i;return arr([num(i+1),b('l+',n(4),time),txt('caught'),txt('FIXTUREMON'),num(who),buf('0'),arr([num(0),num(who-7)])])}));
 }
 return b(buf([4,8]),'{',n(Object.keys(data).length),...Object.entries(data).flatMap(([k,v])=>[txt(k),v]));
}
