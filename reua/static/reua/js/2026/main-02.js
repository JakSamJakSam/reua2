const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);

// шапка
function init_header() {
  const hdr = $('#hdr');
  if (!hdr) return;
  addEventListener('scroll', () => hdr.classList.toggle('small', scrollY > 40), {passive: true});
}

// вкладені підменю (десктоп + мобільний offcanvas)
function init_menu() {
  const nav = $('#hdr .nav');
  if (nav) {
    const dropdownSelector = '[data-menu-dropdown]';

    const getToggle = (dropdown) =>
      dropdown.querySelector(':scope > .nav-dropdown-trigger > .nav-dropdown-toggle, :scope > .nav-submenu-trigger > .nav-submenu-toggle');

    const positionSubmenu = (dropdown) => {
      const submenu = dropdown.querySelector(':scope > .nav-submenu');
      if (!submenu) return;
      dropdown.classList.remove('align-right', 'open-left');
      const rect = submenu.getBoundingClientRect();
      if (rect.right > window.innerWidth - 16) {
        dropdown.classList.add(dropdown.classList.contains('nav-submenu-item') ? 'open-left' : 'align-right');
      }
    };

    const setDropdownOpen = (dropdown, open) => {
      dropdown.classList.toggle('is-open', open);
      const toggle = getToggle(dropdown);
      if (toggle) toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        positionSubmenu(dropdown);
      } else {
        dropdown.querySelectorAll(`${dropdownSelector}.is-open`).forEach((nested) => {
          nested.classList.remove('is-open');
          const nestedToggle = getToggle(nested);
          if (nestedToggle) nestedToggle.setAttribute('aria-expanded', 'false');
        });
      }
    };

    const closeSiblingDropdowns = (dropdown) => {
      const parent = dropdown.parentElement;
      if (!parent) return;
      parent.querySelectorAll(`:scope > ${dropdownSelector}.is-open`).forEach((sibling) => {
        if (sibling !== dropdown) setDropdownOpen(sibling, false);
      });
    };

    const closeAllDropdowns = () => {
      nav.querySelectorAll(`${dropdownSelector}.is-open`).forEach((dropdown) => {
        setDropdownOpen(dropdown, false);
      });
    };

    nav.querySelectorAll(dropdownSelector).forEach((dropdown) => {
      dropdown.addEventListener('mouseenter', () => {
        closeSiblingDropdowns(dropdown);
        positionSubmenu(dropdown);
      });

      dropdown.addEventListener('focusout', () => {
        requestAnimationFrame(() => {
          if (!dropdown.contains(document.activeElement)) {
            setDropdownOpen(dropdown, false);
          }
        });
      });

      const toggle = getToggle(dropdown);
      if (toggle) {
        toggle.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const willOpen = !dropdown.classList.contains('is-open');
          if (willOpen) closeSiblingDropdowns(dropdown);
          setDropdownOpen(dropdown, willOpen);
        });
      }

      const link = dropdown.querySelector(':scope > .nav-dropdown-trigger > a, :scope > .nav-submenu-trigger > a');
      if (link) {
        link.addEventListener('click', (e) => {
          const href = link.getAttribute('href');
          if (!href || href === '#') {
            e.preventDefault();
            e.stopPropagation();
            const willOpen = !dropdown.classList.contains('is-open');
            if (willOpen) closeSiblingDropdowns(dropdown);
            setDropdownOpen(dropdown, willOpen);
          }
        });
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest(`#hdr .nav ${dropdownSelector}`)) {
        closeAllDropdowns();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openDropdowns = [...nav.querySelectorAll(`${dropdownSelector}.is-open`)];
      if (!openDropdowns.length) return;
      const target = openDropdowns[openDropdowns.length - 1];
      const shouldFocusToggle = target.contains(document.activeElement);
      setDropdownOpen(target, false);
      if (shouldFocusToggle) getToggle(target)?.focus();
    });
  }

  const sideMenu = $('#menuOffcanvas .side-menu');
  if (sideMenu) {
    const setSideSubmenuOpen = (item, open) => {
      item.classList.toggle('is-open', open);
      const toggle = item.querySelector(':scope > .side-menu-row > .side-menu-toggle');
      const collapse = item.querySelector(':scope > .side-menu-collapse');
      if (toggle) toggle.setAttribute('aria-expanded', String(open));
      if (collapse) collapse.setAttribute('aria-hidden', String(!open));
    };

    sideMenu.querySelectorAll('[data-side-submenu]').forEach((item) => {
      const toggle = item.querySelector(':scope > .side-menu-row > .side-menu-toggle');
      if (toggle) {
        toggle.addEventListener('click', (e) => {
          e.preventDefault();
          setSideSubmenuOpen(item, !item.classList.contains('is-open'));
        });
      }

      const link = item.querySelector(':scope > .side-menu-row > .side-menu-link');
      if (link) {
        link.addEventListener('click', (e) => {
          const href = link.getAttribute('href');
          if (!href || href === '#') {
            e.preventDefault();
            setSideSubmenuOpen(item, !item.classList.contains('is-open'));
          }
        });
      }
    });
  }
}

// поява при прокрутці
function init_scrolls() {
  function runMap() {
    const sysmap = document.querySelector('#sysmap');
    sysmap.querySelectorAll('.rg').forEach(
      (r, i) => r.style.setProperty('--fd', (i * .03).toFixed(2) + 's')
    );
    sysmap.classList.add('lit');
    setTimeout(() => sysmap.classList.add('rays-on'), reduce ? 0 : 1100);
  }

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) {
      const t = e.target;
      t.classList.add('in');
      io.unobserve(t);
      if (t.matches('.stats')) {
        t.querySelectorAll('b[data-to]').forEach((b, i) => setTimeout(() => count(b, +b.dataset.to), i * 150))
      }
      if (t.matches('.draw')) {
        t.classList.add('drawn');
        t.querySelectorAll('.ln').forEach(l => l.style.strokeDashoffset = 0);
      }
      if (t.id === 'sysmap') runMap();

    }
  }), {threshold: .2});
  document.querySelectorAll('.rv, .how, .stats, #stages, #stage, #sysmap, .chk').forEach(el => io.observe(el));
}

function convertLonLatToMap(svgElement, lat, lon) {
  // 1. Откалиброванные географические границы с учетом внутренних полей холста
  const BOUNDS = {
    minLon: 22.02,  // Левый край холста (чуть западнее Закарпатья)
    maxLon: 40.35,  // Правый край холста (чуть восточнее Луганской обл.)
    maxLat: 52.44,  // Верхний край холста (чуть севернее Черниговской обл.)
    minLat: 44.30   // Нижний край холста (чуть южнее мыса Сарыч в Крыму)
  };

  // 2. Получаем размеры координатной сетки SVG
  const viewBox = svgElement.viewBox.baseVal;
  const width = (viewBox && viewBox.width) || parseFloat(svgElement.getAttribute('width')) || 1000;
  const height = (viewBox && viewBox.height) || parseFloat(svgElement.getAttribute('height')) || 674;

  // 3. Расчет X (линейно по долготе)
  const x = ((lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * width;

  // 4. Расчет Y (по проекции Меркатора, чтобы точки в центре не съезжали по вертикали)
  const toMercatorY = (latitude) => {
    const rad = (latitude * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  };

  const mercMinY = toMercatorY(BOUNDS.minLat);
  const mercMaxY = toMercatorY(BOUNDS.maxLat);
  const mercY = toMercatorY(lat);

  const y = ((mercMaxY - mercY) / (mercMaxY - mercMinY)) * height;
  return [x, y];
}

// ---- карта
function init_maps() {

  const fake = true;
  const map = document.querySelector('#map');

  const NS = 'http://www.w3.org/2000/svg';
  let M, E;
  if (fake) {
    M = [[456.6, 162.5, 2, 'Буча, Ворзель'], [634.6, 383.2, 1, 'Кривий Ріг'], [490.3, 499.9, 2, 'Одеса, Одеська обл.'], [435.9, 169.3, 1, 'Макарів'], [703.3, 406.2, 1, 'Марганець'], [792.1, 208.7, 2, 'Харків'], [546.3, 399.1, 1, 'Ольгопіль (Миколаївська обл.)'], [512.7, 490.6, 1, 'Коблеве'], [555.9, 463.9, 3, 'Миколаїв (2), Галицинове'], [532.3, 491.7, 1, 'Очаків'], [475.4, 170.5, 1, 'Київ'], [458.7, 312.9, 1, 'Умань'], [368.7, 217.1, 1, 'Бердичів'], [523.1, 146.0, 1, 'Чернігівська обл.'], [634.1, 78.6, 1, 'Кролевець'], [796.8, 301.2, 1, 'Лозова'], [726.3, 336.8, 1, 'Дніпро'], [862.5, 315.3, 1, 'Олександрівка']];
    E = [[0, 10], [0, 3], [10, 13], [3, 12], [13, 14], [12, 11], [11, 6], [6, 8], [8, 9], [9, 7], [7, 2], [6, 1], [1, 4], [4, 16], [16, 15], [15, 17], [15, 5]];
  } else {
    const mp = document.querySelector('#map_points');
    if (!mp) return;
    const points = JSON.parse(mp.textContent);
    const SVGMap = map.querySelector("svg");
    M = points.map(point => {
      const [x, y] = convertLonLatToMap(SVGMap, point.lat, point.lon)
      // 862.5, 315.3
      return [x, y, point.stations_count, point.title]
    });
    E = points.reduce((R, p1, i) => [
      ...R,
      ...points.map((p2, i2) => [i, i2]),
    ], []).filter(([e1, e2]) => e1 < e2);
  }
  const arcs = $('#arcs'), pts = $('#pts');
  const word = n => n === 1 ? 'станція' : (n < 5 ? 'станції' : 'станцій');
  if (arcs) E.forEach(([a, b], i) => {
    const [x1, y1] = M[a], [x2, y2] = M[b];
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', 'arc');
    p.setAttribute('id', 'arc' + i);
    p.setAttribute('d', `M${x1} ${y1} L${x2} ${y2}`);
    arcs.appendChild(p);
    if (!reduce) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', 4);
      c.setAttribute('class', 'spark');
      const am = document.createElementNS(NS, 'animateMotion');
      am.setAttribute('dur', (5 + (i % 4)) + 's');
      am.setAttribute('repeatCount', 'indefinite');
      am.setAttribute('begin', (3 + i * .35) + 's');
      const mp = document.createElementNS(NS, 'mpath');
      mp.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '#arc' + i);
      mp.setAttribute('href', '#arc' + i);
      am.appendChild(mp);
      c.appendChild(am);
      c.setAttribute('opacity', 0);
      arcs.appendChild(c);
      am.addEventListener('beginEvent', () => c.setAttribute('opacity', 1));
    }
  });
  if (pts) M.forEach(([x, y, n, name], i) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'pt');
    g.style.setProperty('--d', (i * .09) + 's');
    g.style.setProperty('--hd', (i * .2) + 's');
    // іконка станції: маленький контейнер з тінню; число станцій у точці — біла позначка
    g.innerHTML = `<circle class="halo" cx="${x}" cy="${y}" r="20.5"/>`
      + `<image href="${map.dataset.imageStationIcon}" x="${x - 38.8}" y="${y - 21}" width="77.5" height="42"/>`
      + (n > 1 ? `<circle cx="${x + 18.4}" cy="${y - 24.8}" r="12" fill="#fff"/><text x="${x + 18.4}" y="${y - 24.8}">${n}</text>` : '');
    g.addEventListener('mouseenter', () => showTip(g, name, n));
    g.addEventListener('mouseleave', hideTip);
    pts.appendChild(g);
  });
  const tip = $('#tip'), scene = $('#scene');

  function showTip(g, name, n) {
    const r = g.querySelector('image').getBoundingClientRect(), s = scene.getBoundingClientRect();
    tip.querySelector('b').textContent = name;
    tip.querySelector('span').textContent = n + ' ' + word(n);
    tip.style.left = (r.left + r.width / 2 - s.left) + 'px';
    tip.style.top = (r.top - s.top - 6) + 'px';
    tip.classList.add('on');
  }

  function hideTip() {
    tip.classList.remove('on');
  }
}

// послідовність першого екрана
function init_animation_screen() {
  requestAnimationFrame(() => document.body.classList.add('loaded'));
  const map = $('#map');
  if (map) {
    setTimeout(() => map.classList.add('pts-on'), reduce ? 0 : 1600);
    setTimeout(() => map.classList.add('arcs-on'), reduce ? 0 : 2600);
  }
  document.querySelectorAll('#hero .rv').forEach(el => el.classList.add('in'));
}

// лічильники
function init_counters() {
  const fmt = n => Math.round(n).toLocaleString(document.documentElement.lang);

  function count(el, from, to, dur = 1400, formatter = fmt) {
    if (reduce) {
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    const tick = t => {
      const k = Math.min(1, (t - t0) / dur);
      if (el) el.textContent = formatter(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  setTimeout(() => document.querySelectorAll('.stats b[data-to]').forEach((b, i) => setTimeout(() => count(b, 0, +b.dataset.to), i * 120)), reduce ? 0 : 900);
  const cnum = $('#cnum');
  if (cnum) {
    // лічильник на карті одразу рахує загальну кількість води всіх станцій
    const mlnsFmt = n => (Math.round(n / 100000) / 10).toLocaleString(document.documentElement.lang);
    setTimeout(() => count(cnum, 0, cnum.dataset.to, 1800, mlnsFmt), reduce ? 0 : 1700);
  }
}

// бульбашки у воді
function init_bublles() {
  if (!reduce) document.querySelectorAll('.bubbles').forEach((bb, k) => {
    for (let i = 0; i < (k ? 9 : 16); i++) {
      const b = document.createElement('i');
      b.className = 'bubble';
      const s = 4 + Math.random() * 8;
      Object.assign(b.style, {
        left: (k ? 12 : 0) + Math.random() * (k ? 82 : 100) + '%',
        width: s + 'px',
        height: s + 'px',
        animationDuration: 9 + Math.random() * 9 + 's',
        animationDelay: -Math.random() * 12 + 's'
      });
      bb.appendChild(b);
    }
  });
}

// кола від курсора на воді
function init_ripples() {
  if (!reduce) document.querySelectorAll('.water').forEach(w => {
    let last = 0;
    w.addEventListener('pointermove', e => {
      const now = performance.now();
      if (now - last < 120) return;
      last = now;
      const r = w.getBoundingClientRect(), ring = document.createElement('i');
      ring.className = 'ripple';
      ring.style.left = (e.clientX - r.left) + 'px';
      ring.style.top = (e.clientY - r.top) + 'px';
      w.appendChild(ring);
      ring.addEventListener('animationend', () => ring.remove());
    });
  });
}

function init_footer() {
// великий напис у футері — легкий паралакс
  const big = $('#big');
// розмір шрифту підганяємо під ширину контейнера, щоб напис займав рівно рядок
  const fitBig = () => {
    big.style.fontSize = '100px';
    big.style.fontSize = (100 * (big.parentElement.clientWidth - 80) / big.scrollWidth).toFixed(1) + 'px';
  };
  document.fonts.ready.then(fitBig);
  addEventListener('resize', fitBig);
// під час прокрутки напис «доїжджає» на місце: зсув зменшується до нуля, коли футер повністю на екрані
  if (!reduce) addEventListener('scroll', () => {
    const r = big.getBoundingClientRect();
    const k = Math.max(0, Math.min(1, (r.top - (innerHeight - r.height - 40)) / 400));
    big.style.transform = `translateX(${(k * 90).toFixed(1)}px)`;
  }, {passive: true});
}

// модалка «Напишіть нам»
function init_modal() {
  const openM = (mdl) => {
    const mbox = mdl.querySelector('.mbox');
    mbox.classList.remove('sent');
    mdl.classList.add('open');
    setTimeout(() => mbox.focus(), 300);
  };

  const closeM = (mdl) => () => mdl.classList.remove('open');

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-modal-open]');
    if (trigger) {
      event.stopPropagation();
      event.preventDefault();
      const selector = trigger.dataset.modalOpen;
      const element = document.querySelector(selector);
      openM(element);
    }
  });
  document.querySelectorAll('[data-bs-dismiss="modal"]').forEach((closeButton) => {
    const modal = closeButton.closest('[role="dialog"]');
    closeButton.addEventListener('click', closeM(modal));
    modal.addEventListener('click', e => {
      if (e.target === modal) closeM();
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape') closeM(modal)();
    });
  });
  $('#mform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const response = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    if (response.redirected) {
      const mbox = form.closest('.mbox');
      mbox.classList.add('sent');
      form.reset();
    } else {
      const data = await response.text();
      form.innerHTML = data;
    }
  });
}

function init_draws() {
  // креслення: підготовка ліній до «прокреслення»
  document.querySelectorAll('.dw').forEach(svg => {
    let i = 0;
    svg.querySelectorAll('path, rect, line, circle').forEach(el => {
      if (el.closest('defs, clipPath')) return;
      const st = el.getAttribute('stroke'), dashed = el.getAttribute('stroke-dasharray');
      if (st && st !== 'none' && !dashed && (!el.getAttribute('fill') || el.getAttribute('fill') === 'none')) {
        el.setAttribute('pathLength', 1);
        el.style.strokeDasharray = 1;
        el.style.strokeDashoffset = 1;
        el.classList.add('ln');
        el.style.setProperty('--ld', (i++ * .015).toFixed(3) + 's');
      } else {
        el.classList.add('fd');
        el.style.setProperty('--ld', (1.1 + Math.random() * .5).toFixed(2) + 's');
      }
    });
  });
}

function init_monitoring_map() {
  // ---- карта «Єдина система»
  const NS = 'http://www.w3.org/2000/svg';
  // координати з макета (кадр карти 1200×552): станції, кількість у точці, центр моніторингу
  const MK = [[313, 131], [435, 283], [336, 363], [299, 136], [482, 298], [543, 163], [374, 293], [351, 356], [381, 338], [365, 357], [314, 234], [253, 169], [359, 120], [435, 74], [546, 226], [498, 251], [591, 236], [326, 138]];
  const BADGES = [[324.5, 119.5, 2], [362.5, 344.5, 2], [554.5, 151.5, 2], [392.5, 326.5, 3]];
  const HUB = [736, 258];
  const sysmap = $('#sysmap');

  (function buildMap() {
    const rays = $('#rays'), mks = $('#mks'), hub = $('#hub');
    if (rays && mks && hub) {
      MK.forEach(([x, y], i) => {
        const dx = HUB[0] - x,
          rd = `M${x} ${y}C${(x + dx * .45).toFixed(1)} ${y} ${(x + dx * .65).toFixed(1)} ${HUB[1]} ${HUB[0]} ${HUB[1]}`;
        const l = document.createElementNS(NS, 'path');
        l.setAttribute('d', rd);
        l.setAttribute('class', 'ray');
        l.setAttribute('pathLength', 1);
        l.style.setProperty('--rd', (i * .05).toFixed(2) + 's');
        rays.appendChild(l);
        if (!reduce) {
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('r', 2.5);
          c.setAttribute('class', 'bit');
          c.innerHTML = `<animateMotion dur="${(2.4 + (i % 5) * .3).toFixed(1)}s" begin="${(2 + i * .15).toFixed(2)}s" repeatCount="indefinite" path="${rd}"/><set attributeName="opacity" to=".9" begin="${(2 + i * .15).toFixed(2)}s"/>`;
          rays.appendChild(c);
        }
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'mk');
        g.style.setProperty('--md', (i * .06).toFixed(2) + 's');
        g.innerHTML = `<circle class="d" cx="${x}" cy="${y}" r="7"/>`;
        mks.appendChild(g);
      });
      BADGES.forEach(([x, y, n], i) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'mk');
        g.style.setProperty('--md', (1 + i * .06).toFixed(2) + 's');
        g.innerHTML = `<circle class="b" cx="${x}" cy="${y}" r="8.5"/><text x="${x}" y="${y}">${n}</text>`;
        mks.appendChild(g);
      });
      hub.innerHTML = [58, 42, 28].map((r, i) => `<circle class="ringc" cx="${HUB[0]}" cy="${HUB[1]}" r="${r}" style="animation-delay:${i * .5}s"/>`).join('') +
        `<circle cx="${HUB[0]}" cy="${HUB[1]}" r="17" fill="#001739" stroke="#fff" stroke-width="3"/><rect x="${HUB[0] - 7}" y="${HUB[1] - 6}" width="14" height="10" rx="1.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M${HUB[0] - 4} ${HUB[1] + 7}h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    }
  })();
  // виноска «Центр моніторингу»: зменшена копія монітора з блоку вище + лінія від хаба (у Києві)
  const gadmonitor = $('.gad.monitor');
  if (gadmonitor) {
    const mm = gadmonitor.cloneNode(true);
    mm.classList.remove('gad');
    mm.removeAttribute('style');
    $('#minimon').appendChild(mm);
  }

}

function init_horizontal_scrollbars() {
  document.querySelectorAll('[data-hscroll]').forEach((container) => {
    const viewport = container.querySelector('[data-hscroll-viewport]');
    const bar = container.querySelector('[data-hscroll-bar]');
    const thumb = container.querySelector('[data-hscroll-thumb]');
    if (!viewport || !bar || !thumb) return;

    const update = () => {
      const clientWidth = viewport.clientWidth;
      const scrollWidth = viewport.scrollWidth;
      const maxScroll = scrollWidth - clientWidth;
      if (maxScroll <= 1) {
        bar.classList.add('is-hidden');
        return;
      }
      bar.classList.remove('is-hidden');
      const trackWidth = bar.clientWidth;
      if (trackWidth <= 0) return;
      const thumbWidth = Math.max(40, Math.min(trackWidth, Math.round(trackWidth * (clientWidth / scrollWidth))));
      const maxThumbX = Math.max(0, trackWidth - thumbWidth);
      const progress = Math.max(0, Math.min(1, viewport.scrollLeft / maxScroll));
      thumb.style.width = `${thumbWidth}px`;
      thumb.style.transform = `translateX(${maxThumbX * progress}px)`;
    };

    viewport.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);

    const imgs = viewport.querySelectorAll('img');
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(viewport);
      imgs.forEach((img) => ro.observe(img));
    }
    imgs.forEach((img) => img.addEventListener('load', update));

    update();
    requestAnimationFrame(update);

    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startScrollLeft = 0;

    bar.addEventListener('pointerdown', (e) => {
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      if (maxScroll <= 1) return;
      e.preventDefault();
      const rect = bar.getBoundingClientRect();
      const thumbWidth = thumb.getBoundingClientRect().width;
      const maxThumbX = Math.max(1, rect.width - thumbWidth);
      if (e.target !== thumb) {
        const targetThumbX = Math.max(0, Math.min(maxThumbX, e.clientX - rect.left - thumbWidth / 2));
        viewport.scrollLeft = (targetThumbX / maxThumbX) * maxScroll;
      }
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startScrollLeft = viewport.scrollLeft;
      bar.classList.add('is-dragging');
      try {
        bar.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    bar.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      if (maxScroll <= 1) return;
      const rect = bar.getBoundingClientRect();
      const thumbWidth = thumb.getBoundingClientRect().width;
      const maxThumbX = Math.max(1, rect.width - thumbWidth);
      const dx = e.clientX - startX;
      viewport.scrollLeft = Math.max(0, Math.min(maxScroll, startScrollLeft + (dx / maxThumbX) * maxScroll));
    });

    const stopDrag = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      bar.classList.remove('is-dragging');
      try {
        bar.releasePointerCapture(e.pointerId);
      } catch (_) {}
    };

    bar.addEventListener('pointerup', stopDrag);
    bar.addEventListener('pointercancel', stopDrag);
  });
}

init_header();
init_menu();
init_scrolls();
init_maps();
init_animation_screen();
init_counters();
init_bublles();
init_ripples();
init_draws();
init_footer();
init_modal()
init_monitoring_map();
init_horizontal_scrollbars();