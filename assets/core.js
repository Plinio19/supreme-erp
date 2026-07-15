// SupremeERP — Core JS (compartilhado entre todos os módulos)

// ── CONFIG ──
const CHAVE_CFG = 'supremeerp_config_v1';
const DEFAULTS_CFG = { owner: 'Plinio19', repo: 'supreme-erp', branch: 'main' };

function getConfig() {
  try { return { ...DEFAULTS_CFG, ...JSON.parse(localStorage.getItem(CHAVE_CFG)) }; }
  catch { return { ...DEFAULTS_CFG }; }
}

function setConfig(cfg) {
  localStorage.setItem(CHAVE_CFG, JSON.stringify(cfg));
}

function configurado() {
  const c = getConfig();
  return !!(c.owner && c.repo && c.token);
}

// ── GITHUB API ──
function ghHeaders() {
  const c = getConfig();
  return { 'Authorization': `token ${c.token}`, 'Content-Type': 'application/json', 'Accept': 'application/vnd.github.v3+json' };
}

function ghUrl(path) {
  const c = getConfig();
  return `https://api.github.com/repos/${c.owner}/${c.repo}/contents/${path}`;
}

function toB64(str) { return btoa(unescape(encodeURIComponent(str))); }
function fromB64(str) { return decodeURIComponent(escape(atob(str))); }

async function ghGet(path) {
  const res = await fetch(ghUrl(path), { headers: ghHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET ${path}: HTTP ${res.status}`);
  return res.json();
}

async function ghPut(path, content, sha, mensagem) {
  const c = getConfig();
  const body = { message: mensagem || `Atualização — ${new Date().toLocaleString('pt-BR')}`, content: toB64(content), branch: c.branch };
  if (sha) body.sha = sha;
  const res = await fetch(ghUrl(path), { method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body) });
  if (!res.ok) { const e = await res.json(); throw new Error(e.message || `HTTP ${res.status}`); }
  return res.json();
}

// ── DATA HELPERS ──
async function carregarDados(path) {
  const data = await ghGet(path);
  if (!data) return { lista: [], sha: null };
  return { lista: JSON.parse(fromB64(data.content.replace(/\n/g, ''))), sha: data.sha };
}

async function salvarDados(path, lista, sha, mensagem) {
  const res = await ghPut(path, JSON.stringify(lista, null, 2), sha, mensagem);
  return res.content.sha;
}

// ── LOCAL STORAGE ──
function salvarLocal(chave, dados) {
  localStorage.setItem(chave, JSON.stringify(dados));
}

function carregarLocal(chave) {
  try { return JSON.parse(localStorage.getItem(chave)); } catch { return null; }
}

// ── FILE UPLOAD ──
async function uploadArquivo(file, pasta) {
  const c = getConfig();
  const nome = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
  const path = `${pasta}/${nome}`;
  const b64 = await new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = e => res(e.target.result.split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  await ghPut(path, null, null, `Upload: ${file.name}`);
  const body = { message: `Upload: ${file.name}`, content: b64, branch: c.branch };
  const res2 = await fetch(ghUrl(path), { method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body) });
  if (!res2.ok) throw new Error('Falha no upload');
  return path;
}

function urlArquivo(path) {
  const c = getConfig();
  return `https://raw.githubusercontent.com/${c.owner}/${c.repo}/${c.branch}/${path}`;
}

// ── UTILS ──
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function esc(s) { return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function hl(texto, busca) {
  if (!busca || !texto) return esc(texto);
  return esc(texto).replace(new RegExp(`(${busca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark class="pesquisa-destaque">$1</mark>');
}

function formatarData(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

function formatarMoeda(v) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
}

function formatarCNPJ(v) {
  if (!v) return '';
  return v.replace(/\D/g, '').replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

function formatarTelefone(v) {
  if (!v) return '';
  const d = v.replace(/\D/g, '');
  return d.length === 11 ? d.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3') :
    d.length === 10 ? d.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3') : v;
}

// ── TOAST ──
function toast(msg, tipo = '') {
  const el = document.createElement('div');
  el.className = `toast ${tipo}`;
  el.textContent = msg;
  let c = document.getElementById('toasts');
  if (!c) { c = document.createElement('div'); c.id = 'toasts'; c.className = 'toast-container'; document.body.appendChild(c); }
  c.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.35s'; setTimeout(() => el.remove(), 350); }, 3200);
}

// ── SIDEBAR BUILDER ──
const MODULOS = [
  { id: 'dashboard',       label: 'Dashboard',          icone: '📊', href: '/index.html' },
  { grupo: 'Cadastros' },
  { id: 'clientes',        label: 'Clientes',           icone: '👥', href: '/clientes/' },
  { id: 'fornecedores',    label: 'Fornecedores',       icone: '🏭', href: '/fornecedores/' },
  { id: 'produtos',        label: 'Produtos',           icone: '📦', href: '/produtos/' },
  { grupo: 'Produção' },
  { id: 'engenharia',      label: 'Eng. de Produto',    icone: '⚙️', href: '/producao/engenharia.html' },
  { id: 'ordens',          label: 'Ordens de Produção', icone: '📋', href: '/producao/ordens.html' },
  { grupo: 'Operacional' },
  { id: 'financeiro',      label: 'Financeiro',         icone: '💰', href: '/financeiro/' },
  { id: 'transportadoras', label: 'Transportadoras',    icone: '🚚', href: '/transportadoras/' },
  { id: 'rh',              label: 'RH',                 icone: '👷', href: '/rh/' },
  { grupo: 'Análise' },
  { id: 'relatorios',      label: 'Relatórios',         icone: '📈', href: '/relatorios/' },
];

function _basePath() {
  const baseEl = document.querySelector('base');
  if (baseEl) return baseEl.href.replace(/\/$/, '');
  // GitHub Pages: URL é hostname/repo-name/...  → extrai /repo-name
  if (window.location.hostname.endsWith('.github.io')) {
    return '/' + window.location.pathname.split('/').filter(Boolean)[0];
  }
  return '';
}

function buildSidebar(moduloAtivo) {
  const root = _basePath();

  const navItems = MODULOS.map(m => {
    if (m.grupo) return `<div class="nav-grupo">${m.grupo}</div>`;
    return `
      <a class="nav-item ${m.id === moduloAtivo ? 'ativo' : ''}" href="${root}${m.href}">
        <span class="icone">${m.icone}</span>
        <span>${m.label}</span>
      </a>`;
  }).join('');

  return `
  <div class="sidebar" id="sidebar">
    <div class="sidebar-logo">
      <div class="nome">Supreme<span>ERP</span></div>
      <div class="versao">v1.0 — Beta</div>
    </div>
    <nav class="sidebar-nav">
      ${navItems}
    </nav>
    <div class="sidebar-footer">
      SupremeERP © 2026<br>
      <a href="#" onclick="abrirConfigGlobal()" style="color:rgba(255,255,255,0.4);text-decoration:none;">⚙️ Configurações</a>
    </div>
  </div>`;
}

// ── CONFIG MODAL GLOBAL ──
function abrirConfigGlobal() {
  let m = document.getElementById('modal-config-global');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal-config-global';
    m.className = 'overlay';
    m.innerHTML = `
      <div class="modal" style="max-width:440px;">
        <div class="modal-header">
          <h2>⚙️ Configurações GitHub</h2>
          <button class="btn-fechar" onclick="document.getElementById('modal-config-global').classList.remove('aberto')">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="form-campo"><label>Usuário GitHub</label><input id="gcfg-owner" type="text" /></div>
          <div class="form-campo"><label>Repositório</label><input id="gcfg-repo" type="text" /></div>
          <div class="form-campo"><label>Branch</label><input id="gcfg-branch" type="text" /></div>
          <div class="form-campo">
            <label>Token de Acesso</label>
            <input id="gcfg-token" type="password" placeholder="ghp_..." />
            <span class="hint">Gere em github.com/settings/tokens → marque <strong>repo</strong></span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
            <span id="gcfg-badge" style="font-size:0.78rem;color:var(--texto-leve);">—</span>
            <button class="btn btn-outline btn-sm" onclick="testarConfigGlobal()">Testar conexão</button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="document.getElementById('modal-config-global').classList.remove('aberto')">Cancelar</button>
          <button class="btn btn-success" onclick="salvarConfigGlobal()">✓ Salvar</button>
        </div>
      </div>`;
    document.body.appendChild(m);
  }
  const c = getConfig();
  document.getElementById('gcfg-owner').value  = c.owner || '';
  document.getElementById('gcfg-repo').value   = c.repo || '';
  document.getElementById('gcfg-branch').value = c.branch || 'main';
  document.getElementById('gcfg-token').value  = c.token || '';
  m.classList.add('aberto');
  m.onclick = e => { if (e.target === m) m.classList.remove('aberto'); };
}

async function testarConfigGlobal() {
  const owner = document.getElementById('gcfg-owner').value.trim();
  const repo  = document.getElementById('gcfg-repo').value.trim();
  const token = document.getElementById('gcfg-token').value.trim();
  const badge = document.getElementById('gcfg-badge');
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: { Authorization: `token ${token}` } });
    if (res.ok) { badge.textContent = '✓ Conectado'; badge.style.color = 'var(--verde)'; toast('GitHub conectado!', 'sucesso'); }
    else { badge.textContent = '✗ Não encontrado'; badge.style.color = 'var(--vermelho)'; toast('Repositório não encontrado.', 'erro'); }
  } catch { toast('Erro de rede.', 'erro'); }
}

function salvarConfigGlobal() {
  const c = {
    owner:  document.getElementById('gcfg-owner').value.trim(),
    repo:   document.getElementById('gcfg-repo').value.trim(),
    branch: document.getElementById('gcfg-branch').value.trim() || 'main',
    token:  document.getElementById('gcfg-token').value.trim(),
  };
  if (!c.owner || !c.repo || !c.token) { toast('Preencha todos os campos.', 'erro'); return; }
  setConfig(c);
  document.getElementById('modal-config-global').classList.remove('aberto');
  toast('Configuração salva! Recarregando...', 'sucesso');
  setTimeout(() => location.reload(), 1200);
}

// ── SYNC STATUS ──
function setSyncStatus(cor, texto) {
  const dot  = document.getElementById('sync-dot');
  const span = document.getElementById('sync-texto');
  if (dot)  dot.className  = `sync-dot${cor !== 'verde' ? ' ' + cor : ''}`;
  if (span) span.textContent = texto;
}
