/**
 * Script do relatório gerencial — Projeto CTE | Mercado Livre
 * Extraído de relatorio_gerencial_projeto_cte_ml.html
 * Uso: este script roda dentro do HTML; os dados embutidos (RAW_EMBEDDED) estão no próprio HTML.
 */

// --- Configuração ---
const DADOS_CSV_URL = '/dados.csv';
const PLANILHA_URL = 'https://docs.google.com/spreadsheets/d/1YjeRLf5d7V3wBRolI3yhq6fY34F0l-DXJnkipz4gFKM/export?format=csv&gid=0';
// RAW_EMBEDDED: ver relatorio_gerencial_projeto_cte_ml.html (const RAW_EMBEDDED = `...`) para o TSV completo.

const isErrorVal = (s) => !s || /^#(DIV\/0!|N\/A)$/i.test(String(s || '').trim());

function parseCSVLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if ((c === ',' || c === '\t') && !inQuotes) { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

function parsePlanilha(text) {
  const raw = String(text || '').replace(/^\uFEFF/, '').trim();
  const lines = raw.split(/\r?\n/).filter(l => l.length > 0);
  if (lines.length === 0) return [];
  const isTSV = lines[0].indexOf('\t') >= 0 && lines[0].split('\t').length > 3;
  const headers = isTSV ? lines[0].split('\t').map(c => (c || '').trim()) : parseCSVLine(lines[0]);
  const acaoColIndex = headers.findIndex(h => {
    const k = (String(h || '').trim().toLowerCase());
    return k === 'ação' || k === 'acao';
  });
  const norm = (k) => (String(k || '').trim().toUpperCase().replace(/\s/g, '_'));
  return lines.slice(1).map(line => {
    const cells = isTSV ? line.split('\t').map(c => (c || '').trim()) : parseCSVLine(line);
    const o = {};
    headers.forEach((h, i) => {
      const key = (h || '').trim() || ('col' + i);
      const val = (cells[i] ?? '').trim();
      o[key] = val;
      const n = norm(h);
      if (n === 'NAME' || n === 'CARRIER') o.NAME = val;
      else if (n === 'SVC_DESABILITADO') o.SVC_DESABILITADO = val;
      else if (n === 'UF') o.UF = val;
      else if (n === 'RESPONSAVEL' || (n && n.replace(/Á/g,'A') === 'RESPONSAVEL')) o.RESPONSAVEL = val;
      else if (n === 'SAVING_DESABILITADO') o.SAVING_DESABILITADO = val;
      else if (n === 'CNPJ') o.CNPJ = val;
      else if (n === 'IE') o.IE = val;
    });
    o._acaoByHeader = (acaoColIndex >= 0 && cells[acaoColIndex] !== undefined) ? (cells[acaoColIndex] ?? '').trim() : '';
    if (o._acaoByHeader && isErrorVal(o._acaoByHeader)) o._acaoByHeader = '';
    return o;
  });
}

function parseSaving(str) {
  if (str === undefined || str === null || String(str).trim() === '') return 0;
  const s = String(str).replace(/\s/g, '').replace('R$', '').trim();
  if (!s) return 0;
  const n = s.replace(/\./g, '').replace(',', '.');
  const v = parseFloat(n);
  return isNaN(v) ? 0 : v;
}

function formatSaving(num) {
  if (num === 0) return '—';
  return 'R$ ' + num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function validDoc(v) {
  const s = (v || '').toUpperCase().trim();
  return s !== '' && s !== 'N/D' && !s.startsWith('#');
}

function previsao(cnpj, ie) {
  return (validDoc(cnpj) && validDoc(ie)) ? 'W9' : 'W10';
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

// getCell(r, ['NAME', 'CARRIER', ...])
function getCell(r, keys) {
  for (const k of keys) {
    const v = r[k];
    if (v !== undefined && v !== null) return String(v).trim();
  }
  return '';
}

// render(rows) — preenche análise, quadros, gráficos (Carriers por SVC, SVC por responsável), tabela de carriers
function render(rows) {
  const byCarrier = {};
  rows.forEach(r => {
    const name = (getCell(r, ['NAME', 'Name', 'CARRIER', 'Carrier']) || (r.NAME || r.CARRIER || '')).trim();
    if (!name) return;
    const svcDesabVal = getCell(r, ['SVC_DESABILITADO', 'Svc_Desabilitado', 'SVC DESABILITADO']) || (r.SVC_DESABILITADO ?? '');
    const svcDesab = parseInt(svcDesabVal, 10) || 0;
    if (svcDesab === 0) return;
    const ufRaw = getCell(r, ['UF', 'Uf', 'uf']) || (r.UF || '');
    const uf = (ufRaw || '').replace('BR-', '').trim() || '—';
    let acaoDestaLinha = (r._acaoByHeader || getCell(r, ['Ação', 'Acao', 'acao']) || r['Ação'] || r.Ação || '').trim();
    if (!acaoDestaLinha || isErrorVal(acaoDestaLinha)) acaoDestaLinha = '';
    if (!byCarrier[name]) {
      byCarrier[name] = { name, ufs: new Set(), responsaveis: new Set(), savingDesabilitado: 0, detalhes: [], allW9: true };
    }
    const C = byCarrier[name];
    C.ufs.add(uf);
    const resp = getCell(r, ['RESPONSAVEL', 'Responsavel', 'Responsável']);
    if (resp) C.responsaveis.add(resp);
    C.savingDesabilitado += parseSaving(getCell(r, ['SAVING_DESABILITADO', 'Saving_Desabilitado']) || r.SAVING_DESABILITADO);
    C.detalhes.push({ uf, svcDesab, acao: acaoDestaLinha });
    const cnpj = getCell(r, ['CNPJ', 'Cnpj']) || (r.CNPJ || '');
    const ie = getCell(r, ['IE', 'Ie', 'ie']) || (r.IE || '');
    if (previsao(cnpj, ie) !== 'W9') C.allW9 = false;
  });

  const carrierList = Object.values(byCarrier).map(c => {
    const totalSvc = c.detalhes.reduce((s, d) => s + d.svcDesab, 0);
    return {
      ...c,
      totalSvcDesabilitado: totalSvc,
      ufs: [...c.ufs].filter(Boolean).sort().join(', ') || '—',
      responsavel: [...c.responsaveis].join(', ') || '—',
      previsao: c.allW9 ? 'W9' : 'W10'
    };
  }).sort((a, b) => (Number(b.totalSvcDesabilitado) || 0) - (Number(a.totalSvcDesabilitado) || 0));

  const TOTAL_SVC_PROJETO = 1063;
  const HABILITADOS_ABS = 873;
  const TOTAL_SVC_DESABILITADO = 190;
  const w9FromData = carrierList.filter(c => c.previsao === 'W9').reduce((s, c) => s + (c.totalSvcDesabilitado || 0), 0);
  const w10FromData = carrierList.filter(c => c.previsao === 'W10').reduce((s, c) => s + (c.totalSvcDesabilitado || 0), 0);
  const totalFromData = w9FromData + w10FromData;
  const w9Abs = totalFromData > 0 ? Math.round(TOTAL_SVC_DESABILITADO * w9FromData / totalFromData) : 0;
  const w10Abs = TOTAL_SVC_DESABILITADO - w9Abs;
  const totalSavingDesab = rows.reduce((s, r) => s + parseSaving(r.SAVING_DESABILITADO), 0);

  document.getElementById('ana-total').textContent = TOTAL_SVC_PROJETO.toLocaleString('pt-BR');
  document.getElementById('ana-habilitados').textContent = HABILITADOS_ABS.toLocaleString('pt-BR');
  document.getElementById('ana-habilitados-pct').textContent = ((HABILITADOS_ABS / TOTAL_SVC_PROJETO) * 100).toFixed(1).replace('.', ',') + '%';
  document.getElementById('ana-w9').textContent = w9Abs.toLocaleString('pt-BR');
  document.getElementById('ana-w9-pct').textContent = ((w9Abs / TOTAL_SVC_PROJETO) * 100).toFixed(1).replace('.', ',') + '%';
  document.getElementById('ana-w10').textContent = w10Abs.toLocaleString('pt-BR');
  document.getElementById('ana-w10-pct').textContent = ((w10Abs / TOTAL_SVC_PROJETO) * 100).toFixed(1).replace('.', ',') + '%';
  document.getElementById('quadro-svc-desab').textContent = TOTAL_SVC_DESABILITADO.toLocaleString('pt-BR');
  document.getElementById('quadro-saving').textContent = formatSaving(totalSavingDesab);

  const maxSvc = Math.max(...carrierList.map(c => c.totalSvcDesabilitado || 0), 1);
  document.getElementById('chart-carriers').innerHTML = carrierList.map(c => {
    const w = maxSvc ? ((c.totalSvcDesabilitado || 0) / maxSvc * 100) : 0;
    return '<div class="chart-bar-row"><span class="bar-label" title="' + escapeHtml(c.name) + '">' + escapeHtml(c.name) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + w + '%"></div></div><span class="bar-val">' + (c.totalSvcDesabilitado || 0) + '</span></div>';
  }).join('');

  const byResp = {};
  carrierList.forEach(c => {
    const r = c.responsavel && c.responsavel !== '—' ? c.responsavel.split(',')[0].trim() : 'Sem responsável';
    byResp[r] = (byResp[r] || 0) + (c.totalSvcDesabilitado || 0);
  });
  const respEntries = Object.entries(byResp).sort((a, b) => b[1] - a[1]);
  const totalSvc = respEntries.reduce((s, [, v]) => s + v, 0) || 1;
  const PIE_COLORS = ['#2D3277', '#3483FA', '#FFE600', '#5B63B8', '#009EE3', '#FACC15', '#1E40AF', '#60A5FA', '#E6D000', '#4338CA'];
  let acc = 0;
  const conicParts = respEntries.map(([, val], i) => {
    const pct = (val / totalSvc) * 100;
    const start = acc;
    acc += pct;
    return PIE_COLORS[i % PIE_COLORS.length] + ' ' + start + '% ' + acc + '%';
  });
  const conic = conicParts.length ? ('conic-gradient(' + conicParts.join(', ') + ')') : 'var(--ml-gray-200)';
  const legendHtml = '<ul class="chart-pie-legend">' + respEntries.map(([nome, val], i) => {
    const pct = totalSvc ? ((val / totalSvc) * 100).toFixed(1) : '0';
    return '<li><span class="pie-dot" style="background:' + PIE_COLORS[i % PIE_COLORS.length] + '"></span><span class="pie-label" title="' + escapeHtml(nome) + '">' + escapeHtml(nome) + '</span><span class="pie-val pie-val-svc">' + (val || 0) + ' SVC (' + pct + '%)</span></li>';
  }).join('') + '</ul>';
  document.getElementById('chart-saving-resp').innerHTML = '<div class="chart-pie-wrap"><div class="chart-pie" style="background:' + conic + '"></div>' + legendHtml + '</div>';

  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  carrierList.forEach((c, idx) => {
    const detailId = 'carrier-detail-' + idx;
    const detalhesHtml = c.detalhes.length
      ? '<table class="detail-table"><thead><tr><th>UF</th><th class="num">Qtd SVC desabilitado</th><th>Ação</th></tr></thead><tbody>' +
        c.detalhes.map(d => '<tr><td>' + escapeHtml(d.uf) + '</td><td class="num">' + d.svcDesab + '</td><td>' + escapeHtml(d.acao) + '</td></tr>').join('') +
        '</tbody></table>'
      : '<em>Nenhum registro.</em>';
    tbody.appendChild(document.createElement('tr')).innerHTML =
      '<td></td>' +
      '<td><div class="carrier-cell">' + (typeof getCarrierLogoHtml === 'function' ? getCarrierLogoHtml(c.name) : '') + '<strong>' + escapeHtml(c.name) + '</strong></div></td>' +
      '<td>' + escapeHtml(c.ufs) + '</td>' +
      '<td>' + (c.responsavel !== '—' ? '<span class="resp-badge">' + escapeHtml(c.responsavel) + '</span>' : '—') + '</td>' +
      '<td class="num saving-val">' + formatSaving(c.savingDesabilitado) + '</td>' +
      '<td><span class="' + (c.previsao === 'W9' ? 'previsao-w9' : 'previsao-w10') + '">' + c.previsao + '</span></td>' +
      '<td><button type="button" class="btn-expand" id="btn-' + detailId + '" aria-expanded="false">+</button></td>';
    const detailRow = document.createElement('tr');
    detailRow.id = detailId;
    detailRow.className = 'row-detail';
    detailRow.innerHTML = '<td colspan="7"><div class="detail-label">SVC desabilitado por UF e ação</div>' + detalhesHtml + '</td>';
    tbody.appendChild(detailRow);
    const btn = document.getElementById('btn-' + detailId);
    const detail = document.getElementById(detailId);
    if (btn && detail) {
      btn.addEventListener('click', () => {
        const open = detail.classList.toggle('open');
        btn.classList.toggle('expanded', open);
        btn.setAttribute('aria-expanded', open);
        btn.textContent = open ? '−' : '+';
      });
    }
  });
}

function useEmbedded() {
  const rows = parsePlanilha(typeof RAW_EMBEDDED !== 'undefined' ? RAW_EMBEDDED : '');
  if (rows.length > 0) {
    render(rows);
    document.getElementById('data-status').textContent = 'Dados embutidos (fallback). Atualizado em ' + new Date().toLocaleString('pt-BR');
  }
}

function tryPlanilha() {
  const statusEl = document.getElementById('data-status');
  if (!PLANILHA_URL) { useEmbedded(); return; }
  statusEl.textContent = '🔄 Buscando planilha...';
  const url = PLANILHA_URL + (PLANILHA_URL.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now();
  fetch(url, { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(text => {
      const rows = parsePlanilha(text);
      if (rows.length === 0) throw new Error('Planilha vazia');
      render(rows);
      statusEl.textContent = 'Planilha atualizada em ' + new Date().toLocaleString('pt-BR');
    })
    .catch(err => { console.warn('Falha ao buscar planilha:', err); useEmbedded(); });
}

function loadData() {
  const statusEl = document.getElementById('data-status');
  const btnAtualizar = document.getElementById('btn-atualizar-dados');
  if (typeof DADOS_CSV_URL !== 'undefined' && DADOS_CSV_URL) {
    statusEl.textContent = '🔄 Buscando base CSV (Farol CTe - Página1)...';
    const urlCsv = DADOS_CSV_URL + (DADOS_CSV_URL.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now();
    fetch(urlCsv, { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(text => {
        const rows = parsePlanilha(text);
        if (rows.length === 0) throw new Error('CSV vazio');
        render(rows);
        statusEl.textContent = 'Base CSV (Farol CTe - Página1) em ' + new Date().toLocaleString('pt-BR');
      })
      .catch(() => tryPlanilha());
  } else {
    tryPlanilha();
  }
  if (btnAtualizar) btnAtualizar.onclick = loadData;
}

function loadFromCsvFile(file) {
  const statusEl = document.getElementById('data-status');
  if (!file) return;
  statusEl.textContent = '🔄 Carregando ' + file.name + '...';
  const reader = new FileReader();
  reader.onload = function(e) {
    const text = (e.target.result || '').replace(/^\uFEFF/, '');
    const rows = parsePlanilha(text);
    if (rows.length === 0) { statusEl.textContent = 'Arquivo vazio ou formato inválido.'; return; }
    render(rows);
    statusEl.textContent = 'Atualizado em ' + new Date().toLocaleString('pt-BR') + ' — ' + file.name;
  };
  reader.onerror = function() { statusEl.textContent = 'Erro ao ler o arquivo.'; };
  reader.readAsText(file, 'UTF-8');
}

// Inicialização (no HTML: document.addEventListener('DOMContentLoaded', ...))
if (typeof document !== 'undefined' && document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    loadData();
    const inputCsv = document.getElementById('input-csv');
    if (inputCsv) {
      inputCsv.addEventListener('change', function() {
        const file = this.files && this.files[0];
        loadFromCsvFile(file);
        this.value = '';
      });
    }
  });
}
