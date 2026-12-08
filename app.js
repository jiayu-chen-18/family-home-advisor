const $=s=>document.querySelector(s);const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults=()=>({who:'不同住的家人',story:'媽媽說上週晚上起來喝水時跌倒。我不住附近，想先了解夜間照明與動線，也希望減輕家人洗碗、拖地的負擔。',priority:'夜間照明與動線',other:['洗碗久站吃力','掃拖地板費力'],otherEnabled:false,otherText:'',habits:['夜間會起身喝水','希望保留原本生活習慣'],needs:'',keep:'媽媽喜歡煮飯，家人希望繼續自己打理生活。',operation:'習慣實體按鍵',parent:'願意先共同通話',area:'台中市',budget:'尚未決定，希望分階段',timing:'希望先與顧問討論',participate:'平日晚間可三方通話',name:'雅婷',contact:'示例聯絡人（不填真實電話）',contactTime:'平日 18:00–20:00',method:'先電話討論',consent:false});
let started=false,selectedAudience='',d=defaults(),role='family',step=0,submitted=false,claimed=false,parentConfirmed=false,sharing=false,appointment=null,note='',advisorTab='summary',followup='先與家人確認夜間動線與改善意願',error='',noteSaved=false;const steps=['生活困擾','家人的習慣','協作與預算','填寫完成'];
const STAFF_ACCOUNTS = {
  advisorlin: { password: 'lin1234', name: '居家顧問 林顧問', role: '居家顧問' },
  advisorwang: { password: 'wang1234', name: '居家顧問 王顧問', role: '居家顧問' },
  admin: { password: 'admin1234', name: '系統管理員', role: '系統管理員' },
};
let staffUser = null, loginError = '', claimedBy = '';
function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',3500)}
function radio(name,values){return `<div class="choices">${values.map(v=>`<label class="choice"><input type="radio" name="${name}" value="${esc(v)}" ${d[name]===v?'checked':''}><span>${esc(v)}</span></label>`).join('')}</div>`}
function select(name,label,values){return `<label class="label" for="${name}">${label}</label><select id="${name}" name="${name}">${values.map(v=>`<option ${d[name]===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`}
function text(name,label){return `<label class="label" for="${name}">${label}</label><input type="text" id="${name}" name="${name}" value="${esc(d[name])}">`}
function title(k,h,p){return `<div class="intro"><div><div class="eyebrow">${k}</div><h1>${h}</h1><p class="muted">${p}</p></div><span class="badge">雅婷一家 · 情境示範</span></div>`}
function sidebar(){return `<nav class="form-progress" aria-label="填寫進度"><ol class="steps">${steps.map((s,i)=>`<li class="${i===step?'current':i<step?'done':''}" ${i===step?'aria-current="step"':''}><span>${i<step?'✓':i+1}</span>${s}</li>`).join('')}</ol></nav>`}
function formScreen(){let body='';if(step===0)body=`<h2>您最想先協助哪一件事？</h2><p class="muted">說說生活中的不方便，不必先選家電。</p><div class="inline"><span class="badge">為${esc(d.who)}規劃</span></div><fieldset><legend>最近發生了什麼事？</legend><textarea name="story" aria-label="最近發生的事情">${esc(d.story)}</textarea></fieldset><fieldset><legend>最優先改善的需求</legend>${radio('priority',['夜間照明與動線','減輕家事負擔','家電操作困難','想請顧問協助釐清'])}</fieldset><fieldset><legend>還想了解哪些改善？</legend><p class="hint">可複選</p><div class="choices">${['洗碗久站吃力','掃拖地板費力','洗衣晾衣不方便','設備維護沒人協助'].map(v=>`<label class="choice"><input type="checkbox" name="other" value="${v}" ${d.other.includes(v)?'checked':''}>${v}</label>`).join('')}</div><label class="choice section-gap"><input type="checkbox" name="otherEnabled" ${d.otherEnabled?'checked':''} aria-controls="other-field" aria-expanded="${d.otherEnabled}">其他</label><div id="other-field" ${d.otherEnabled?'':'hidden'}><label class="label section-gap" for="otherText">請描述其他想改善的事</label><textarea id="otherText" name="otherText" placeholder="例如：家裡太潮濕，搬水箱倒水很吃力。">${esc(d.otherText)}</textarea></div></fieldset>`;
if(step===1)body=`<h2>${d.who==='自己'?'有哪些習慣或需求，需要我們留意？':'家人有哪些習慣或需求，需要我們留意？'}</h2><p class="muted">讓顧問了解日常習慣，規劃更適合的使用方式。</p><fieldset><legend>生活中需要留意的情況</legend><p class="hint">可複選</p><div class="choices">${['夜間會起身喝水','作息固定，不希望被打擾','對聲音或強光較敏感','希望減少彎腰、抬手或搬重物','偏好清楚的大字與簡單步驟','希望保留原本生活習慣'].map(v=>`<label class="choice"><input type="checkbox" name="habits" value="${v}" ${d.habits.includes(v)?'checked':''}>${v}</label>`).join('')}</div></fieldset><fieldset><legend>平常操作設備的習慣</legend>${radio('operation',['習慣實體按鍵','可使用手機 App','想嘗試語音操作','不清楚，請顧問確認'])}</fieldset><fieldset><label class="label" for="keep">有哪些習慣想保留？</label><textarea id="keep" name="keep" placeholder="例如：喜歡自己煮飯；午休時不希望機器運轉。">${esc(d.keep)}</textarea></fieldset><fieldset><label class="label" for="needs">其他需求或注意事項（選填）</label><textarea id="needs" name="needs" placeholder="例如：家中有寵物、希望保留現有設備，或希望到府時說台語。">${esc(d.needs)}</textarea></fieldset>`;
if(step===2)body=`<h2>一起安排可行的下一步</h2><p class="muted">先留下協作方式，完整地址等到確認到府時再提供。</p><div class="row"><fieldset>${text('area','家人所在縣市')}</fieldset><fieldset>${select('budget','預計預算',['尚未決定，希望分階段','1 萬元以下','1 萬～未滿 3 萬元','3 萬～未滿 5 萬元','5 萬元以上'])}</fieldset></div><fieldset>${select('participate','您方便怎麼參與？',['平日晚間可三方通話','週末可視訊參與','希望先由顧問與我討論'])}</fieldset><fieldset>${select('timing','希望何時開始諮詢？',['希望先與顧問討論','越快越好','3 天內','1 週內','2 週內'])}</fieldset>${d.who==='自己'?'':`<fieldset><legend>家人知道這次諮詢嗎？</legend>${radio('parent',['願意先共同通話','知道，但還沒決定','還沒有討論'])}</fieldset>`}<fieldset>${radio('method',['先電話討論','先保留需求，暫不聯絡'])}</fieldset><div class="row"><fieldset>${text('name','您的稱呼（示例）')}</fieldset><fieldset>${text('contactTime','方便聯絡時段')}</fieldset></div><p class="hint">提案原型不收集真實電話，也不會發送通知。正式服務會在此確認聯絡方式與資料用途。</p><label class="choice section-gap"><input type="checkbox" name="consent" ${d.consent?'checked':''}><span>我已確認需求處理方式，並同意依我選擇的方式模擬處理這份需求。</span></label><p class="hint">期望時間供顧問安排參考，實際聯絡與到府時間另行確認。</p>`;
return `<div class="family-grid">${sidebar()}<section class="panel"><div class="form-head"><strong>生活需求健檢</strong><span>步驟 ${step+1} / 4</span></div><div class="meter"><i style="width:${(step+1)*25}%"></i></div><form id="intake"><div class="panel-body">${body}<p class="error" role="alert">${esc(error)}</p></div><div class="actions">${step===0?'<button type="button" data-home>更換規劃對象</button>':'<button type="button" data-action="back">上一步</button>'}<button type="submit" class="primary">${step===2?(d.method==='先電話討論'?'完成填寫並送出':'完成並保留需求'):'下一步'}</button></div></form></section></div>`}
function allConcerns(){return [...d.other,...(d.otherEnabled&&d.otherText.trim()?['其他：'+d.otherText.trim()]:[])].join('、')||'暫無'}
function summaryRow(label,value,idx){return `<div class="summary-item"><div><small>${label}</small><p>${esc(value)}</p></div>${idx===undefined?'':`<button class="quiet" type="button" data-edit="${idx}">修改</button>`}</div>`}
const serviceStages = [
  '需求已收到',
  '顧問已接手',
  '需求已確認，待安排',
  '到府時間已確認',
];

function serviceStageIndex() {
  if (appointment) return 3;
  if (parentConfirmed) return 2;
  return claimed ? 1 : 0;
}

function status() {
  return serviceStages[serviceStageIndex()];
}

function serviceProgress() {
  const current = serviceStageIndex();
  const messages = [
    '需求已交給示範工作台，等待顧問接手。',
    '顧問會依您填寫的時段聯絡，一起確認需求與評估意願。',
    '顧問會再協調到府時間與評估範圍。',
    '顧問已完成示範安排。',
  ];
  const canShareVisit = appointment && (d.who === '自己' || sharing);
  const details = canShareVisit ? `
    <dl class="visit-details">
      <div><dt>到府日期與時間</dt><dd><time datetime="${esc(appointment.date)}">${esc(appointment.date.replace('T', ' '))}</time></dd></div>
      <div><dt>負責顧問</dt><dd>${esc(claimedBy)}</dd></div>
      <div><dt>評估範圍</dt><dd>${esc(appointment.type)}</dd></div>
    </dl>` : '';
  const stages = serviceStages.map((label, index) => {
    const done = index < current;
    const active = index === current;
    return `<li class="${done ? 'done' : active ? 'current' : ''}" ${active ? 'aria-current="step"' : ''}>
      <span class="stage-number" aria-hidden="true">${done ? '✓' : index + 1}</span>
      <span>${label}<small>${active ? '目前進度' : done ? '已完成' : '待處理'}</small></span>
    </li>`;
  }).join('');
  return `<div class="service-progress">
    <p class="case-id">案件 HOME-001</p>
    <p class="muted">${messages[current]}</p>
    <ol class="service-stages" aria-label="服務進度">${stages}</ol>
    ${appointment && !canShareVisit ? '<p class="notice">經實際使用者同意分享後，這裡會顯示到府時間與評估範圍。</p>' : ''}
    ${details}
  </div>`;
}

function progress() {
  const noContact = d.method !== '先電話討論';
  return `<div class="family-grid">${sidebar()}<section class="panel">
    <div class="form-head"><strong>生活需求健檢</strong><span>步驟 4 / 4</span></div>
    <div class="meter"><i style="width:100%"></i></div>
    <div class="completion service-completion">
      <h2>${noContact ? '需求已保留' : '我的服務進度'}</h2>
      ${noContact
        ? '<p class="muted">您選擇暫不聯絡。可以透過「修改填答」改為申請顧問諮詢。</p>'
        : serviceProgress()}
      <p class="meta">此為提案原型，僅在同一個頁面模擬服務交接。重新整理會還原資料。</p>
    </div>
    <div class="actions"><button data-home>回到首頁</button><button data-action="edit">修改填答</button></div>
  </section></div>`;
}
function advisorLogin() {
  return `<div class="login-layout">
    <div class="login-copy">
      <div class="eyebrow">CONSULTANT PORTAL</div>
      <h1>把每一次服務，<br><em>都變成長期的信任。</em></h1>
      <p class="muted">管理客戶需求、初談確認與到府評估安排，讓顧問服務從一次諮詢延伸到長期陪伴。</p>
      <div class="login-benefit"><span>✦</span> 一站式居家需求與服務管理</div>
    </div>
    <form id="advisorLogin" class="panel login-card">
      <div class="login-symbol">家</div>
      <div class="eyebrow">WELCOME BACK</div>
      <h2>顧問工作台登入</h2>
      <p class="muted">請輸入帳號密碼進入管理介面。</p>
      <label class="label" for="loginUser">帳號</label>
      <input type="text" id="loginUser" name="username" required autocomplete="username" value="">
      <label class="label" for="loginPass">密碼</label>
      <input type="password" id="loginPass" name="password" required autocomplete="current-password" value="">
      <button type="submit" class="primary full-btn">登入工作台 ↗</button>
      <p class="error" role="alert">${esc(loginError)}</p>
      <div class="demo-credentials">
        <strong>示範登入（到時候會刪掉）</strong>
        <span>顧問：advisorlin / lin1234</span>
        <span>顧問：advisorwang / wang1234</span>
        <span>管理員：admin / admin1234</span>
      </div>
    </form>
  </div>`;
}

function advisorHeader() {
  return `<div class="workspace-heading">
    <h1>顧問工作台</h1>
    <div class="user-bar">
      <div class="user-chip">
        <span class="user-avatar">顧</span>
        <span><strong>${esc(staffUser.name)}</strong><small>${esc(staffUser.role)}</small></span>
      </div>
      <button type="button" data-action="logout">登出</button>
    </div>
  </div>`;
}
function advisor() {
  if (!staffUser) return advisorLogin();
  if (!submitted || d.method !== '先電話討論') {
    return `${advisorHeader()}<section class="panel empty"><span class="badge">尚無待處理案件</span><h2>等候第一份生活需求</h2><p class="muted">從客戶端送出示例問卷，即可查看同一筆需求如何交接。</p><button class="primary" data-switch="family">前往客戶端</button></section>`;
  }
  return `${advisorHeader()}<div class="advisor-grid"><aside class="panel case-list"><h3>我的需求案件</h3><span class="meta">1 筆 · ${claimed ? '由我追蹤' : '待認領'}</span><button class="case-button" data-action="case"><span class="case-top"><span class="badge red">${status()}</span><span class="case-id">HOME-001</span></span><strong style="margin-top:10px">${esc(d.name)}一家</strong><small>${esc(d.area)} · ${esc(d.priority)}</small></button></aside><section class="panel"><div class="panel-body" style="padding-bottom:12px"><div class="inline" style="justify-content:space-between"><div><span class="meta"><span class="case-id">HOME-001</span> · ${claimed ? '${esc(claimedBy)}負責' : '待分派'}</span><h2>${esc(d.name)}的需求案件</h2></div><span class="badge ${appointment ? 'green' : 'red'}">${status()}</span></div><div class="facts"><div class="fact"><small>主要使用者</small><strong>${esc(d.who === '自己' ? '本人' : d.who)}</strong></div><div class="fact"><small>主要聯絡人</small><strong>${esc(d.name)}</strong></div><div class="fact"><small>偏好聯絡時段</small><strong>${esc(d.contactTime)}</strong></div></div>${!claimed ? '<button class="primary" data-action="claim">認領案件</button>' : ''}</div><div class="tabs" role="tablist" aria-label="案件內容">${[['summary', '需求摘要'], ['conversation', '初談確認'], ['arrange', '服務安排']].map(([key, label]) => `<button role="tab" aria-selected="${advisorTab === key}" data-tab="${key}" class="${advisorTab === key ? 'active' : ''}">${label}</button>`).join('')}</div><div class="panel-body">${advisorContent()}</div></section></div>`;
}
function advisorContent(){if(advisorTab==='summary')return `<div class="needs-header"><h3>客戶提供的資訊</h3><span class="badge ${parentConfirmed?'green':''}">${parentConfirmed?'已完成初談確認':'待初談確認'}</span></div><section class="priority-section" aria-labelledby="priority-title"><span class="need-label">優先改善</span><h2 id="priority-title">${esc(d.priority)}</h2><p class="customer-words">${esc(d.story)}</p></section><section class="need-section"><h3>其他困擾</h3>${d.other.length?`<div class="need-tags">${d.other.map(x=>`<span class="need-tag">${esc(x)}</span>`).join('')}</div>`:''}${d.otherEnabled&&d.otherText.trim()?`<p class="other-detail"><span>其他</span>${esc(d.otherText)}</p>`:''}${!d.other.length&&!(d.otherEnabled&&d.otherText.trim())?'<p class="muted">未填寫其他困擾</p>':''}</section><section class="need-section"><h3>使用習慣與注意事項</h3><dl class="need-details"><div><dt>生活習慣</dt><dd>${esc(d.habits.join('、')||'未選擇')}</dd></div><div><dt>想保留的習慣</dt><dd>${esc(d.keep||'未填寫')}</dd></div><div><dt>操作偏好</dt><dd>${esc(d.operation)}</dd></div><div><dt>其他注意事項</dt><dd>${esc(d.needs||'未填寫')}</dd></div></dl></section><section class="need-section"><h3>聯絡與安排</h3><dl class="arrange-details"><div><dt>服務地區</dt><dd>${esc(d.area)}</dd></div><div><dt>預算</dt><dd>${esc(d.budget)}</dd></div><div><dt>期望開始諮詢</dt><dd>${esc(d.timing)}</dd></div><div><dt>方便聯絡時段</dt><dd>${esc(d.contactTime)}</dd></div><div><dt>參與方式</dt><dd>${esc(d.participate)}</dd></div><div><dt>${d.who==='自己'?'提出方式':'家人知情情況（客戶填答）'}</dt><dd>${esc(d.who==='自己'?'本人提出需求':d.parent)}</dd></div></dl></section><div class="summary-footer"><button class="primary" data-tab="conversation">${noteSaved?'查看初談紀錄':'開始初談確認'}</button></div>`;
if(advisorTab==='conversation')return `<h3>先聽家人本人的想法</h3><p class="muted">客戶填答：${esc(d.parent)}。以下由顧問在通話後記錄。</p><form id="conversation"><label class="choice"><input type="checkbox" name="parentConfirmed" ${parentConfirmed?'checked':''} ${!claimed?'disabled':''}><span><strong>已向家人本人確認願意參與</strong><small>示例中代表願意接受居家需求評估，非同意購買。</small></span></label><label class="choice section-gap"><input type="checkbox" name="sharing" ${sharing?'checked':''} ${!claimed?'disabled':''}><span><strong>實際使用者同意向主要聯絡人分享需求及安排摘要</strong><small>內部筆記不直接對客戶公開。</small></span></label><fieldset><label class="label" for="note">初談紀錄 · 顧問內部使用</label><textarea id="note" name="note" placeholder="例如：家人願意先評估照明，媽媽想保留做菜；掃拖設備暫時不急。" ${!claimed?'disabled':''}>${esc(note)}</textarea></fieldset><fieldset><label class="label" for="followup">下一步待辦</label><input id="followup" type="text" name="followup" value="${esc(followup)}" ${!claimed?'disabled':''}></fieldset><p class="hint">${!claimed?'請先認領案件，再記錄初談結果。':'此處的勾選只用於原型示範，不是實際取得同意。'}</p><button class="primary" type="submit" ${!claimed?'disabled':''}>儲存初談結果</button></form>`;
return `<h3>安排到府評估</h3><p class="muted">先確認參與意願，再確認人員、時間與服務範圍。</p>${!parentConfirmed?'<div class="notice">尚未向家人確認意願，暫不能安排到府。</div><button data-tab="conversation">返回初談確認</button>':`<form id="arrange"><fieldset><label class="label" for="visitType">評估範圍</label><select name="visitType" id="visitType">${['照明動線與家事需求評估', '照明與夜間取水動線評估', '廚房與清潔設備可行性評估'].map(type => `<option${appointment?.type === type ? ' selected' : ''}>${type}</option>`).join('')}</select></fieldset><fieldset><label class="label" for="visitDate">已協調的日期與時間</label><input type="datetime-local" name="visitDate" id="visitDate" required value="${appointment?esc(appointment.date):''}"></fieldset><div class="row"><div class="notice">到府人員<br><strong>${esc(claimedBy || staffUser.name)}</strong><br>技術勘查另依需求確認</div><div class="notice">本次服務<br><strong>需求訪談及環境初評</strong><br>不含施工或商品訂購</div></div><label class="choice"><input type="checkbox" name="confirmed" required><span>已與家人確認到訪時間、評估範圍，以及費用／取消條件（示例）</span></label><p class="hint">本原型不設定實際費率，不產生付款或真實預約。</p><p class="error" role="alert">${esc(error)}</p><button type="submit" class="primary">${appointment?'更新示例安排':'確認示例安排'}</button></form>`}`}
function render(){document.querySelectorAll('[data-role]').forEach(b=>b.classList.toggle('active',b.dataset.role===role));$('#count').textContent=submitted&&d.method==='先電話討論'?'1':'0';if(role==='family'&&!started){$('#app').innerHTML=homeScreen();bindHome();return;}$('#app').innerHTML=`<main class="shell">${role==='family'?`${title('FAMILY CONSULTATION',submitted?'謝謝您，讓我們一起照顧生活':'替家人，把生活照顧得更順手','從一份生活需求開始，與家人一起決定適合的改善。')}${submitted?progress():formScreen()}`:advisor()}</main>`;adaptAudience();bind();document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>{capture();started=false;render()})}
function capture(){const f=$('#intake');if(!f)return;f.querySelectorAll('input,textarea,select').forEach(e=>{if(e.name==='other'||e.name==='habits')return;if(e.type==='checkbox')d[e.name]=e.checked;else if(e.type!=='radio'||e.checked)d[e.name]=e.value});if(step===0)d.other=[...f.querySelectorAll('[name=other]:checked')].map(e=>e.value);if(step===1)d.habits=[...f.querySelectorAll('[name=habits]:checked')].map(e=>e.value)}
function switchRole(r){capture();role=r;error='';render();window.scrollTo(0,0)}
function bind(){document.querySelectorAll('[data-switch]').forEach(b=>b.onclick=()=>switchRole(b.dataset.switch));document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{advisorTab=b.dataset.tab;error='';render()});document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{capture();step=Number(b.dataset.edit);render()});document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='back'){capture();step=Math.max(0,step-1)}if(a==='claim'){claimed=true;claimedBy=staffUser.name;toast(`已由${claimedBy}接手，尚未聯絡任何人。`)}if(a==='edit'){submitted=false;claimed=false;parentConfirmed=false;sharing=false;appointment=null;note='';noteSaved=false;step=0;toast('回到需求草稿，後續安排已重設。')}if(a==='case')advisorTab='summary';if(a==='logout'){staffUser=null;loginError='';toast('已安全登出顧問工作台。');}error='';render()});const toggle=$('[name=otherEnabled]');if(toggle)toggle.onchange=()=>{d.otherEnabled=toggle.checked;$('#other-field').hidden=!toggle.checked;toggle.setAttribute('aria-expanded',String(toggle.checked))};const f=$('#intake');if(f)f.onsubmit=e=>{e.preventDefault();capture();error='';if(step===0&&d.otherEnabled&&!d.otherText.trim())error='請輸入其他想改善的事，或取消勾選「其他」。';if(step===0&&!d.story.trim())error='請簡單描述生活困擾，或填寫「想請顧問協助釐清」。';if(step===2&&(!d.name.trim()||!d.area.trim()))error='請填寫稱呼與服務縣市。';if(step===2&&!d.consent)error='請先確認示例需求的處理方式。';if(!error){if(step<2)step++;else {submitted=true;step=3}}render();window.scrollTo(0,0)};const c=$('#conversation');if(c)c.onsubmit=e=>{e.preventDefault();const f=new FormData(c);parentConfirmed=f.has('parentConfirmed');sharing=d.who==='自己'||f.has('sharing');note=f.get('note')||'';followup=f.get('followup')||'';noteSaved=true;if(!parentConfirmed)appointment=null;toast('已儲存初談結果。');render()};const a=$('#arrange');if(a)a.onsubmit=e=>{e.preventDefault();const f=new FormData(a);if(!parentConfirmed||!claimed)return;const date=f.get('visitDate');if(new Date(date)<=new Date()){error='請選擇未來的日期與時間。';render();return}appointment={date,type:f.get('visitType')};error='';toast('示例安排已確認，可切換客戶端查看進度。');render()};
const l = $('#advisorLogin');
if (l) l.onsubmit = e => {
  e.preventDefault();
  const fd = new FormData(l);
  const u = String(fd.get('username') || '').trim();
  const p = String(fd.get('password') || '');
  const acc = STAFF_ACCOUNTS[u];
  if (!acc || acc.password !== p) {
    loginError = '帳號或密碼錯誤。';
    render();
    return;
  }
  staffUser = { username: u, name: acc.name, role: acc.role };
  loginError = '';
  toast(`歡迎回來，${staffUser.name}`);
  render();
};
}
function homeScreen(){return `<main class="shell home-shell"><div class="home-heading"><div class="eyebrow">生活規劃顧問</div><h1>今天，想為誰規劃生活？</h1><p>從您在意的人開始，一起找到讓日常更輕鬆的方法。</p></div><div class="audience-grid">${[['自己','01','為自己','改善家事負擔，讓家更符合自己的生活習慣。','從我的日常開始'],['同住家人','02','為同住家人','一起整理家人的需求，找到大家都用得順手的安排。','一起規劃我們的家'],['不同住的家人','03','為不同住的家人','無法常常到場，也能由顧問協助了解、安排與教學。','讓關心有人協助落實']].map(([v,n,t,p,l])=>`<button type="button" class="audience-card ${selectedAudience===v?'selected':''}" data-audience="${v}" aria-pressed="${selectedAudience===v}"><span class="audience-num">${n}</span><h2>${t}</h2><p>${p}</p><span class="audience-caption">${l}</span><span class="selection-check">${selectedAudience===v?'已選擇':'選擇此對象'}</span></button>`).join('')}</div><div class="home-bottom"><div><strong>先了解生活，再討論設備。</strong><p class="muted">填寫需求 · 顧問初談 · 共同確認下一步</p></div><div class="home-actions">${submitted ? `<button type="button" id="viewProgress">${d.method === '先電話討論' ? '查看服務進度' : '查看保留的需求'}</button>` : ''}<button class="primary" id="begin" ${selectedAudience?'':'disabled'}>${started?'繼續填寫需求':'開始生活需求健檢'}</button></div></div><div class="home-note">不需要先決定購買。為家人提出需求時，顧問會再與實際使用者確認意願。</div></main>`}
function bindHome(){
const viewProgress = $('#viewProgress');
if (viewProgress) viewProgress.onclick = () => {
  selectedAudience = d.who;
  started = true;
  render();
  window.scrollTo(0, 0);
};
document.querySelectorAll('[data-audience]').forEach(b=>b.onclick=()=>{selectedAudience=b.dataset.audience;render()});$('#begin').onclick=()=>{if(!selectedAudience)return;if(d.who!==selectedAudience){d=defaults();d.who=selectedAudience;if(selectedAudience!=='不同住的家人'){d.story='';d.keep='';d.other=[];d.habits=[];d.needs='';d.name='示例使用者';d.priority='想請顧問協助釐清';d.parent=selectedAudience==='自己'?'本人提出需求':'知道，但還沒決定'}submitted=false;claimed=false;parentConfirmed=false;sharing=false;appointment=null;note='';step=0;}started=true;render();window.scrollTo(0,0)}}
function adaptAudience(){if(d.who==='不同住的家人')return;const root=$('#app');const isSelf=d.who==='自己';const walker=document.createTreeWalker(root,4);const texts=[];while(walker.nextNode())texts.push(walker.currentNode);for(const n of texts){if(['TEXTAREA','OPTION'].includes(n.parentElement?.tagName))continue;let t=n.nodeValue;t=t.replaceAll('雅婷一家 · 情境示範',isSelf?'為自己規劃 · 情境示範':'同住家人 · 情境示範').replaceAll('家人',isSelf?'您':'家人').replaceAll('子女',isSelf?'本人':'提出需求者').replaceAll('三方通話',isSelf?'電話討論':'共同通話');n.nodeValue=t;}if(isSelf){const f=root.querySelector('[name="parent"]')?.closest('fieldset');if(f)f.hidden=true;const sh=root.querySelector('[name="sharing"]')?.closest('label');if(sh)sh.hidden=true;}}
document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>switchRole(b.dataset.role));$('#reset').onclick=()=>{started=false;selectedAudience='';d=defaults();role='family';step=0;submitted=false;claimed=false;parentConfirmed=false;sharing=false;appointment=null;note='';advisorTab='summary';error='';followup='先與家人確認夜間動線與改善意願';render();toast('已還原雅婷一家的示例。')};$('.brand').onclick=e=>{e.preventDefault();capture();started=false;role='family';render()};render();
if(document.modelContext?.registerTool){try{Promise.resolve(document.modelContext.registerTool({name:'view_consultation_role',description:'Switch between family questionnaire and advisor workspace in this local demonstration; does not submit or contact anyone.',inputSchema:{type:'object',properties:{role:{type:'string',enum:['family','advisor']}},required:['role'],additionalProperties:false},annotations:{readOnlyHint:false},execute(input){if(!input||!['family','advisor'].includes(input.role)||Object.keys(input).some(k=>k!=='role'))throw new Error('Invalid role');switchRole(input.role);return {role,submitted,demonstration:true}}})).catch(()=>{});}catch(e){}}
