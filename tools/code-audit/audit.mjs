// Development-only parser gate. No runtime dependency or asset modifications.
import {parse} from 'acorn';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const nonCallable=n=>!!n&&(
 ['Literal','TemplateLiteral','BinaryExpression','UnaryExpression','ArrayExpression','ObjectExpression','UpdateExpression'].includes(n.type)||
 n.type==='ConditionalExpression'&&nonCallable(n.consequent)&&nonCallable(n.alternate)||
 n.type==='SequenceExpression'&&nonCallable(n.expressions.at(-1)));
export function inspect(code,sourceType='module',offset=0){
 const issues=[];
 let tree;
 try{tree=parse(code,{ecmaVersion:'latest',sourceType,locations:true,allowHashBang:true})}
 catch(e){return [{line:(e.loc?.line||1)+offset,column:(e.loc?.column||0)+1,message:e.message}]}
 const visit=n=>{
  if(!n||typeof n!=='object')return;
  if((n.type==='CallExpression'||n.type==='NewExpression')&&nonCallable(n.callee))
   issues.push({line:n.loc.start.line+offset,column:n.loc.start.column+1,message:'Statically non-callable expression invoked (check missing operator or incorrect callee)'});
  for(const [key,value] of Object.entries(n))if(key!=='loc'){
   if(Array.isArray(value))value.forEach(visit);
   else if(value?.type)visit(value);
  }
 };
 visit(tree);return issues;
}
export function inspectFile(path,text){
 const ext=extname(path);
 if(['.js','.mjs','.cjs'].includes(ext))return inspect(text,ext==='.cjs'?'script':'module');
 if(ext!=='.html')return [];
 const scripts=[...text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
  .filter(m=>!(/\btype\s*=\s*["'](?:application\/(?:ld\+)?json|importmap)["']/i.test(m[1])||/\bsrc\s*=/i.test(m[1]))&&m[2].trim());
 return scripts.flatMap(m=>inspect(m[2],/type\s*=\s*["']module/i.test(m[1])?'module':'script',text.slice(0,m.index+m[0].indexOf('>')+1).split('\n').length-1));
}
function run(){
 const root=fileURLToPath(new URL('../..',import.meta.url));
 const paths=execFileSync('git',['ls-files','-z'],{cwd:root}).toString().split('\0').filter(Boolean);
 const authored=paths.filter(p=>/\.(mjs|cjs|js|html)$/.test(p)&&!p.startsWith('docs/lite/shared/')&&!p.includes('/vendor/')&&!/living-three\.mjs$|vendor-confetti\.mjs$|confetti.browser.min.js$/.test(p));
 let count=0;
 for(const path of authored)for(const issue of inspectFile(path,readFileSync(resolve(root,path),'utf8'))){count++;console.error(path+':'+issue.line+':'+issue.column+' '+issue.message)}
 console.log('Source parser gate: '+authored.length+' authored JS/HTML files, '+count+' findings.');
 if(count)process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))run();
