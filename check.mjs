import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import markdownit from './markdown-it.min.js'
const home=mkdtempSync(join(tmpdir(),'cocamitest-'))
const source=readFileSync(new URL('./engine.mjs',import.meta.url),'utf8')
const mock=`
import {createInterface} from 'node:readline'
import {randomUUID} from 'node:crypto'
const args=process.argv.slice(2)
const out=m=>console.log(JSON.stringify(m))
if(args[0]==='models'){console.log('gemini-test\\tGemini Test\\nclaude-test\\tClaude Test');process.exit()}
if(args[0]==='usage'){out({command:{data:{groups:[]}}});process.exit()}
if(args[0]==='conversations'){console.log('Deleted 1 conversation');process.exit()}
const id=randomUUID()
if(args[0]==='test-codex'){
 const send=(method,params)=>out({method,params})
 for await (const str of createInterface({input:process.stdin})){
  const {method,params,id}=JSON.parse(str)
  if(method==='initialize')out({id,result:{}})
  if(method==='model/list')out({id,result:{data:[{model:'code-test',displayName:'Codex Test'}]}})
  if(method==='account/read')out({id,result:{account:{planType:'test'}}})
  if(method==='account/rateLimits/read')out({id,result:{}})
  if(method==='thread/start')out({id,result:{thread:{id:'test'}}})
  if(method==='turn/start'){
   const prompt=params.input[0].text
   const text=prompt.includes('DISCUSSION_NOTES')&&prompt.includes('agreed teal')?'HANDOFF_OK':'context missing'
   const item={type:'agentMessage',text}
   send('item/started',{item})
   send('item/agentMessage/delta',{delta:text})
   send('item/completed',{item})
   send('turn/completed',{turn:{status:'completed'}})
  }
 }
 process.exit()
}
const unrestricted=args.includes('--dangerously-skip-permissions')
if(unrestricted===args.includes('--sandbox'))process.exit(12)
out({event:'init',conversation_id:id})
for await (const str of createInterface({input:process.stdin})){
 const m=JSON.parse(str)
 const prompt=m.message.content
 const restricted=prompt.startsWith('本轮角色以当前指令为准：Planner。')||prompt.includes('READ_ONLY_CHECK')
 if(restricted&&(!args.includes('--sandbox')||!args.includes('plan')||unrestricted))process.exit(13)
 if(!restricted&&!unrestricted)process.exit(14)
 const desc=prompt.split('本阶段职责：').at(-1)
 if(prompt.includes('EXPLAIN_RESULTS')){
  const ok=prompt.includes('【助手 Claude Test】 agreed teal')&&prompt.includes('【Executor E1 Codex Test】 HANDOFF_OK')
  out({event:'result',result:{status:'SUCCESS',response:ok?'EVIDENCE_OK':'missing evidence'}})
  continue
 }
 const wait=desc.includes('按照已给')?600:prompt.includes('DISCUSSION_NOTES')?170:40
 const response=prompt.includes('FORM_TEST')&&!prompt.includes('用户刚刚回答')?'<ask>[{"question":"Choose a plan?","options":["A","B"]},{"question":"Notes?","options":[]}]</ask>':prompt.includes('用户刚刚回答')?'Thanks':desc.includes('长期与用户')?'我会先确定范围，再分别检查交付物。<dispatch>{"steps":["准备","编写","核对"],"acceptance":"两份输出可读","tasks":[{"title":"A","task":"Build","independent":true,"writes":["alpha"]},{"title":"B","task":"Test","independent":true,"writes":["beta"]}]}</dispatch>':desc.includes('最后一次')?'done [PASS]':desc.includes('按计划验收')?'fix [REWORK]':desc.includes('进行中')?'progress':'ok'
 const partial=desc.includes('按计划验收')&&prompt.includes('用户本轮请求：\\nSTAGE_TEST')
 out({event:'step_update',step_update:{step_type:'agent_response',text_delta:'running'}})
 setTimeout(()=>out({event:'result',result:{status:'SUCCESS',response:partial?'more work [STAGE]':desc.includes('单模型模式')&&prompt.includes('DISCUSSION_NOTES')?'agreed teal':prompt.includes('HANDOFF_OK')&&desc.includes('按计划验收')?'approved [PASS]':response}}),wait)
}
`
writeFileSync(join(home,'mock.mjs'),mock)
const testSource=source.replace('let file=tool,cwd=p.path',`let file=tool,cwd=p.path
 if(tool==='sh'&&!p.host){file=process.execPath;args=['-e','console.log("TRI_HOME=/mock\\\\nTRI_codex=/mock/codex\\\\nTRI_agy=/mock/agy")']}
 if(tool==='codex'&&!p.host){file=process.execPath;args=[join(root,'mock.mjs'),'test-codex']}
 if(tool==='agy'&&!p.host){file=process.execPath;args=[join(root,'mock.mjs'),...args]}`).replace("const cp=spawn(file,args",`if(p.host){
 if(file!=='/usr/bin/ssh'||args.at(-2)!=='testhost'||!args.at(-1).includes(" && exec")||!args.includes('BatchMode=yes'))throw Error('bad SSH')
 if(tool==='sh'){file=process.execPath;args=['-e','console.log("TRI_HOME=/mock\\\\nTRI_codex=\\\\nTRI_agy=/mock/agy")']}
 else if(tool==='agy'){file=process.execPath;args=[join(root,'mock.mjs'),...args.slice(-1)[0].includes("models")?['models']:['usage']]}
 else {file=process.execPath;args=['-e','console.log("gemini-test\\\\tGemini Test")']}
 }
 const cp=spawn(file,args`)
// Exercise actual expiry with a short idle timeout in the isolated test engine.
writeFileSync(join(home,'engine.mjs'),testSource.replaceAll('expireSession(s),180000','expireSession(s),300'))
let proc
try {
proc=spawn(process.execPath,['--no-warnings',join(home,'engine.mjs')],{env:{...process.env,HOME:home,COCAMI_DATA:home},stdio:['pipe','pipe','inherit']})
const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
const send=(action,obj={})=>proc.stdin.write(JSON.stringify({action,...obj})+'\n')
async function until(test){
 for(;;){
  const {value,done}=await lines.next()
  if(done)throw Error('early close')
  const a=JSON.parse(value)
  if(test(a))return a
  if(a.type==='error')throw Error(a.message)
 }
}
const timer=setTimeout(()=>proc.kill(),25000);timer.unref()
send('boot')
const info=await until(a=>a.type==='catalog'&&!a.loading)
assert.deepEqual(info.models.map(m=>m.id).sort(),['claude-test','code-test','gemini-test'])
const config={team:true,parallel:true,planner:'gemini-test',worker:'gemini-test',solo:'gemini-test',access:'full'}
const mainPins=info.models.filter(m=>m.api==='agy').map(({id,name})=>({id,name}))
const soloCfg={...config,team:false,solo:'claude-test',planner:'claude-test',worker:'code-test',parallel:false,mainPins}
const teamCfg={...soloCfg,team:true}
for(const access of [undefined,'unknown','r']){
 send('send',{role:'main',pid:'local',text:'READ_ONLY_CHECK',config:{...soloCfg,access}})
 const read=(await until(a=>a.type==='chat'&&!a.running)).chat
 assert.equal(read.config.access,'r')
 assert.equal(read.history.at(-1).access,'r')
 assert.equal(read.history.at(-1).text,'ok')
 send('trash',{id:read.id});send('purge',{id:read.id})
 await until(a=>a.type==='index'&&!a.chats.length)
}
console.log('OK missing, invalid and read-only access use restricted clients')
send('warm',{pid:'local',config:soloCfg})
await new Promise(r=>setTimeout(r,180))
send('send',{role:'main',pid:'local',text:'DISCUSSION_NOTES',config:soloCfg})
const working=await until(a=>a.type==='chat'&&a.running&&a.chat.history.some(m=>m.busy))
const mainId=working.chat.id
send('configure',{id:mainId,config:teamCfg})
send('send',{id:mainId,role:'main',text:'implement',config:teamCfg,handoff:true})
const hand=await until(a=>a.type==='chat'&&a.chat.history.some(m=>m.step==='work'&&m.busy))
assert.equal(hand.chat.history.filter(m=>m.step==='plan').length,0)
assert.equal(hand.chat.history.filter(m=>m.card).length,1)
const after=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(after.history[1].preheated,true)
assert.equal(after.history[1].text,'agreed teal')
assert.equal(after.history.find(m=>m.step==='work').text,'HANDOFF_OK')
assert.equal(after.history.at(-1).verdict,'PASS')
assert.equal(after.history.at(-1).reused,false)
assert.equal(after.history.at(-1).access,'r')
assert.equal(after.history.find(m=>m.step==='work').access,'full')
assert.equal(after.history.find(m=>m.handoff).handoffModel,'Codex Test')
send('send',{id:mainId,role:'main',text:'back to chat',config:soloCfg})
const back=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(back.history.at(-1).role,'solo')
assert.ok(back.history.at(-1).reused)
assert.ok(back.history.at(-1).firstText>=back.history.at(-1).ready)
send('keepAgent',{id:mainId,lane:'E1',value:true})
await until(a=>a.type==='chat'&&a.chat.history.some(m=>m.keep&&m.status==='standby'))
send('send',{id:mainId,role:'main',text:'EXPLAIN_RESULTS',config:{...soloCfg,solo:'gemini-test'}})
const feedback=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(feedback.history.at(-1).model,'Gemini Test')
assert.equal(feedback.history.at(-1).text,'EVIDENCE_OK')
send('open',{id:mainId})
const restored=(await until(a=>a.type==='chat'&&a.focus)).chat
assert.deepEqual(restored.config.mainPins,mainPins)
assert.equal(restored.history.filter(m=>m.card&&m.keep&&m.lane==='E1').length,1)
send('send',{id:mainId,role:'main',text:'next idea',config:soloCfg})
const again=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(again.history.at(-1).model,'Claude Test')
assert.ok(again.history.at(-1).reused)
assert.equal(again.history.filter(m=>m.card).length,1)
console.log('OK Claude → Codex E1 → Gemini → Claude, reopen main pins and keep one Executor')
send('sideWidth',{width:520})
send('configure',{id:mainId,config:teamCfg})
const defaults=await until(a=>a.type==='index'&&a.sideWidth===520)
assert.equal(defaults.prefs.config.mainPins,undefined)
send('trash',{id:mainId});send('purge',{id:mainId})
await until(a=>a.type==='index'&&!a.chats.length)
console.log('OK prewarm + queued direct handoff with user and assistant context + review + switch back + resize')
const parse=new Function(source.slice(source.indexOf('function collectQuestions'),source.indexOf('const cardFor='))+'\nreturn {parsePlan,planPreview}')()
const old={text:''},job={}
parse.parsePlan(old,'请确认两点：\n1. **采用已有目录？**\n   - A. 升级\n   - B. 新建\n2. **使用什么颜色？**',job)
assert.equal(old.questions.length,2)
assert.equal(old.questions[0].options[1],'新建')
assert.ok(!old.intro.includes('颜色'))
assert.equal(parse.planPreview('收到<ask>[{"question"'),'收到')
parse.parsePlan({},'<ask>invalid</ask>\n<dispatch>[{"task":"do not run"}]</dispatch>',job)
assert.deepEqual(job.tasks,[])
send('send',{role:'main',pid:'local',text:'FORM_TEST',config})
const pending=(await until(a=>a.type==='chat'&&!a.running)).chat
const question=pending.history.at(-1)
assert.equal(question.verdict,'ASK')
assert.equal(question.questions.length,2)
assert.ok(!question.text.includes('<ask>'))
const form={i:1,answers:[{choice:[0],text:''},{choice:[],text:'blue'}]}
send('answerDraft',{id:pending.id,at:question.at,form})
send('open',{id:pending.id})
assert.deepEqual((await until(a=>a.type==='chat')).chat.history.at(-1).form,form)
send('send',{id:pending.id,config,role:'main',responseTo:question.at,answers:['A','blue']})
const answered=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(answered.history[2].text,'Choose a plan?\nA\n\nNotes?\nblue')
assert.equal(answered.history[1].form,undefined)
assert.equal(answered.history[3].text,'Thanks')
assert.ok(answered.history[3].reused)
send('send',{id:pending.id,config,role:'main',responseTo:question.at,answers:['B','green']})
assert.match((await until(a=>a.type==='error')).message,/问题已更新/)
send('trash',{id:pending.id});send('purge',{id:pending.id})
await until(a=>a.type==='index'&&!a.chats.length)
console.log('OK one-at-a-time questions + draft restore + single submit + stale response rejection')
function compiled(tasks,parallel){
 const msg={},job={c:{config:{parallel},history:[],title:'Plan'}}
 parse.parsePlan(msg,'<dispatch>'+JSON.stringify(tasks)+'</dispatch>',job)
 return {msg,tasks:job.tasks}
}
const tasks=['research','build','preview'].map(title=>({title,task:title,independent:true,writes:[title]}))
const single=compiled(tasks,false)
assert.equal(single.msg.plan.steps.length,3)
assert.equal(single.tasks.length,1)
assert.ok(tasks.every(t=>single.tasks[0].task.includes(t.title)))
assert.equal(compiled(tasks,true).tasks.length,3)
for(const overrides of [{writes:['build/index.html']},{writes:['BUILD']},{writes:['./build/']},{writes:['../site']},{writes:null},{independent:false},{dependsOn:['build']}]){
 assert.equal(compiled([{...tasks[0],...overrides},tasks[1]],true).tasks.length,1)
}
assert.equal(compiled(tasks.map(t=>({...t,reuse:'E2'})),true).tasks.length,1)
const oldCards=tasks.map((t,i)=>({...t,card:true,role:'worker',lane:'E'+(i+1),modelId:config.worker,status:'stopped'}))
const resumed={c:{history:oldCards,config:{...config,parallel:false},title:'Resume'}}
const resumedMsg={}
parse.parsePlan(resumedMsg,'继续。<dispatch>'+JSON.stringify(tasks)+'</dispatch>',resumed)
assert.equal(resumedMsg.plan.count,1)
assert.deepEqual(resumed.tasks.map(t=>t.reuse),['E1'])
const ui=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const fmt=new Function('window','project','esc','icon',ui.slice(ui.indexOf('const markdown='),ui.indexOf('function messageBody('))+'\nreturn {md,linkTarget}')(
 {markdownit},()=>({path:'/tmp/Project 1'}),String,()=>'')
assert.match(fmt.md('[截图](demo/screens/mobile.png)'),/href="file:\/\/\/tmp\/Project%201\/demo\/screens\/mobile.png"/)
for(const path of ['../outside','javascript:alert(1)','//other.test/file','%2E%2E/outside','data:text/plain,test'])assert.equal(fmt.linkTarget(path),undefined)
const trace=new Function('esc','el','elapsed',ui.slice(ui.indexOf('function traceBlock('),ui.indexOf('function updateTime('))+'\nreturn traceBlock')(String,String,String)
assert.match(trace({trace:[{label:'正在处理',at:8}],at:3,duration:10}),/最近活动 · 执行结束 · 已返回结果/)
console.log('OK project-relative report links and finished activity status')
const getRoster=new Function('chat',ui.slice(ui.indexOf('function cards()'),ui.indexOf('function shelf()'))+'\nreturn currentCards().map(c=>c.lane)')
const prior={...oldCards[1],status:'done'}
const live={history:[...oldCards,prior,{step:'plan',plan:{...resumedMsg.plan,lanes:['E1']}},{...oldCards[0],status:'active'}]}
assert.deepEqual(getRoster(live),['E1'])
live.history.at(-1).status='done'
assert.deepEqual(getRoster(live),['E1'])
resumed.c.history=live.history
parse.parsePlan({},'<dispatch>[{"task":"continue"}]</dispatch>',resumed)
assert.deepEqual(resumed.tasks.map(t=>t.reuse),['E1'])
const compare=new Function(source.slice(source.indexOf('function comparison('),source.indexOf('async function checkFolder('))+'\nreturn comparison')()
const earlier={files:new Map([['paper.pdf','1']]),scope:'old'}
const later={files:new Map(),scope:'new'}
assert.doesNotMatch(compare(earlier,{...later,limited:true}),/- paper.pdf/)
assert.match(compare(earlier,later),/- paper.pdf/)
console.log('OK stopped three-Executor plan resumes as E1 only, partial scans never claim deletions')
send('send',{role:'main',pid:'local',text:'One worker',config:{...config,parallel:false}})
const one=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(one.history.find(m=>m.plan).plan.steps.length,3)
assert.equal(one.history.filter(m=>m.step==='work').length,1)
assert.ok(one.history.filter(m=>m.card).every(m=>m.lane==='E1'))
send('trash',{id:one.id});send('purge',{id:one.id})
await until(a=>a.type==='index'&&!a.chats.length)
console.log('OK one executor by default, all steps retained, conflicting or dependent work combined')
send('send',{role:'main',pid:'local',text:'STAGE_TEST',config})
const stage=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(stage.history.at(-1).verdict,'STAGE')
const roster=c=>[...new Map(c.history.filter(m=>m.card).map(m=>[m.lane,m.status]))]
assert.deepEqual(roster(stage),[['E1','standby'],['E2','standby']])
await new Promise(resolve=>setTimeout(resolve,550))
send('send',{role:'worker',id:stage.id,lane:'E1',text:'follow up',config})
const follow=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.ok(follow.history.at(-1).reused)
const singleConfig={...config,parallel:false}
send('send',{role:'main',id:stage.id,text:'STAGE_TEST two',config:singleConfig})
const nextStage=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.deepEqual(nextStage.history.findLast(m=>m.plan).plan.lanes,['E1'])
assert.ok(nextStage.history.findLast(m=>m.step==='work').reused)
assert.deepEqual(getRoster(nextStage),['E1','E2'])
send('retire',{id:stage.id,lane:'E2'})
const retired=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.deepEqual(getRoster(retired),['E1'])
assert.deepEqual(roster(retired),[['E1','standby'],['E2','retired']])
send('keepAgent',{id:stage.id,lane:'E1',value:true})
await until(a=>a.type==='chat'&&a.chat.history.findLast(m=>m.card&&m.lane==='E1').keep)
send('send',{role:'main',id:stage.id,text:'Final',config:singleConfig})
const finished=(await until(a=>a.type==='chat'&&!a.running)).chat
assert.equal(finished.history.at(-1).verdict,'PASS')
assert.deepEqual(roster(finished),[['E1','standby'],['E2','retired']])
send('open',{id:stage.id})
assert.ok((await until(a=>a.type==='chat')).chat.history.findLast(m=>m.card).keep)
send('keepAgent',{id:stage.id,lane:'E1',value:false})
assert.deepEqual(roster((await until(a=>a.type==='chat')).chat),[['E1','done'],['E2','retired']])
send('trash',{id:stage.id});send('purge',{id:stage.id})
await until(a=>a.type==='index'&&!a.chats.length)
console.log('OK standby across client expiry and staged reviews, side chat, reuse, retirement and final release')
send('newPlanner',{pid:'local',config})
const session=(await until(a=>a.type==='chat'&&a.focus)).chat
assert.equal(session.title,'Planner 1')
assert.equal(session.config.access,'r')
assert.equal(session.config.readonly,true)
send('pin',{id:session.id,value:true})
assert.deepEqual((await until(a=>a.type==='index')).pins,[session.id])
send('configure',{id:session.id,config:{...config,effort:'low'}})
send('open',{id:session.id})
assert.equal((await until(a=>a.type==='chat')).chat.config.effort,'low')
send('send',{id:session.id,role:'main',pid:'local',text:'Verify',config})
const first=await until(a=>a.type==='chat'&&a.canMonitor&&a.chat.history.filter(m=>m.busy&&m.role==='worker').length===2)
assert.equal(first.chat.history.find(m=>m.plan).plan.acceptance,'两份输出可读')
const id=first.chat.id
send('monitor',{id})
send('send',{id,config,role:'worker',lane:'E1',text:'side chat'})
const result=await until(a=>a.type==='chat'&&!a.running)
assert.deepEqual(result.chat.history.filter(x=>!x.user&&!x.card).map(x=>x.step),['plan','work','work','monitor','direct','review','fix','verify'])
assert.equal(result.chat.title,'Verify')
assert.equal(result.chat.history.at(-1).verdict,'PASS')
assert.deepEqual(roster(result.chat),[['E1','done'],['E2','done']])
assert.deepEqual(result.chat.history.filter(x=>x.step).map(m=>m.reused),[false,false,false,true,true,true,true,true])
console.log('OK Planner captions + pin + settings + session reuse and lane isolation')
assert.ok(result.chat.history.every(x=>!x.busy&&!x.queued))
assert.deepEqual(result.chat.history.filter(x=>x.card).map(x=>x.lane),['E1','E2','E2'])
console.log('OK monitor + queue + limited rework + verification')
send('trash',{id});await until(a=>a.type==='index'&&a.chats[0].trashed)
send('restore',{id});await until(a=>a.type==='index'&&!a.chats[0].trashed)
send('search',{term:'side chat'});assert.equal((await until(a=>a.type==='matches')).ids[0],id)
send('send',{id,config,role:'main',text:'interrupt'})
await until(a=>a.type==='chat'&&a.canMonitor&&a.chat.history.filter(m=>m.busy&&m.role==='worker').length===2)
send('stop',{id})
const stopped=(await until(a=>a.type==='chat'&&!a.running)).chat.history
assert.equal(stopped.filter(m=>m.step==='work'&&m.note==='已停止').length,2)
assert.ok(!stopped.some(m=>m.busy||m.status==='active'))
console.log('OK concurrent clients, shared monitor, single review and cancellation of both lanes')
console.log('OK restore + search + cancellation')
send('add',{host:'-oProxyCommand',path:'/example dir'})
assert.equal((await until(a=>a.type==='error')).action,'add')
send('add',{host:'testhost',path:'/example dir'})
const pid=(await until(a=>a.type==='select')).id
send('refresh',{pid})
const remote=await until(a=>a.type==='catalog'&&a.host==='testhost'&&!a.loading)
assert.deepEqual(remote.models.map(m=>m.id).sort(),['claude-test','gemini-test'])
console.log('OK SSH command construction + invalid host rejection (offline)')
send('trash',{id});send('purge',{id})
assert.deepEqual((await until(a=>a.type==='index'&&!a.chats.length)).pins,[])
await until(a=>a.type==='index'&&a.pending===0)
proc.stdin.end();await once(proc,'exit')
const db=new DatabaseSync(join(home,'desk.sqlite'))
assert.equal(db.prepare('select count(*) n from cleanup').get().n,0)
assert.equal(db.prepare('select count(*) n from chats').get().n,0)
db.close()
console.log('OK conversation cleanup')
} finally {
 if(proc&&proc.exitCode===null)proc.kill()
 rmSync(home,{recursive:true,force:true})
}
