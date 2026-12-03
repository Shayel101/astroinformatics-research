const state = { papers: [], filter: 'All topics', query: '', sort: 'number', page: 1, perPage: 5 };
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fields = [
  ['Research Questions', 'researchQuestions', 'wide'],
  ['Targets', 'targets', ''],
  ['Data', 'data', ''],
  ['Method', 'method', 'wide'],
  ['Experimental Results', 'experimentalResults', 'wide'],
  ['Limitations', 'limitations', ''],
  ['Further Research', 'furtherResearch', '']
];
const fieldIcons = {
  researchQuestions: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.5 1.8c-.8.7-2 1.2-2 2.7"/><path d="M12 17.4h.01"/>',
  targets: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  data: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  method: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="11" cy="18" r="2"/>',
  experimentalResults: '<path d="M4 20h16M6 17v-5h3v5M11 17V8h3v9M16 17V4h3v13"/>',
  limitations: '<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5M12 18h.01"/>',
  furtherResearch: '<path d="M9 18h6M10 21h4M8.5 15.5A7 7 0 1 1 15.5 15.5c-.9.7-1.2 1.4-1.2 2.5h-4.6c0-1.1-.3-1.8-1.2-2.5Z"/>'
};
function fieldIcon(key) { return `<svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${fieldIcons[key]}</svg>`; }

function formatLead(text) {
  const match = text.match(/^([^:]{2,56}:)(\s*)([\s\S]*)$/);
  if (!match || /https?:\/\//i.test(match[1])) return escapeHtml(text);
  return `<strong>${escapeHtml(match[1])}</strong>${match[2] ? ' ' : ''}${escapeHtml(match[3])}`;
}

function formattedField(value) {
  if (!value) return '<p class="empty">Not recorded in the tracker</p>';
  const lines = value.split(/\n/).map(line => line.trim());
  const groups = [];
  let current = [];
  for (const raw of lines) {
    if (!raw) { if (current.length) groups.push(current); current = []; continue; }
    const explicit = /^[-•]\s+/.test(raw);
    const text = raw.replace(/^[-•]\s+/, '');
    const previous = current[current.length - 1];
    // Join a line wrap inside a sentence; keep separate findings as separate items.
    if (previous && !explicit && !/[.!?:;)]$/.test(previous.text) && /^[a-z(]/.test(text)) previous.text += ` ${text}`;
    else current.push({text, explicit});
  }
  if (current.length) groups.push(current);
  return groups.map(group => {
    const items = group.filter(item => item.text);
    if (items.length === 1 && !items[0].explicit) return `<p>${formatLead(items[0].text)}</p>`;
    if (items.length === 2 && !items.some(item => item.explicit) && items[0].text.length > 250 && items[1].text.startsWith('(')) {
      return items.map(item => `<p>${formatLead(item.text)}</p>`).join('');
    }
    let html = '';
    let list = [];
    const flush = () => { if (list.length) { html += `<ul class="field-list">${list.map(item => `<li>${formatLead(item.text)}</li>`).join('')}</ul>`; list = []; } };
    for (const item of items) {
      if (/^[^.!?]{2,60}:$/.test(item.text) && !item.explicit) {
        flush(); html += `<p class="field-subhead"><strong>${escapeHtml(item.text)}</strong></p>`;
      } else list.push(item);
    }
    flush();
    return html;
  }).join('');
}

function card(paper) {
  const tags = paper.categories.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
  const href = /^https?:\/\//i.test(paper.link) ? escapeHtml(paper.link) : '#';
  const link = paper.link ? `<a class="paper-link" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(paper.link)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h6v6m0-6-9 9"/><path d="M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : '<span class="paper-link">No link recorded</span>';
  return `<article class="article" id="paper-${paper.no}">
    <div class="article-head"><div class="paper-number">${String(paper.no).padStart(2,'0')}</div><div><h3>${escapeHtml(paper.title)}</h3>${link}<div class="tags">${tags}</div></div></div>
    <div class="article-fields">${fields.map(([label,key,wide]) => `<section class="field ${wide}"><div class="field-label">${fieldIcon(key)}<span>${label}</span></div><div class="field-content">${formattedField(paper[key])}</div></section>`).join('')}</div>
  </article>`;
}

function getVisible() {
  const q = state.query.trim().toLocaleLowerCase();
  let found = state.papers.filter(p => (state.filter === 'All topics' || p.categories.includes(state.filter)) && (!q || [p.title,p.researchQuestions,p.targets,p.data,p.method,p.experimentalResults,p.limitations,p.furtherResearch].some(v => v.toLocaleLowerCase().includes(q))));
  if (state.sort === 'title') found.sort((a,b) => a.title.localeCompare(b.title));
  else if (state.sort === 'title-desc') found.sort((a,b) => b.title.localeCompare(a.title));
  else found.sort((a,b) => a.no-b.no);
  return found;
}

function updateCategoryCounts() {
  const q = state.query.trim().toLocaleLowerCase();
  const matching = state.papers.filter(p => !q || [p.title,p.researchQuestions,p.targets,p.data,p.method,p.experimentalResults,p.limitations,p.furtherResearch].some(v => v.toLocaleLowerCase().includes(q)));
  document.querySelectorAll('#filter-menu button[data-filter]').forEach(button => {
    const category = button.dataset.filter;
    const count = category === 'All topics' ? matching.length : matching.filter(p => p.categories.includes(category)).length;
    button.querySelector('.filter-count').textContent = count;
    if (category === state.filter) $('#active-count').textContent = count;
  });
}

function render() {
  const found = getVisible();
  const totalPages = Math.max(1,Math.ceil(found.length/state.perPage));
  state.page = Math.min(state.page,totalPages);
  const start = (state.page-1)*state.perPage;
  $('#articles').innerHTML = found.length ? found.slice(start,start+state.perPage).map(card).join('') : '<div class="empty-results">No articles match this search. Try another term or category.</div>';
  $('#result-count').textContent = `${found.length} of ${state.papers.length} articles`;
  $('#active-summary').textContent = state.filter === 'All topics' && !state.query ? 'Browse the complete literature investigation.' : `Showing ${state.filter === 'All topics' ? 'all categories' : state.filter}${state.query ? ` matching “${state.query}”` : ''}.`;
  updateCategoryCounts();
  const first = Math.max(1, Math.min(state.page - 3, totalPages - 6));
  const last = Math.min(totalPages, first + 6);
  const numbers = Array.from({length:last-first+1},(_,i)=>first+i).map(page => `<button type="button" data-page="${page}" ${page===state.page?'class="current" aria-current="page"':''} aria-label="Page ${page}">${page}</button>`).join('');
  $('#pagination').innerHTML = found.length ? `<button type="button" data-page="prev" ${state.page===1?'disabled':''}>Previous</button><div class="page-numbers">${numbers}</div><button type="button" data-page="next" ${state.page===totalPages?'disabled':''}>Next</button>` : '';
}

function setFilter(filter) {
  state.filter = filter; state.page = 1;
  $('#active-filter').textContent = filter;
  document.querySelectorAll('#filter-menu button').forEach(button => button.classList.toggle('selected',button.dataset.filter===filter));
  $('#filter-wrap').classList.remove('open');
  $('#filter-button').setAttribute('aria-expanded','false');
  render();
}

$('#search').addEventListener('input', event => { state.query = event.target.value; state.page=1; render(); });
$('#sort').addEventListener('change', event => { state.sort=event.target.value; state.page=1; render(); });
$('#filter-menu').addEventListener('click', event => { const button=event.target.closest('button[data-filter]'); if(button) setFilter(button.dataset.filter); });
$('#filter-button').addEventListener('click', () => { const wrap=$('#filter-wrap'); const open=wrap.classList.toggle('open'); $('#filter-button').setAttribute('aria-expanded',String(open)); });
document.addEventListener('click', event => { if(!$('#filter-wrap').contains(event.target)) {$('#filter-wrap').classList.remove('open');$('#filter-button').setAttribute('aria-expanded','false');} });
$('#filter-wrap').addEventListener('keydown', event => { if(event.key==='Escape') {$('#filter-wrap').classList.remove('open');$('#filter-button').setAttribute('aria-expanded','false');$('#filter-button').focus();} });
$('#pagination').addEventListener('click', event => { const action=event.target.closest('button[data-page]')?.dataset.page; if(!action)return; state.page=action==='next'?state.page+1:action==='prev'?state.page-1:Number(action); render(); document.querySelector('.catalogue').scrollIntoView({behavior:'smooth'}); });

const savedTheme = localStorage.getItem('astro-theme');
if(savedTheme==='light'||savedTheme==='dark') document.body.dataset.theme=savedTheme;
function updateThemeLabel(){const light=document.body.dataset.theme==='light';const label=`Switch to ${light?'dark':'light'} mode`;$('#theme-toggle').setAttribute('aria-label',label);$('#theme-toggle').setAttribute('title',label);}
updateThemeLabel();
$('#theme-toggle').addEventListener('click',()=>{document.body.dataset.theme=document.body.dataset.theme==='light'?'dark':'light';localStorage.setItem('astro-theme',document.body.dataset.theme);updateThemeLabel();});

const galaxyMotion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
if (galaxyMotion.matches) {
  const sky = $('.sky');
  let currentX = 0, currentY = 0, targetX = 0, targetY = 0, frame = 0;
  const animateSky = () => {
    currentX += (targetX - currentX) * .085;
    currentY += (targetY - currentY) * .085;
    sky.style.setProperty('--nebula-x', `${-currentX * .65}px`);
    sky.style.setProperty('--nebula-y', `${-currentY * .65}px`);
    sky.style.setProperty('--far-x', `${currentX * .55}px`);
    sky.style.setProperty('--far-y', `${currentY * .55}px`);
    sky.style.setProperty('--near-x', `${currentX * 1.8}px`);
    sky.style.setProperty('--near-y', `${currentY * 1.8}px`);
    if (Math.abs(targetX-currentX) > .05 || Math.abs(targetY-currentY) > .05) frame = requestAnimationFrame(animateSky);
    else frame = 0;
  };
  document.addEventListener('pointermove', event => {
    targetX = (event.clientX / window.innerWidth - .5) * 36;
    targetY = (event.clientY / window.innerHeight - .5) * 30;
    sky.style.setProperty('--pointer-x', `${event.clientX}px`);
    sky.style.setProperty('--pointer-y', `${event.clientY}px`);
    document.body.classList.add('has-pointer');
    if (!frame) frame = requestAnimationFrame(animateSky);
  }, {passive:true});
  const resetSky = () => {targetX = 0;targetY = 0;document.body.classList.remove('has-pointer');if (!frame) frame = requestAnimationFrame(animateSky);};
  document.addEventListener('pointerleave', resetSky);
  window.addEventListener('blur', resetSky);
}

fetch('papers.json').then(response=>{if(!response.ok)throw new Error('Could not load the article data');return response.json();}).then(papers=>{state.papers=papers;render();}).catch(error=>{$('#articles').innerHTML=`<div class="empty-results">${escapeHtml(error.message)}. Serve this folder with a local web server or GitHub Pages.</div>`;$('#result-count').textContent='Data unavailable';});
