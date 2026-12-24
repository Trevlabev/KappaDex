// One validation-age policy for both OAuth transports. Twitch requires hourly
// validation: attempt early, retry a temporary provider outage inside the
// already verified hour, and fail closed at the original deadline.
const EARLY=45*60000,MAX_AGE=60*60000,RETRY=60000;
export const transientValidationStatus=code=>code===408||code===429||code>=500&&code<=599;
export function createTwitchValidationWindow(now=Date.now){
 let verifiedAt=null,nextAt=Infinity;
 return Object.freeze({
  confirm(){const t=now();if(!Number.isFinite(t))throw Error('Local validation clock unavailable');verifiedAt=t;nextAt=t+EARLY;},
  fresh(){const t=now();return Number.isFinite(t)&&verifiedAt!==null&&t>=verifiedAt&&t<verifiedAt+MAX_AGE;},
  due(){return now()>=nextAt;},
  retry(){nextAt=Math.min(now()+RETRY,(verifiedAt??0)+MAX_AGE);},
  deadline(){return verifiedAt===null?0:verifiedAt+MAX_AGE;},
  reset(){verifiedAt=null;nextAt=Infinity;}
 });
}
