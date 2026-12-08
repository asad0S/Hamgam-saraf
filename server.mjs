import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(root,'.env')); } catch {}
const token=process.env.TELEGRAM_BOT_TOKEN;
const chat=process.env.TELEGRAM_CHAT_ID;
const port=8787, host='127.0.0.1:'+port, origin='http://'+host;
const pages=new Set(['Hamgam_saraf.html','Sabat_saraf.html','Ajra_saraf.html','telegram-client.js']);
const journal=path.join(root,'telegram-sent.json');
let sent={};
try { sent=JSON.parse(await fs.readFile(journal,'utf8')); } catch(e) {if(e.code!=='ENOENT') throw new Error('Cannot read telegram-sent.json');}
let chain=Promise.resolve();
const write=async()=>{await fs.writeFile(journal+'.tmp',JSON.stringify(sent,null,2),{mode:0o600});await fs.rename(journal+'.tmp',journal);};
const labels={registered:'حواله جدید ثبت شد',cancelled:'حواله لغو شد',executed:'اجرای حواله ثبت شد (در انتظار ثبت حسابداری)'};
const safe=v=>String(v??'').replace(/[\r\n\x00-\x1f]/g,' ').slice(0,120);
async function notify(x){
 if(!Object.hasOwn(labels,x.kind)||!Number.isSafeInteger(x.id)||x.id<1)throw Error('Invalid event');
 const key=x.kind+':'+x.id;
 if(sent[key])return {ok:sent[key]==='sent',duplicate:true,uncertain:sent[key]!=='sent'};
 if(!token||!chat)throw Error('Telegram settings missing');
 const lines=['همگام | '+labels[x.kind],'شماره حواله: HG-'+x.id];
 if(x.kind==='registered'){
 lines.push('نوع: '+(x.direction==='out'?'صادره':'وارده'),'مبدأ: '+safe(x.origin),'مقصد: '+safe(x.destination),'مبلغ: '+safe(x.amount)+' '+safe(x.currency));
 if(x.toman&&x.currency!=='IRT')lines.push('مبلغ تومان: '+safe(x.toman));
 }
 sent[key]='pending';await write();
 let response;
 try {response=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat,text:lines.join('\n')}),signal:AbortSignal.timeout(12000)});}
 catch {return {ok:false,uncertain:true};}
 let result;try{result=await response.json();}catch{return {ok:false,uncertain:true};}
 if(!result.ok){delete sent[key];await write();return {ok:false};}
 sent[key]='sent';await write();return {ok:true};
}
http.createServer(async(req,res)=>{
 const reply=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
 try{
 if(req.headers.host!==host)return reply(403,{ok:false});
 const p=new URL(req.url,origin).pathname;
 if(req.method==='POST'&&p==='/api/telegram'){
 if(req.headers.origin!==origin||!String(req.headers['content-type']).startsWith('application/json'))return reply(403,{ok:false});
 let b='';for await(const c of req){b+=c;if(b.length>8192)return reply(413,{ok:false});}
 const x=JSON.parse(b);
 const work=chain.then(()=>notify(x));chain=work.catch(()=>{});
 return reply(200,await work);
 }
 const file=p==='/'?'Hamgam_saraf.html':p.slice(1);
 if(req.method!=='GET'||!pages.has(file))return reply(404,{ok:false});
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 res.end(await fs.readFile(path.join(root,file)));
 }catch{if(!res.headersSent)reply(500,{ok:false});else res.end();}
}).listen(port,'127.0.0.1',()=>console.log('Hawala: '+origin));
