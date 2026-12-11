// Streaming Matroska transport: JPEG video and 48 kHz stereo signed PCM.
const u=value=>{let n=BigInt(value),a=[];do{a.unshift(Number(n&255n));n>>=8n}while(n);return Buffer.from(a)};
const size=value=>{let n=BigInt(value);for(let w=1;w<=8;w++){if(n<(1n<<BigInt(7*w))-1n){const b=Buffer.alloc(w);let v=n|(1n<<BigInt(7*w));for(let i=w-1;i>=0;i--){b[i]=Number(v&255n);v>>=8n}return b}}throw Error('EBML size exceeded')};
const el=(id,data)=>{const b=Buffer.isBuffer(data)?data:typeof data==='number'?u(data):Buffer.from(data);return Buffer.concat([Buffer.from(id,'hex'),size(b.length),b])};
const master=(id,...items)=>el(id,Buffer.concat(items));
const f64=n=>{const b=Buffer.alloc(8);b.writeDoubleBE(n);return b};
function header(width,height,fps){return Buffer.concat([master('1a45dfa3',el('4286',1),el('42f7',1),el('42f2',4),el('42f3',8),el('4282','matroska'),el('4287',4),el('4285',2)),Buffer.from('1853806701ffffffffffffff','hex'),master('1549a966',el('2ad7b1',1000000),el('4d80','KappaDex'),el('5741','KappaDex')),master('1654ae6b',master('ae',el('d7',1),el('73c5',1),el('83',1),el('86','V_MJPEG'),el('23e383',Math.round(1e9/fps)),master('e0',el('b0',width),el('ba',height))),master('ae',el('d7',2),el('73c5',2),el('83',2),el('86','A_PCM/INT/LIT'),master('e1',el('b5',f64(48000)),el('9f',2),el('6264',16))))])}
function packet(track,ts,data){if(!Number.isSafeInteger(ts)||ts<0||![1,2].includes(track))throw Error('Invalid packet');return master('1f43b675',el('e7',ts),el('a3',Buffer.concat([Buffer.from([0x80|track,0,0,0x80]),data])))}
module.exports={header,packet};
