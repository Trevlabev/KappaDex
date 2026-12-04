import {backupData} from './storage.mjs';
import path from 'node:path';import os from 'node:os';import {randomUUID} from 'node:crypto';
const home=process.env.KAPPADEX_DATA_DIR||path.join(os.homedir(),'.kappadex-live');
const dest=process.argv[2]?path.resolve(process.argv[2]):path.join(os.homedir(),'KappaDex Backups',new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8));
try{const files=await backupData(home,dest);console.log('Private backup created: '+dest+'\nSaved files: '+files.map(x=>x.name).join(', ')+'\nBrowser drafts, OBS recovery and private artwork are not included. Export those separately.')}catch(e){console.error('Backup: '+e.message);process.exitCode=1}
