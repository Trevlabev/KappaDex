// This choice is separate from picture selection and is never persisted.
async function chooseDisplayAudio({platform,audioRequested,source,ask}){
 if(!audioRequested||platform!=='win32'||!source)return {allowed:true};
 const picture=source.id.startsWith('screen:')?'display':'window';
 const decision=await ask({
  type:'question',title:'Choose game capture audio',
  message:'What should KappaDex hear from this '+picture+'?',
  detail:'Windows playback captures all computer sounds, including other apps and notifications. It does not share more video. Microphone is a separate input. Program headphone monitoring stays off for loopback.',
  buttons:['Video only','Include Windows playback','Cancel'],defaultId:0,cancelId:2,noLink:true
 });
 if(decision?.response===1)return {allowed:true,audio:'loopback'};
 if(decision?.response===0)return {allowed:true};
 return {allowed:false};
}
module.exports={chooseDisplayAudio};
