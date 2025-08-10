
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById('installBtn');
  if(btn){ btn.style.display='inline-block'; btn.onclick = async () => {
    if(deferredPrompt){ deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; btn.textContent='Instalado'; }
  };}
});

// Tabs
document.addEventListener('DOMContentLoaded', () => {
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('./sw.js'); }
  document.querySelectorAll('.tabs button').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach(x => x.classList.remove('active'));
      document.querySelectorAll('main .tab').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      document.getElementById(b.dataset.tab).classList.add('active');
    });
  });
  document.getElementById('darkToggle')?.addEventListener('change', (e)=>{
    document.documentElement.classList.toggle('light', !e.target.checked);
  });
  loadNews();
  loadPautas();
  loadVereadores();
  initAgent();
  document.getElementById('atualizarNoticias')?.addEventListener('click', () => loadNews(true));
});

async function loadJSON(path){ const res = await fetch(path, {cache:'no-store'}); return res.json(); }

// NEWS
async function loadNews(force=false){
  const container = document.getElementById('newsList');
  if(!container) return;
  container.innerHTML = '<p class="muted">Carregando...</p>';
  const data = await loadJSON('./data/news.json');
  const filtro = document.getElementById('cidadeFiltro');
  const items = (data.items || []).filter(x => {
    if(!filtro) return true;
    if(filtro.value==='todas') return true;
    return (x.city||x.source||'').includes(filtro.value);
  });
  const cards = items.slice(0,80).map(n => `
    <article class="card">
      <div class="row"><span class="tag">${n.city || n.source || ''}</span><span class="tag">${n.date || ''}</span></div>
      <h3>${n.title}</h3>
      <p class="muted small">${n.summary || ''}</p>
      <div class="actions"><a class="btn" target="_blank" href="${n.link}">Abrir fonte</a></div>
    </article>`).join('');
  container.innerHTML = cards || '<p class="muted">Sem notícias coletadas ainda.</p>';
  if(force){ try{ await collectNow(); setTimeout(loadNews, 1500);}catch(e){} }
}

// Pautas
async function loadPautas(){
  const container = document.getElementById('pautas');
  if(!container) return;
  const data = await loadJSON('./data/pautas.json');
  if(!data.proximas_sessoes?.length){ container.innerHTML = '<p class="muted">Sem pautas cadastradas.</p>'; return; }
  container.innerHTML = data.proximas_sessoes.map(p => `
    <article class="card">
      <div class="row"><span class="tag">${p.data || ''}</span><span class="tag">${p.autor || ''}</span></div>
      <h3>${p.titulo}</h3>
      <p class="small">${p.descricao || ''}</p>
      ${p.link ? `<div class="actions"><a class="btn" target="_blank" href="${p.link}">Ver documento</a></div>`:''}
    </article>`).join('');
}

// Vereadores
let vereadoresDB=null;
async function loadVereadores(){
  const wrap = document.getElementById('vereadores');
  if(!wrap) return;
  const data = await loadJSON('./data/vereadores.json');
  vereadoresDB = data;
  wrap.innerHTML = data.vereadores.map(v => {
    return `<article class="card">
      <h3>${v.nome}</h3>
      <div class="row"><span class="tag">${v.partido}</span><span class="tag">Natividade da Serra</span></div>
      <p class="small muted">${v.email ? 'Contato direto disponível' : 'Sem e-mail público: enviaremos para a Câmara com A/C do vereador.'}</p>
      <div class="actions"><button class="btn-primary" onclick="abrirContato('${v.nome.replace(/'/g, "\\'")}','${v.email || ''}')">Escrever</button></div>
    </article>`;
  }).join('');
}
function abrirContato(nome, email){
  const dlg = document.getElementById('contatoDialog');
  document.getElementById('destNome').textContent = nome;
  dlg.showModal();
  const form = document.getElementById('contatoForm');
  form.onsubmit = (e)=>{
    e.preventDefault();
    const fd = new FormData(form);
    const to = email || (vereadoresDB.meta?.contato_camara || '');
    const subject = encodeURIComponent(`[A/C ${nome}] ${fd.get('assunto')}`);
    const body = encodeURIComponent(`${fd.get('mensagem')}\n\n— ${fd.get('nome')}\n${fd.get('email')}`);
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${subject}&body=${body}`;
    document.getElementById('cancelar').click();
  };
  document.getElementById('cancelar').onclick = ()=> dlg.close();
}

// Mini Agent
let AGENT_KB = null;
async function initAgent(){
  AGENT_KB = await loadJSON('./data/agent_kb.json');
  renderChips();
  const form = document.getElementById('askForm');
  form?.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const q = new FormData(form).get('q')?.toString().trim();
    if(!q) return;
    addUser(q);
    form.reset();
    const ans = await answerAgent(q);
    addBot(ans.text, ans.suggestions||[]);
  });
}
function renderChips(){
  const common = [
    "Agendar consulta na UBS Central",
    "Remédios na Farmácia Básica",
    "Transporte para exames",
    "O que faz um vereador?",
    "Vereador pode criar lei?",
    "Como uma ideia vira lei?"
  ];
  const wrap = document.getElementById('chips');
  wrap.innerHTML = common.map(t => `<button>${t}</button>`).join('');
  wrap.querySelectorAll('button').forEach(b => b.onclick = ()=>{
    document.querySelector('#askForm input[name=q]').value = b.textContent;
  });
}
function addUser(text){
  const chat = document.getElementById('chat');
  chat.insertAdjacentHTML('beforeend', `<div class="msg user"><div>${escapeHtml(text)}</div></div>`);
  chat.scrollTop = chat.scrollHeight;
}
function addBot(text, suggestions=[]){
  const chat = document.getElementById('chat');
  chat.insertAdjacentHTML('beforeend', `<div class="msg bot">
    <img src="assets/avatar.png" alt=""><div>${text}${suggestions.length? `<div class="chips">`+suggestions.map(s=>`<button class="tiny">${s}</button>`).join('')+`</div>`:''}</div></div>`);
  chat.scrollTop = chat.scrollHeight;
  chat.querySelectorAll('.tiny').forEach(b=> b.onclick = ()=>{ document.querySelector('#askForm input[name=q]').value = b.textContent; });
}
function escapeHtml(s){ return s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;' }[m])); }

async function answerAgent(message){
  // If remote agent enabled, call it
  try{
    if(window.SENTINELA_ENV?.agent?.enabled && window.SENTINELA_ENV.agent.url){
      const r = await fetch(window.SENTINELA_ENV.agent.url, {
        method:'POST',
        headers:{'Content-Type':'application/json', ...(window.SENTINELA_ENV.agent.apiKey?{'Authorization':`Bearer ${window.SENTINELA_ENV.agent.apiKey}`}:{})},
        body: JSON.stringify({ message, city: 'Natividade da Serra'})
      });
      if(r.ok){
        const j = await r.json();
        if(j && j.text) return { text:j.text, suggestions:j.suggestions||[] };
      }
    }
  }catch(e){ console.warn('Remote agent fallback to local.', e); }

  // Local KB
  const msg = normalize(message);
  let best = null, bestScore = 0;
  for(const intent of AGENT_KB.intents){
    const score = scoreIntent(msg, intent);
    if(score > bestScore){ bestScore = score; best = intent; }
  }
  if(best && bestScore >= 0.35){
    const cs = (best.city_specific && best.city_specific['Natividade da Serra']) ? `<br><br><b>Natividade da Serra:</b> ${best.city_specific['Natividade da Serra']}` : '';
    return { text:`${best.answer}${cs}`, suggestions: best.suggestions || [] };
  }
  // fallback
  const fb = AGENT_KB.fallback[Math.floor(Math.random()*AGENT_KB.fallback.length)];
  return { text: fb, suggestions: ["Agendar consulta","Farmácia Básica","Transporte para exames"] };
}

// NLU helpers
function normalize(s){
  return s.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'') // remove acentos
    .replace(/[^a-z0-9\s]/g,' ')
    .replace(/\s+/g,' ').trim();
}
function scoreIntent(msg, intent){
  const tokens = new Set(msg.split(' '));
  let hits = 0, total = 0;
  const pats = (intent.patterns||[]).slice();
  // expand synonyms
  if(AGENT_KB && AGENT_KB.synonyms){
    for(const [key, syns] of Object.entries(AGENT_KB.synonyms)){
      if(pats.includes(key)) pats.push(...syns);
    }
  }
  for(const p of pats){
    const norm = normalize(p);
    const words = norm.split(' ');
    total += words.length;
    const hit = words.filter(w => tokens.has(w)).length;
    hits += Math.min(hit, words.length);
  }
  // token overlap score
  return total? (hits/total) : 0;
}

// Local news collect attempt (browser may block)
async function collectNow(){
  try{
    const res = await fetch('./scripts/local-collector.js');
    const code = await res.text();
    eval(code);
    return window.runLocalCollector?.();
  }catch(e){ console.log('collector not available', e); }
}
