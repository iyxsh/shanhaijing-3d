import { createStage } from './scene.js';

let data = null;
let entries = [];

const $ = (sel) => document.querySelector(sel);
const grid = $('#entryGrid');
const filterBar = $('#filterBar');
const viewHome = $('#view-home');
const viewDetail = $('#view-detail');
const detailInfo = $('#detailInfo');
const detailImage = $('#detailImage');
const canvas = $('#stage3d');

let currentFilter = 'all';
let stage = null;

/* ---------- 分类筛选 ---------- */
function renderFilters() {
  const cats = [{ key: 'all', name: '全部' }, ...data.categories];
  filterBar.innerHTML = '';
  cats.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = c.name;
    if (c.key === currentFilter) btn.classList.add('active');
    btn.addEventListener('click', () => {
      currentFilter = c.key;
      renderFilters();
      renderHome();
    });
    filterBar.appendChild(btn);
  });
}

/* ---------- 首页卡片 ---------- */
function cardVisual(entry) {
  const c = entry.model.bodyColor;
  const a = entry.model.accentColor;
  return `linear-gradient(150deg, ${c}, ${a})`;
}

function renderHome() {
  const list = entries.filter((e) => currentFilter === 'all' || e.category === currentFilter);
  grid.innerHTML = '';
  list.forEach((entry) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-visual" style="background:${cardVisual(entry)}">${entry.name.charAt(0)}</div>
      <div class="card-body">
        <div>
          <span class="card-name">${entry.name}</span>
          <span class="card-alias">${entry.alias}</span>
        </div>
        <div class="card-classic">${entry.classic}</div>
        <div class="tags">${entry.tags.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
      </div>`;
    card.addEventListener('click', () => { location.hash = `#/entry/${entry.id}`; });
    grid.appendChild(card);
  });
}

/* ---------- 详情 ---------- */
function renderDetail(entry) {
  detailInfo.innerHTML = `
    <div>
      <span class="info-title">${entry.name}</span>
      <span class="info-alias">${entry.alias}</span>
    </div>
    <div class="info-classic">出处：${entry.classic}</div>
    <div class="tags">${entry.tags.map((t) => `<span class="tag">${t}</span>`).join('')}</div>

    <div class="info-section">
      <h3>原文</h3>
      <p class="original">${entry.original}</p>
    </div>
    <div class="info-section">
      <h3>白话释义</h3>
      <p class="translation">${entry.translation}</p>
    </div>
    <div class="info-section">
      <h3>意象考述</h3>
      <p class="desc">${entry.desc}</p>
    </div>
    <div class="info-section video-box" id="videoBox"></div>
  `;

  // 配图：存在且可加载才渲染，否则占位
  detailImage.innerHTML = '';
  if (entry.image) {
    const img = new Image();
    img.alt = entry.name;
    img.onload = () => detailImage.appendChild(img);
    img.onerror = () => { detailImage.innerHTML = '<div class="image-placeholder">配图待生成 · 3D 形象见左侧场景</div>'; };
    img.src = entry.image;
  } else {
    detailImage.innerHTML = '<div class="image-placeholder">配图待生成 · 3D 形象见左侧场景</div>';
  }

  // 视频
  const videoBox = $('#videoBox');
  if (entry.video) {
    const v = document.createElement('video');
    v.controls = true; v.preload = 'none'; v.src = entry.video;
    videoBox.innerHTML = '';
    videoBox.appendChild(v);
  } else {
    videoBox.innerHTML = '<div class="video-empty">影像片段待补 · 预留本地压缩短视频位（单段 &lt; 20MB）</div>';
  }

  // 重建 3D 场景（WebGL 不可用时降级为提示，避免静默空白）
  if (stage) { stage.dispose(); stage = null; }
  try {
    stage = createStage(canvas, entry.model);
  } catch (err) {
    console.error('3D 场景初始化失败：', err);
    const wrap = document.querySelector('.stage-wrap');
    if (wrap && !wrap.querySelector('.gl-fallback')) {
      const tip = document.createElement('div');
      tip.className = 'image-placeholder gl-fallback';
      tip.style.position = 'absolute';
      tip.style.inset = '0';
      tip.style.color = 'rgba(255,255,255,.75)';
      tip.textContent = '当前环境不支持 WebGL，3D 场景未能加载；请在桌面或手机浏览器中查看。';
      wrap.appendChild(tip);
    }
  }
}

/* ---------- 路由 ---------- */
function route() {
  const hash = location.hash || '#/';
  const match = hash.match(/^#\/entry\/([\w-]+)$/);
  if (match) {
    const entry = entries.find((e) => e.id === match[1]);
    viewHome.classList.add('hidden');
    viewDetail.classList.remove('hidden');
    if (entry) renderDetail(entry);
    else location.hash = '#/';
  } else {
    if (stage) { stage.dispose(); stage = null; }
    viewDetail.classList.add('hidden');
    viewHome.classList.remove('hidden');
    renderHome();
  }
}

$('#backBtn').addEventListener('click', () => { location.hash = '#/'; });

window.addEventListener('hashchange', route);

/* ---------- 初始化 ---------- */
async function init() {
  if (window.SHANHAI_DATA) {
    data = window.SHANHAI_DATA;
  } else {
    const res = await fetch('data/shanhai.json');
    data = await res.json();
  }
  entries = data.entries;
  $('#heroDesc').textContent = data.meta.note;
  renderFilters();
  route();
}
init();
