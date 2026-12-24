// Karvon — umumiy yordamchilar: yulduzlar, g'alaba effekti. (SVU)

const STAR = '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>';

export function stars3(n) {
  return [0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="kv-star${i < n ? ' on' : ''}" style="--i:${i}">${STAR}</svg>`).join('');
}

export const fx = {
  /** Konfetti va quyosh nurlari (sahna ustida). */
  confetti(scene) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
};
