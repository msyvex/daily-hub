/* 移动端虚拟控制器：方向键 + 摇杆 + 滑动手势，供需要方向操作的游戏复用 */
window.MobileControls = (function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };

  let uid = 0;

  function isTouchDevice() {
    return ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
  }

  /**
   * 在 host 中插入方向键与摇杆，并在 target 上监听滑动手势
   * @param {HTMLElement} host  控制器挂载容器
   * @param {HTMLElement} target 滑动手势目标（棋盘 / canvas）
   * @param {(dir:string)=>void} onDirection 方向回调 up/down/left/right
   */
  function create(host, target, onDirection) {
    const id = 'mc' + (++uid);
    host.innerHTML = `
      <div class="touch-controls" id="${id}">
        <div class="tc-joystick" aria-label="${T('mc.joystick')}">
          <div class="tc-joy-base"><div class="tc-joy-knob"></div></div>
          <span class="tc-label">${T('mc.joystick')}</span>
        </div>
        <div class="tc-dpad" aria-label="${T('mc.left')}/${T('mc.up')}/${T('mc.right')}/${T('mc.down')}">
          <button class="tc-btn tc-up" data-dir="up" aria-label="${T('mc.up')}">▲</button>
          <button class="tc-btn tc-left" data-dir="left" aria-label="${T('mc.left')}">◀</button>
          <button class="tc-btn tc-dpad-center" aria-hidden="true">·</button>
          <button class="tc-btn tc-right" data-dir="right" aria-label="${T('mc.right')}">▶</button>
          <button class="tc-btn tc-down" data-dir="down" aria-label="${T('mc.down')}">▼</button>
        </div>
      </div>`;

    const root = host.querySelector('#' + id);
    const listeners = [];
    function on(el, ev, fn, opt) {
      el.addEventListener(ev, fn, opt);
      listeners.push([el, ev, fn, opt]);
    }

    // 方向键
    root.querySelectorAll('.tc-btn[data-dir]').forEach((btn) => {
      const fire = (e) => { e.preventDefault(); onDirection(btn.dataset.dir); };
      on(btn, 'touchstart', fire, { passive: false });
      on(btn, 'mousedown', fire);
    });

    // 摇杆
    const base = root.querySelector('.tc-joy-base');
    const knob = root.querySelector('.tc-joy-knob');
    let joyActive = false, joyCenter = null, lastDir = null, lastTime = 0;
    function joyMove(e) {
      if (!joyActive || !joyCenter || !e.touches.length) return;
      const t = e.touches[0];
      const dx = t.clientX - joyCenter.x;
      const dy = t.clientY - joyCenter.y;
      const dist = Math.hypot(dx, dy);
      const max = 34;
      const nx = dist > max ? (dx / dist) * max : dx;
      const ny = dist > max ? (dy / dist) * max : dy;
      knob.style.transform = `translate(${nx}px, ${ny}px)`;
      if (dist < 16) { lastDir = null; return; }
      const dir = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down' : 'up');
      const now = Date.now();
      if (dir !== lastDir || now - lastTime > 160) {
        lastDir = dir;
        lastTime = now;
        onDirection(dir);
      }
    }
    on(base, 'touchstart', (e) => {
      e.preventDefault();
      joyActive = true;
      const r = base.getBoundingClientRect();
      joyCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      joyMove(e);
    }, { passive: false });
    on(base, 'touchmove', joyMove, { passive: false });
    function joyEnd() {
      joyActive = false;
      lastDir = null;
      knob.style.transform = '';
    }
    on(base, 'touchend', joyEnd);
    on(base, 'touchcancel', joyEnd);

    // 滑动手势
    let sx = 0, sy = 0, tracking = false;
    on(target, 'touchstart', (e) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    on(target, 'touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.hypot(dx, dy) < 24) return;
      const dir = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down' : 'up');
      onDirection(dir);
    }, { passive: true });

    return {
      element: root,
      destroy() {
        listeners.forEach(([el, ev, fn, opt]) => el.removeEventListener(ev, fn, opt));
        listeners.length = 0;
      }
    };
  }

  return { create: create, isTouchDevice: isTouchDevice };
})();
