export function parseEvent(body) {
  const lines=String(body??"").replace(/\r\n/g,"\n").split("\n");
  const kind=/^## (attach|checkpoint|detach):$/.exec(lines.shift()??"")?.[1];
  if(!kind)return null;
  const fields={}, known=/^(Session|Platform|Host|Environment|Workspace|Workspace ID|Location|Purpose|Resume|Findings|Decisions|References|Ask|Answers|Reason):[ \t]*(.*)$/;
  let field;
  for(const line of lines){
    if(/^## (attach|checkpoint|detach):$/.test(line))throw Error("multiple event headings; use one checkpoint with attachment fields");
    const m=known.exec(line);
    if(m){
      field=m[1];
      if(Object.hasOwn(fields,field))throw Error("duplicate field: "+field);
      fields[field]=m[2];
    }else if(field)fields[field]+="\n"+line;
    else if(line.trim())throw Error("content before first field");
  }
  for(const key of Object.keys(fields))fields[key]=fields[key].trim();
  const session=/^`([^`\s]+)`$/.exec(fields.Session??"")?.[1];
  if(!session)throw Error("Session must be one inline-code identifier");
  const attachment=["Platform","Host","Environment","Workspace","Workspace ID","Location","Purpose"];
  const allowed=kind==="attach"?["Session",...attachment]:kind==="detach"?["Session","Reason"]:["Session",...attachment,"Resume","Findings","Decisions","References","Ask","Answers"];
  for(const key of Object.keys(fields))if(!allowed.includes(key))throw Error("field not allowed: "+key);
  if(kind==="attach"&&!fields.Platform)throw Error("missing Platform");
  if(kind==="checkpoint"&&!fields.Resume)throw Error("missing Resume");
  if(Object.hasOwn(fields,"Ask")&&!fields.Ask)throw Error("empty Ask");
  // Validate answer semantics in the projector so other checkpoint content survives.
  return {kind,session,fields};
}

// Narrow advisory checks for observed pilot failures. They do not establish semantic
// completeness or machine identity, and never discard old evidence.
export function resumeIsPointer(value){
  // Deliberately narrow heuristics, not a semantic completeness check.
  const text=String(value??"").trim();
  return /^(?:unchanged\s+from|same\s+as|see\s+(?:the\s+)?(?:previous|comment|checkpoint))\b/i.test(text) ||
    /^(?:unchanged|no change|as previously agreed|continue as before)\s*[.!]?(?:\s+see\s+(?:the\s+)?(?:previous|comment|checkpoint)\b.*)?$/i.test(text);
}
export function eventAdvisories(event){
  const f=event.fields, warnings=[];
  if(event.kind==="checkpoint"&&resumeIsPointer(f.Resume))
    warnings.push("Resume appears to refer back instead of stating the current next step; append a self-contained checkpoint");
  const orca=f.Platform?.toLowerCase()==="orca"||/^orca:/i.test(event.session);
  if(orca){
    const identity=/^orca:([^:\s]+):([^\s]+)$/i.exec(event.session);
    const host=f.Host?.toLowerCase();
    const identityHost=identity?.[1].toLowerCase();
    if(!identity)warnings.push("Orca Session lacks a host-qualified identity");
    if(host==="local"||identityHost==="local")
      warnings.push("Orca host is recorded as local, not a verified machine name; verify identity before navigation");
    if(host&&identityHost&&host!==identityHost)
      warnings.push("Orca Host disagrees with the Session host; verify identity before navigation");
    if(f.Platform&&f.Platform.toLowerCase()!=="orca")
      warnings.push("Orca Session disagrees with Platform; verify identity");
    // An ordinary checkpoint may rely on prior metadata; local syntax validation
    // cannot tell whether a checkpoint is the first one.
    if(event.kind==="attach"||(event.kind==="checkpoint"&&f.Platform)){
      if(!f.Host)warnings.push("Orca attachment metadata lacks Host; verify machine name");
      if(!f["Workspace ID"])warnings.push("Orca attachment metadata lacks Workspace ID");
    }
  }
  return warnings;
}
// Local syntax check for the Answers field, run before posting. It catches multiple
// URLs and malformed references; it cannot prove the referenced comment exists, is an
// Ask, or carries authority — the projector checks that against issue history.
const ANSWER_SHAPE=/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+#issuecomment-\d+$/;
export function answersError(fields){
  if(!Object.hasOwn(fields??{},"Answers"))return null;
  const text=String(fields.Answers??"").trim();
  const urls=text.match(/https:\/\/\S+/g)??[];
  if(urls.length!==1||!ANSWER_SHAPE.test(urls[0])||text!==urls[0])
    return "Answers must be exactly one original Ask comment URL (https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>) with no other text";
  return null;
}
export function validateEvent(body){
  try{
    const event=parseEvent(body);
    if(!event)return {ok:false,error:"unrecognized event heading; expected attach, checkpoint or detach",warnings:[]};
    const answerError=answersError(event.fields);
    if(answerError)return {ok:false,error:answerError,warnings:[]};
    return {ok:true,warnings:eventAdvisories(event)};
  }catch(err){return {ok:false,error:err.message,warnings:[]}}
}

// A receipt describes processing of a specific source comment, not truth or authorization.
export function recordReceipt(entry,warnings){
  const messages=warnings.filter(w=>w.id===entry.id).map(w=>w.message);
  const status=entry.accepted?(messages.length?"Accepted with warnings":"Accepted"):
    entry.kind==="legacy"?"Not an event":"Rejected";
  return {id:entry.id,url:entry.url,status,messages};
}

// Sessions of rejected records are recovered from the raw text when parsing failed.
export function recordSession(entry){
  if(entry.session)return entry.session;
  const m=/^Session:[ \t]*`([^`\s]+)`/m.exec(entry.body??"");
  return m?m[1]:null;
}

// Record problems that still need attention. A rejected record is superseded once the
// same session later posts an accepted event. A warning clears only when a later record
// from the same session demonstrably corrects the same problem: a verified host
// replacement, a self-contained Resume, or recorded answers to every Ask the warning's
// record referenced. Conflicting answers and uncertain warnings stay visible; an
// unqualified or local session identity cannot be verified by its own later records.
// Supersession changes prominence only: every receipt and warning stays in the
// validation details and the source history.
const STICKY=/^Different recorded answers/;
const ANSWERS_WARN=/^Answers requires an earlier Ask URL/;
const POINTER_WARN=/^Resume appears to refer back/;
const IDENTITY_WARN=/^Orca (?:Session lacks a host-qualified identity|host is recorded as local|Host disagrees|Session disagrees with Platform|attachment metadata lacks Host)/;
const WORKSPACE_WARN=/^Orca attachment metadata lacks Workspace ID/;
function identityVerified(session,f){
  if(!(f.Platform?.toLowerCase()==="orca"||/^orca:/i.test(session)))return false;
  const identity=/^orca:([^:\s]+):([^\s]+)$/i.exec(session);
  const host=String(f.Host??"").toLowerCase(),named=identity?.[1]?.toLowerCase();
  if(!identity||!named||named==="local"||!host||host==="local"||host!==named)return false;
  return !f.Platform||f.Platform.toLowerCase()==="orca";
}
function warningCorrected(p,e,i,message){
  if(STICKY.test(message))return false;
  if(ANSWERS_WARN.test(message))return e.answerWarnCleared===true;
  const later=match=>p.history.some((l,j)=>j>i&&l.accepted&&l.session===e.session&&(!match||match(l)));
  if(POINTER_WARN.test(message))return later(l=>l.kind==="checkpoint"&&!resumeIsPointer(l.fields?.Resume));
  if(IDENTITY_WARN.test(message))return later(l=>identityVerified(l.session,l.fields??{}));
  if(WORKSPACE_WARN.test(message))return later(l=>Boolean(l.fields?.["Workspace ID"]));
  return false;
}
export function unresolvedRecords(p){
  const out=[];
  p.history.forEach((e,i)=>{
    const receipt=recordReceipt(e,p.warnings);
    if(receipt.status==="Accepted"||receipt.status==="Not an event")return;
    if(receipt.status==="Rejected"){
      const session=recordSession(e);
      const superseded=session!=null&&p.history.some((l,j)=>j>i&&l.accepted&&l.session===session);
      if(!superseded)out.push(receipt);
      return;
    }
    const messages=receipt.messages.filter(m=>!warningCorrected(p,e,i,m));
    if(messages.length)out.push({...receipt,messages});
  });
  return out;
}

export function issueSection(body,name){
  const lines=String(body??"").replace(/\r\n/g,"\n").split("\n");
  const start=lines.findIndex(l=>/^#{2,3} /.test(l)&&l.replace(/^#{2,3} /,"").trim()===name);
  if(start<0)return "";
  const depth=lines[start].match(/^#+/)[0].length;
  const end=lines.findIndex((l,i)=>i>start&&/^(#{1,6}) /.test(l)&&l.match(/^#+/)[0].length<=depth);
  return lines.slice(start+1,end<0?undefined:end).join("\n").trim();
}
export function issueIntention(body){return issueSection(body,"Intention")}

export function durableCollaborators(body){
  const items=[],invalid=[];
  for(const line of issueSection(body,"Collaborators").split("\n")){
    if(!line.trim())continue;
    const match=/^- \[([^\]\n]+)\]\((https:\/\/[^\s()]+)\)(?: — (.+))?$/.exec(line);
    if(!match||!safeUrl(match[2])){invalid.push(line);continue}
    items.push({name:match[1],url:match[2],purpose:match[3]??""});
  }
  return {items,invalid};
}

export function isWorkstream(issue){
  return !issue.pull_request && /^\[[a-z0-9]+(?:-[a-z0-9]+)*\] .+/.test(issue.title??"") && !!issueIntention(issue.body);
}

export function isOverview(comment){
  return comment.user?.login==="github-actions[bot]"&&comment.user?.type==="Bot"&&String(comment.body??"").startsWith("<!-- workstream-overview:v1 -->\n");
}

export const LINK_START="<!-- workstream-overview-link:v1 -->";
export const LINK_END="<!-- /workstream-overview-link -->";

// The only text the workflow writes into the owner's issue body: one marked line
// linking to the generated overview comment. Conservative by design: it inserts the
// block when no markers exist, replaces it only when exactly one block exists and
// contains nothing but the generated link line, and otherwise returns null (skip).
export function withOverviewLink(body,url){
  const text=String(body??"");
  if(!safeUrl(url))throw Error("Invalid overview URL");
  const line="📋 [Current overview →]("+url+")";
  const block=LINK_START+"\n"+line+"\n"+LINK_END;
  const count=m=>text.split(m).length-1;
  const starts=count(LINK_START),ends=count(LINK_END);
  if(starts===0&&ends===0)return block+"\n\n"+text;
  if(starts!==1||ends!==1)return null;
  const a=text.indexOf(LINK_START),b=text.indexOf(LINK_END);
  if(b<a)return null;
  const inner=text.slice(a+LINK_START.length,b);
  const m=/^\n📋 \[Current overview →\]\((https:\/\/[^\s()]+)\)\n$/.exec(inner);
  if(!m||!safeUrl(m[1]))return null;
  // A valid block stays where the owner left it; only its link is replaced.
  return text.slice(0,a)+block+text.slice(b+LINK_END.length);
}

export function safeUrl(value){
  return /^https:\/\/[A-Za-z0-9.-]+(?:[/:?#][A-Za-z0-9._~:/?#@!$&'*+,;=%-]*)?$/.test(value??"") ? value : null;
}

export function conversationUrl(session){
  return /^https:\/\/(?:(?:chatgpt\.com|chat\.openai\.com)\/c\/|claude\.ai\/chat\/)[A-Za-z0-9_-]+\/?$/.test(session)?session:null;
}

export function project(issue,comments){
  const sessions=new Map(),asks=new Map(),warnings=[],history=[];
  let ignored=0,valid=0,asOf=null;
  const order=[...comments].sort((a,b)=>a.created_at<b.created_at?-1:a.created_at>b.created_at?1:a.id-b.id);
  const source=c=>({id:c.id,url:issue.html_url+"#issuecomment-"+c.id,createdAt:c.created_at,updatedAt:c.updated_at??null,author:c.user?.login??null});
  const collaborators=durableCollaborators(issue.body);
  const answerWaiters=new Map();
  const warn=(c,message)=>warnings.push({...source(c),message});
  const metadata=f=>Object.fromEntries(["Platform","Host","Environment","Workspace","Workspace ID","Location","Purpose"].filter(k=>f[k]).map(k=>[k,f[k]]));
  for(const c of order){
    if(isOverview(c))continue;
    const entry={...source(c),body:c.body??"",kind:"legacy",accepted:false};
    history.push(entry);
    let e;
    try{e=parseEvent(c.body)}catch(err){entry.kind="malformed";warn(c,err.message);continue}
    if(!e){ignored++;continue}
    const {kind,session,fields:f}=e;
    Object.assign(entry,{kind,session,fields:f});
    let s=sessions.get(session);
    if(kind==="detach"){
      if(!s?.attached){warn(c,"detach without active attachment");continue}
      s.attached=false;s.detachedAt=source(c);
    }else if(kind==="attach"){
      s={...(s??{}),session,attached:true,metadata:{...s?.metadata,...metadata(f)},attachment:source(c)};
      sessions.set(session,s);
    }else{
      // Validate the entire transition before applying any of its fields.
      if(s&&!s.attached){warn(c,"checkpoint after detach; explicit attach required");continue}
      if(!s&&(!f.Platform||(f.Platform.toLowerCase()==="orca"&&!f["Workspace ID"]))){warn(c,"first checkpoint lacks attachment metadata");continue}
      // A bad answer link cannot erase unrelated findings or resumption. Its warning
      // clears only once every Ask it referenced carries a recorded answer; a reference
      // that is not a recorded Ask can never clear it.
      const answerValid=Boolean(f.Answers&&f.Decisions&&asks.has(f.Answers));
      if(Object.hasOwn(f,"Answers")&&!answerValid){
        warn(c,"Answers requires an earlier Ask URL and Decisions; resolution ignored");
        const refs=[...new Set((f.Answers.match(/https:\/\/[^\s]+/g)??[]).filter(safeUrl))];
        entry.answerPending=new Set();
        entry.answerBadRef=refs.length===0;
        for(const r of refs){
          const ask=asks.get(r);
          if(!ask){entry.answerBadRef=true;continue}
          if(ask.resolvedBy)continue;
          entry.answerPending.add(r);
          if(!answerWaiters.has(r))answerWaiters.set(r,new Set());
          answerWaiters.get(r).add(entry);
        }
        if(!entry.answerBadRef&&!entry.answerPending.size)entry.answerWarnCleared=true;
      }
      if(!s){
        s={session,attached:true,metadata:metadata(f),attachment:source(c)};
        sessions.set(session,s);
      }else s.metadata={...s.metadata,...metadata(f)};
      s.latest={...source(c),resume:f.Resume,findings:f.Findings??"",decisions:f.Decisions??"",references:f.References??""};
      if(!resumeIsPointer(f.Resume))s.lastNonPointerResume=s.latest;
      if(f.Findings||f.Decisions||f.References){
        // Only pointers to the last substantive record, never a claim of verified current truth.
        s.latestKnowledge=s.latest;
      }
      if(answerValid){
        const ask=asks.get(f.Answers);
        const answer={...source(c),session,decisions:f.Decisions};
        ask.answers.push(answer);
        if(!ask.resolvedBy)ask.resolvedBy=source(c);
        if(ask.answers.some(previous=>previous.decisions!==answer.decisions))
          warn(c,"Different recorded answers to the same Ask; review source decisions");
        const waiters=answerWaiters.get(f.Answers);
        if(waiters)for(const w of waiters){
          w.answerPending.delete(f.Answers);
          if(!w.answerBadRef&&!w.answerPending.size)w.answerWarnCleared=true;
        }
      }
      if(f.Ask)asks.set(source(c).url,{...source(c),session,text:f.Ask,answers:[]});
    }
    entry.accepted=true;valid++;asOf=c.created_at;
    for(const message of eventAdvisories(e))warn(c,message);
  }
  const labels=(issue.labels??[]).map(l=>typeof l==="string"?l:l.name);
  const status=issue.state==="closed"?(issue.state_reason==="completed"?"Completed":"Closed ("+(issue.state_reason??"reason unknown")+")"):labels.includes("paused")?"Paused":"Active";
  return {issueUrl:issue.html_url,title:issue.title,intention:issueIntention(issue.body),
    definition:{body:issue.body??"",motivation:issueSection(issue.body,"Motivation and context"),initialReferences:issueSection(issue.body,"Initial references")},
    collaborators:collaborators.items,collaboratorWarnings:collaborators.invalid,
    status,sessions:[...sessions.values()],history,questions:[...asks.values()],
    openAsks:[...asks.values()].filter(a=>!a.resolvedBy),warnings,ignored,valid,asOf,waitingLabel:labels.includes("waiting-on-me")};
}

export function plain(text,max=600){
  const s=String(text??"").replace(/\s+/g," ").trim();
  return (s.length>max?s.slice(0,max)+"…":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/@/g,"&#64;").replace(/[\\`*_{}\[\]()#!|~]/g,"\\$&");
}

export function renderOverview(p){
  const active=p.sessions.filter(s=>s.attached),retired=p.sessions.length-active.length;
  const out=["<!-- workstream-overview:v1 -->","## Workstream overview","",plain(p.title,200),"",`**State:** ${plain(p.status)}${p.openAsks.length?" · Waiting on owner":""}`,"",plain(p.intention,1000)||"Intention not recorded.","","### Attached sessions"];
  // Only unresolved record problems lead the overview; full receipts sit at the bottom.
  const attention=unresolvedRecords(p);
  if(attention.length){
    const block=["### Needs attention",""];
    for(const r of attention.slice(-10).reverse())
      block.push(`- [Comment ${r.id}](${r.url}): **${r.status}**${r.messages.length?" — "+r.messages.map(m=>plain(m,240)).join("; "):""}`);
    if(attention.length>10)block.push(`… ${attention.length-10} more; see Record validation below.`);
    block.push("");
    out.splice(out.indexOf("### Attached sessions"),0,...block);
  }
  if(!active.length)out.push("None recorded.");
  for(const s of active){
    const m=s.metadata;
    out.push("",`- **${plain(m.Platform||"Session")}**${m.Workspace?" — "+plain(m.Workspace):""}${m.Purpose?" — "+plain(m.Purpose):""}`);
    const url=conversationUrl(s.session);
    out.push(url?`  - [Open conversation](${url})`:`  - Session: ${plain(s.session,400)}`);
    for(const k of ["Host","Environment","Workspace ID","Location"]){
      if(m[k]&&m[k]!==url)out.push(`  - ${k}: ${plain(m[k],400)}`);
    }
    out.push(s.latest?`  - **Resume:** ${plain(s.latest.resume,800)} · [Checkpoint](${s.latest.url})`:`  - No checkpoint yet · [Attachment](${s.attachment.url})`);
    if(s.latest&&resumeIsPointer(s.latest.resume)&&s.lastNonPointerResume){
      const previous=s.lastNonPointerResume;
      out.push(`  - Previous recorded next step (historical; verify): ${plain(previous.resume,800)} · [Source](${previous.url})`);
    }
    if(s.latestKnowledge){
      const k=s.latestKnowledge;
      if(k.findings)out.push(`  - Recorded findings: ${plain(k.findings,260)}`);
      if(k.decisions)out.push(`  - Recorded decisions: ${plain(k.decisions,260)}`);
      out.push(`  - [Last substantive checkpoint](${k.url}) (historical evidence, not verified current truth)`);
    }
  }
  if(p.collaborators.length){
    out.push("","### Durable collaborator references");
    for(const c of p.collaborators)out.push(`- [${plain(c.name,200)}](${c.url})${c.purpose?" — "+plain(c.purpose,260):""}`);
  }
  if(retired){
    out.push("","<details><summary>"+retired+" detached session(s)</summary>","");
    for(const s of p.sessions.filter(x=>!x.attached)){
      const u=conversationUrl(s.session);
      out.push(`- ${u?`[Open conversation](${u})`:plain(s.session,300)} — [Attachment](${s.attachment.url})${s.latest?` · [Last checkpoint](${s.latest.url})`:""} · [Detachment](${s.detachedAt.url})`);
    }
    out.push("","</details>");
  }
  out.push("","### Outstanding owner questions");
  if(!p.openAsks.length)out.push("No structured open asks recorded.");
  for(const q of p.openAsks)out.push(`- ${plain(q.text,800)} · [Ask](${q.url})`);
  if(p.waitingLabel!==Boolean(p.openAsks.length))out.push("","The waiting-on-me label differs from the structured asks; check the source records.");
  const refs=new Map();
  const addRefs=(value,url)=>{
    for(const u of value.match(/https:\/\/[^\s<>()\[\]`"\\]+/g)??[])if(safeUrl(u)&&!refs.has(u))refs.set(u,url);
  };
  addRefs(p.definition.initialReferences,p.issueUrl);
  for(const e of [...p.history].reverse())if(e.kind==="checkpoint"&&e.fields?.References)addRefs(e.fields.References,e.url);
  if(refs.size){
    out.push("","<details><summary>Recorded evidence and references ("+refs.size+")</summary>","");
    for(const [u,source] of [...refs].slice(0,20))out.push(`- <${u}> · [Source](${source})`);
    if(refs.size>20)out.push("Additional references are available in the full history.");
    out.push("","</details>");
  }
  const legacy=p.history.filter(e=>e.kind==="legacy");
  if(legacy.length){
    out.push("","<details><summary>Earlier unstructured records ("+legacy.length+")</summary>","");
    for(const e of legacy.slice(-10))out.push(`- [Comment ${e.id}](${e.url}) — ${plain(e.body,100)}`);
    if(legacy.length>10)out.push("More in the issue history.");
    out.push("","</details>");
  }
  if(p.collaboratorWarnings.length)out.push("","Some durable collaborator references could not be parsed; see the issue body.");
  const rejected=p.history.filter(e=>!e.accepted&&e.kind!=="legacy").length;
  const warned=new Set(p.warnings.map(w=>w.id));
  const partial=p.history.filter(e=>e.accepted&&warned.has(e.id)).length;
  out.push("","### Record validation","",`<details><summary>${p.valid} accepted (${partial} with warnings) · ${rejected} rejected · ${p.ignored} non-event · ${attention.length} need attention</summary>`,"",
    "Acceptance means processed, not verified knowledge. Missing receipt is unconfirmed, not rejection. A problem leaves Needs attention only when a later record demonstrably corrects the same problem (a verified host replacement, a self-contained Resume, or recorded answers to every Ask it referenced); uncertain or conflicting warnings stay visible. Receipts and source history are retained here regardless.","",
    "Recent processing receipts (last 20 source comments):","");
  for(const e of p.history.slice(-20).reverse()){
    const receipt=recordReceipt(e,p.warnings);
    out.push(`- [Comment ${receipt.id}](${receipt.url}): **${receipt.status}**${receipt.messages.length?" — "+receipt.messages.map(m=>plain(m,240)).join("; "):""}`);
  }
  if(!p.history.length)out.push("None yet.");
  if(p.warnings.length){
    // Every warning, cleared or not, stays listed here regardless of receipt age.
    out.push("","Record warnings (latest first):","");
    for(const x of [...p.warnings].reverse().slice(0,20))out.push(`- [Comment ${x.id}](${x.url}): ${plain(x.message,300)}`);
    if(p.warnings.length>20)out.push(`… ${p.warnings.length-20} additional warnings; inspect source history.`);
  }
  out.push("","</details>");
  out.push("",`[Full intention, motivation and history](${p.issueUrl})`);
  out.push("",`*Derived from ${p.valid} valid event(s)${p.asOf?", latest event "+plain(p.asOf):""}. ${p.ignored} non-event comment(s) retained in history. No live Orca status is inferred.*`);
  const body=out.join("\n")+"\n";
  if(body.length>60000)throw Error("Overview too large; preserve existing comment and inspect records");
  return body;
}

export function planOverview(issue,comments){
  if(issue.pull_request)return {action:"skip"};
  const existing=comments.filter(isOverview);
  if(existing.length>1)throw Error("Multiple bot-owned overview comments; manual reconciliation required");
  if(!isWorkstream(issue)&&!existing.length)return {action:"skip"};
  const body=isWorkstream(issue)?renderOverview(project(issue,comments)):"<!-- workstream-overview:v1 -->\n## Workstream overview unavailable\n\nIssue title or intention no longer matches the convention. See the issue and its original records; correct the format to refresh.\n";
  if(!existing.length)return {action:"create",body};
  if(existing[0].body===body)return {action:"unchanged",id:existing[0].id};
  return {action:"update",id:existing[0].id,body};
}

export async function refreshIssue(api,repo,number){
  if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)||!Number.isSafeInteger(number)||number<1)throw Error("Invalid repository or issue number");
  const root="/repos/"+repo+"/issues",issue=await api("GET",root+"/"+number);
  if(issue.pull_request)return {action:"skip"};
  const comments=[];
  for(let page=1;;page++){
    const batch=await api("GET",root+"/"+number+"/comments?per_page=100&page="+page);
    if(!Array.isArray(batch))throw Error("Invalid comment page");
    comments.push(...batch);
    if(batch.length<100)break;
  }
  // A pagination race can repeat IDs; fail rather than project an ambiguous snapshot.
  if(new Set(comments.map(c=>c.id)).size!==comments.length)throw Error("Duplicate comment IDs across pages; refresh again");
  const plan=planOverview(issue,comments);
  let overviewId=plan.id;
  if(plan.action==="create")overviewId=(await api("POST",root+"/"+number+"/comments",{body:plan.body})).id;
  if(plan.action==="update")await api("PATCH",root+"/comments/"+plan.id,{body:plan.body});
  // The overview comment above is never held back by the body link below.
  let link="unchanged";
  if(plan.action!=="skip"&&Number.isSafeInteger(overviewId)){
    // Re-read just before writing. This narrows, but cannot close, the window in which an
    // owner edit made between this read and the PATCH would be overwritten: GitHub's issue
    // API offers no conditional write. The write normally happens once per issue.
    const fresh=await api("GET",root+"/"+number);
    if(!isWorkstream(fresh))link="skipped: issue no longer matches the convention";
    else{
      const body=withOverviewLink(fresh.body,fresh.html_url+"#issuecomment-"+overviewId);
      if(body===null)link="skipped: unexpected or duplicated overview-link markers; body left untouched";
      else if(body!==(fresh.body??"")){await api("PATCH",root+"/"+number,{body});link="updated"}
    }
  }
  return {action:plan.action,link};
}
