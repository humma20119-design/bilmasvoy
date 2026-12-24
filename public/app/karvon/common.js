// Karvon — umumiy qism: o'yin ekrani qobig'i (panel, qoidalar, shart, taymer, maslahat, yechim, g'alaba, xato),
// yulduzlar va g'alaba effekti. Har bir shahar faqat o'z sahnasi va mantig'ini beradi. (SVU)

import { starsFor } from './score.js';

const STAR = '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>';
const BACK = '<svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19"/></svg>';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function stars3(n) {
  return [0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="kv-star${i < n ? ' on' : ''}" style="--i:${i}">${STAR}</svg>`).join('');
}

export { starsFor };

export const fx = {
  confetti(scene) {
    if (reduced()) return;
    const layer = document.createElement('div');
    layer.className = 'kv-confetti';
    const colors = ['#E2B24A', '#C8283A', '#1F7A5C', '#2B4FA8', '#F7F0E0', '#3FB3C2', '#E8508A'];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};--x:${(Math.random() - 0.5) * 120}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.5}s;animation-duration:${1.8 + Math.random() * 1.4}s;width:${5 + Math.random() * 5}px;height:${8 + Math.random() * 7}px`;
      layer.append(p);
    }
    const rays = document.createElement('div');
    rays.className = 'kv-rays';
    scene.append(rays, layer);
    setTimeout(() => (layer.remove(), rays.remove()), 4200);
  },
  shake(node, ctx) {
    node.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 360 });
    ctx?.notify('error');
  },
  quake(node) {
    if (reduced()) return;
    node.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(6px,-3px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }], { duration: 450, delay: 300 });
  },
};

/**
 * O'yin ekrani qobig'i.
 * o: { city, index, total, level, best, unit ('suzish'|'harakat'…), notes[], rules[{text, short}], goal, howto,
 *      sceneHtml, ratio (balandlik/kenglik), k (qahramon o'lchami), action: { label, run }, solution() → [matnlar] }
 * Qaytaradi: { el, scene, tip(text), step(), steps(), over(bool), fail(info, onUndo, onRestart), win(), restartClock(), hintUsed() }
 */
/** Ipak yo'li maslahatlari: darajada 2 ta; 1-si ochilgandan 3 daqiqa, 2-si undan keyin yana 5 daqiqa o'tgach. */
export const HINT = { max: 2, wait: [180, 300], cost: [10, 20] };

export function shell(el, ctx, o) {
  const { level, best } = o;
  const unit = o.unit || 'harakat';
  let steps = 0;
  let hints = 0;
  let sawSolution = false;
  let startedAt = Date.now();
  let isOver = false;
  const openedAt = Date.now(); // maslahat soati «Qaytadan» bosilganda qayta boshlanmaydi
  let lastHintAt = 0;

  el.classList.add('kv');
  el.innerHTML = `
    <div class="topbar kv-top"><button class="back" data-act="back" aria-label="Orqaga">${BACK}</button>
      <div class="where"><small>${ctx.esc(o.city)} · ${o.index + 1}/${o.total}</small><b>${ctx.esc(level.title)}</b></div>
      <div class="kv-chip" aria-label="Qadamlar va vaqt"><span>${ctx.esc(o.stepLabel || 'Qadam')} <b data-steps>0</b><small>/${best}</small></span><span><b data-time>0:00</b></span></div>
    </div>
    <div class="kv-rules">
      <ul>
        ${o.goal ? `<li class="goal">${ctx.esc(o.goal)}</li>` : ''}
        ${o.notes.map((n) => `<li>${ctx.esc(n)}</li>`).join('')}
        ${o.rules.map((r) => `<li class="rule">${ctx.esc(r.short)}</li>`).join('')}
      </ul>
      <div class="kv-rules-links"><button class="kv-link" data-brief>Shart</button>${ctx.teacher?.() ? '<button class="kv-link" data-solution>Sinov: yechim</button>' : ''}</div>
    </div>
    <div class="kv-scene ${o.sceneClass || ''}" data-scene style="--k:${o.k || 1};--ratio:${o.ratio}">
      ${o.sceneHtml}
      <div class="kv-flash"></div>
      <p class="kv-tip" data-tip></p>
    </div>
    <div class="kv-dock" data-dock>
      ${o.dockExtra || ''}
      <div class="kv-controls">
        <button class="kv-btn ghost" data-hint>Maslahat</button>
        <button class="kv-btn main" data-go ${o.action ? '' : 'hidden'}>${o.action ? ctx.esc(o.action.label) : ''}</button>
        <button class="kv-btn ghost" data-reset>Qaytadan</button>
      </div>
    </div>
    <p class="kv-skill">Rivojlantiradi: ${ctx.esc(o.skill || 'bir necha qadam oldinni rejalashtirish, qoidalarni bir vaqtda hisobga olish')}.</p>`;
  if (!o.action) el.querySelector('.kv-controls').classList.add('two');
  const scene = el.querySelector('[data-scene]');
  const tipEl = el.querySelector('[data-tip]');

  const api = {
    el,
    scene,
    tip(text) {
      tipEl.textContent = text || '';
      tipEl.hidden = !text;
    },
    step() {
      steps += 1;
      el.querySelector('[data-steps]').textContent = steps;
    },
    steps: () => steps,
    over: (v) => (v === undefined ? isOver : (isOver = v)),
    restartClock() {
      steps = 0;
      isOver = false;
      startedAt = Date.now();
      el.querySelector('[data-steps]').textContent = 0;
    },
    fail(info, onUndo, onRestart) {
      isOver = true;
      ctx.sfx('bad');
      ctx.notify('error');
      scene.classList.add('alarm');
      fx.quake(scene);
      setTimeout(() => {
        ctx.openSheet(
          `<div class="kv-sheet">
            <h2>${ctx.esc(info.title || 'Qoida buzildi!')}</h2>
            <p class="kv-broken">${ctx.esc(info.text)}${info.where ? ` <small>(${ctx.esc(info.where)})</small>` : ''}</p>
            <p>Yaqin keldingiz! ${ctx.esc(info.advice || "Oldindan bir-ikki qadamni o'ylab ko'ring.")}</p>
            ${onUndo ? '<button class="kv-btn main wide" data-undo>Oxirgi harakatni bekor qilish</button>' : ''}
            <button class="kv-btn ${onUndo ? 'ghost' : 'main'} wide" data-restart>Qaytadan boshlash</button>
          </div>`,
          (sh) => {
            sh.querySelector('[data-undo]')?.addEventListener('click', () => {
              ctx.closeSheet();
              scene.classList.remove('alarm');
              isOver = false;
              onUndo();
            });
            sh.querySelector('[data-restart]').onclick = () => {
              ctx.closeSheet();
              scene.classList.remove('alarm');
              onRestart();
            };
          },
        );
      }, info.delay ?? 1100);
    },
    win(extra = '') {
      isOver = true;
      const sec = Math.round((Date.now() - startedAt) / 1000);
      const n = starsFor({ steps, best, hints, sawSolution });
      const prev = ctx.progress(level.id);
      ctx.done?.(level.id, { ...(o.record?.() || {}), steps, hints, saw: sawSolution });
      const rewardHtml = ctx.reward?.(level.id, n, !prev?.done) || '';
      ctx.saveProgress(level.id, { stars: Math.max(n, prev?.stars || 0), steps: Math.min(steps, prev?.steps || Infinity), done: true });
      ctx.sfx('confess');
      ctx.notify('success');
      fx.confetti(scene);
      scene.classList.add('won');
      setTimeout(() => {
        const next = ctx.nextLevel(level.id);
        ctx.openSheet(
          `<div class="kv-sheet win">
            <h2>${ctx.esc(o.winTitle || 'Bajarildi!')}</h2>
            <div class="kv-stars">${stars3(n)}</div>
            <p>Siz <b>${steps}</b> ${unit}da yechdingiz, ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} da. Eng yaxshi natija: <b>${best}</b> ${unit}.</p>
            ${extra}
            ${rewardHtml}
            ${sawSolution ? '<p class="kv-muted">Yechim ko\'rilgani uchun yulduz berilmadi.</p>' : steps > best ? `<p>Kamroq qadamda yecha olasizmi? Bunga ${best} ${unit} yetadi.</p>` : "<p><b>Mukammal!</b> Eng qisqa yo'lni topdingiz.</p>"}
            ${next ? '<button class="kv-btn main wide" data-next>Keyingi daraja</button>' : ''}
            <button class="kv-btn ghost wide" data-again>Yana bir bor</button>
            <button class="kv-btn ghost wide" data-map>Xaritaga qaytish</button>
          </div>`,
          (sh) => {
            sh.querySelector('[data-next]')?.addEventListener('click', () => (ctx.closeSheet(), ctx.openLevel(next)));
            sh.querySelector('[data-again]').onclick = () => (ctx.closeSheet(), ctx.openLevel(level.id));
            sh.querySelector('[data-map]').onclick = () => (ctx.closeSheet(), ctx.back());
          },
        );
      }, 1400);
    },
  };

  function brief() {
    ctx.openSheet(
      `<div class="kv-sheet">
        <h2>${ctx.esc(level.title)}</h2>
        <p>${ctx.esc(level.story)}</p>
        ${o.goal ? `<p><b>Maqsad:</b> ${ctx.esc(o.goal)}.</p>` : ''}
        <ul class="kv-brief">
          ${o.notes.map((n) => `<li>${ctx.esc(n)}</li>`).join('')}
          ${o.rules.map((r) => `<li class="rule">${ctx.esc(r.text)}</li>`).join('')}
        </ul>
        <p class="kv-muted">${ctx.esc(o.howto)} Eng qisqa yechim: ${best} ${unit}.</p>
        <p class="kv-muted">Maslahat: darajada ko'pi bilan ${HINT.max} ta, birinchisi ${HINT.wait[0] / 60} daqiqadan keyin ochiladi va tanga turadi. Butun o'yinda kuniga ${ctx.hintBank?.limit ?? 3} ta. Maslahat olsangiz, 3 yulduz bo'lmaydi.</p>
        <button class="kv-btn main wide" data-ok>Boshlash</button>
      </div>`,
      (sh) =>
        (sh.querySelector('[data-ok]').onclick = () => {
          ctx.closeSheet();
          startedAt = Date.now();
        }),
    );
  }

  function showSolution() {
    const lines = o.solution();
    sawSolution = true;
    ctx.openSheet(
      `<div class="kv-sheet">
        <h2>Yechim (${lines.length} ${unit})</h2>
        <p class="kv-muted">O'qituvchi uchun. Bolaga avval o'zi o'ylab ko'rishiga imkon bering — yechimni ko'rgandan keyin bu darajada yulduz berilmaydi.</p>
        <ol class="kv-steps">${lines.map((t) => `<li>${ctx.esc(t)}</li>`).join('')}</ol>
        <button class="kv-btn main wide" data-ok>Yopish</button>
      </div>`,
      (sh) => (sh.querySelector('[data-ok]').onclick = ctx.closeSheet),
    );
  }

  el.querySelector('[data-brief]').onclick = brief;
  el.querySelector('[data-solution]')?.addEventListener('click', showSolution);
  if (o.action) el.querySelector('[data-go]').onclick = () => !isOver && o.action.run();
  // Maslahat: vaqt o'tib ochiladi, tanga turadi, kunlik chegara butun o'yin uchun umumiy.
  const hintBtn = el.querySelector('[data-hint]');
  function hintWait() {
    const from = hints ? lastHintAt : openedAt;
    return Math.max(0, Math.ceil((from + HINT.wait[Math.min(hints, HINT.wait.length - 1)] * 1000 - Date.now()) / 1000));
  }
  function hintState() {
    if (hints >= HINT.max) return { label: 'Maslahat qolmadi', why: `Bu darajada ${HINT.max} ta maslahat ishlatildi — qolganini o'zingiz toping!` };
    if (ctx.hintBank && ctx.hintBank.left() <= 0) return { label: 'Maslahat: ertaga', why: `Bugungi ${ctx.hintBank.limit} ta maslahat tugadi. Ertaga yana beriladi.` };
    const w = hintWait();
    if (w > 0) {
      const t = `${Math.floor(w / 60)}:${String(w % 60).padStart(2, '0')}`;
      return { label: `Maslahat · ${t}`, why: `Avval o'zingiz o'ylab ko'ring — maslahat ${t} dan keyin ochiladi.` };
    }
    return { ready: true, label: `Maslahat · ${HINT.cost[hints]} tanga` };
  }
  function paintHint() {
    const h = hintState();
    if (hintBtn.textContent !== h.label) hintBtn.textContent = h.label;
    hintBtn.classList.toggle('locked', !h.ready);
  }
  hintBtn.onclick = () => {
    if (isOver) return;
    const h = hintState();
    if (!h.ready) return ctx.toast(h.why);
    const cost = HINT.cost[hints];
    if (ctx.hintBank && !ctx.hintBank.canPay(cost)) return ctx.toast(`Maslahat uchun ${cost} tanga kerak`);
    if (!o.hint(hints + 1)) return;
    ctx.hintBank?.take(cost);
    hints += 1;
    lastHintAt = Date.now();
    ctx.sfx('clue');
    paintHint();
  };
  paintHint();
  el.querySelector('[data-reset]').onclick = () => (ctx.haptic(), o.reset());

  // Sahna ekranga to'liq sig'sin: tugmalar va qahramonlar bir qarashda ko'rinadi.
  const baseK = o.k || 1;
  function fit() {
    if (!el.isConnected) return removeEventListener('resize', fit);
    scene.style.width = '';
    const top = scene.getBoundingClientRect().top + scrollY;
    const dockH = el.querySelector('[data-dock]').offsetHeight;
    const avail = (window.Telegram?.WebApp?.viewportStableHeight || innerHeight) - top - dockH - 8;
    const full = Math.min(el.clientWidth - 16, 430);
    const w = Math.max(280, Math.min(full, avail / o.ratio));
    scene.style.width = `${w}px`;
    scene.style.setProperty('--k', String(baseK * Math.min(1, w / 374)));
  }
  requestAnimationFrame(fit);
  addEventListener('resize', fit);

  const timer = setInterval(() => {
    if (!el.isConnected) return clearInterval(timer);
    paintHint();
    if (isOver) return;
    const sec = Math.round((Date.now() - startedAt) / 1000);
    el.querySelector('[data-time]').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }, 1000);

  brief();
  return api;
}
