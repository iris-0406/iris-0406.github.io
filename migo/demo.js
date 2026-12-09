"use strict";

const scenarios = {
  balance: {
    question: "我还有几天年假？",
    answer: "你的可用年假余额为 5 天（示例）。计划休假前，可以到「我的年假」核对最新余额。",
    source: "「我的年假」",
    excerpt: "本演示使用一条示例余额记录，实际查询以本人在系统中的记录为准。",
  },
  onboarding: {
    question: "我的入职任务在哪里看？",
    answer: "登录工作空间后，打开「工单与入职 → 入职任务」，查看分派给你的任务和进度。完成后，可以在任务列表中确认完成。",
    source: "工作空间 · 入职任务",
    excerpt: "任务列表显示分派给你的任务。外部系统的开通状态以实际结果为准。",
  },
  product: {
    question: "产品资料去哪里找？",
    answer: "从团队知识库打开「产品中心」，在「当前版本」找功能说明、设计稿和发布记录。想了解最近改了什么，可以先看发布记录。",
    source: "《产品知识库使用指南》",
    excerpt: "产品中心按版本归档功能说明与发布记录。项目资料由对应项目成员维护。",
  },
  hr: {
    question: "试用期可以申请年假吗？",
    answer: "试用期也可以提交年假申请。先在「我的年假」确认可用余额，再和直属负责人确认休假安排。",
    source: "《休假管理办法》· 年假申请",
    excerpt: "示例企业的试用期员工适用同一申请流程，年假按系统记录的可用余额审批。",
  },
  attendance: {
    question: "请假由谁审批？提前返岗后如何更正考勤记录？",
    answer: "请假审批：这次示例问答的依据不足，具体审批人请向 HR 确认。考勤更正：提前返岗时，应在当天申请销假。负责人确认后，按实际返岗时间更正考勤。",
    source: "《示例请假制度》· 办理流程与时限",
    excerpt: "提前返岗应当日申请销假，负责人确认后按实际时间更正。",
  },
  system: {
    question: "如何申请系统权限？",
    answer: "当前示例资料不足，暂时无法确认系统权限的申请入口、材料或审批人。请向 IT 服务台核对。",
  },
  office: {
    question: "出差打车怎么报销？",
    answer: "先保留电子发票和行程单。在「费用报销」选择「差旅交通」，关联出差申请并上传凭证，再提交审批。",
    source: "《差旅费用报销指引》· 市内交通",
    excerpt: "差旅期间的网约车费用需关联出差单，并提供有效发票及行程明细。",
  },
};

const byId=id=>document.getElementById(id);
function createMiGoWordmark(){const el=document.createElement('span');el.className='migo-wordmark';el.textContent='MiGo';return el}
function renderNameWithExample(el,name){el.textContent=name}
function initEmployeeChat(_,employee,{onWelcome}){
 const form=byId('chat-form'),input=byId('chat-question'),msgs=byId('chat-messages'),send=byId('chat-send');
 document.querySelector('.chat-disclosure').textContent='脱敏示例问答 · 不连接员工账户或提交工单';
 function reset(welcome){
  byId('chat-welcome').hidden=!welcome;msgs.hidden=welcome;onWelcome(welcome);
  input.value='';send.disabled=true;if(welcome)msgs.replaceChildren();
 }
 function ask(q){
  if(!q)return;
  reset(false);
  const key=[[/报销|打车|差旅/,'office'],[/试用/,'hr'],[/考勤|请假|销假|返岗/,'attendance'],[/入职|新人/,'onboarding'],[/年假/,'balance'],[/权限|账号/,'system'],[/资料|产品/,'product']].find(([r])=>r.test(q))?.[1];
  const item=scenarios[key],a=document.createElement('div'),b=document.createElement('div');
  a.className='preview-msg preview-question';a.textContent=q;b.className='preview-msg';b.textContent=item?.answer||'当前仅演示年假、试用期、请假与考勤、报销、入职、权限和产品资料相关问题。';
  if(item?.source){let det=document.createElement('details'),sum=document.createElement('summary');sum.textContent=item.source;det.append(sum,item.excerpt);b.append(det)}
  msgs.append(a,b);b.scrollIntoView({block:'nearest'});
 }
 document.addEventListener('click',e=>{const v=e.target.closest('[data-chat-question]');if(v)ask(v.dataset.chatQuestion)});
 input.oninput=()=>send.disabled=!input.value.trim();
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(input.value.trim())}};
 form.onsubmit=e=>{e.preventDefault();ask(input.value.trim())};
 byId('chat-new').onclick=()=>reset(true);
 reset(true);
}
byId('employee-chat-view').hidden=false;
initStandaloneAssistant(byId('workspace'),{name:'访客'},'portal.html',null,true,'');
for(const id of ['employee-chat-view','employee-chat-title','chat-new'])byId(id).hidden=false;
