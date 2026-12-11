(() => {
  'use strict';
  const puzzles = window.LOGIKON_HOLIDAY_PUZZLES;
  const dates = puzzles.map((_, i) => new Date(Date.UTC(2026, 11, 11 + i)).toISOString().slice(0, 10));
  const [start, finish] = [dates[0], dates.at(-1)];
  const clock = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Sofia', year:'numeric', month:'2-digit', day:'2-digit'});
  const today = () => clock.format(new Date());
  const active = (d = today()) => d >= start && d <= finish;
  const newYear = d => d >= '2027-01-01' && d <= finish;
  const key = 'logikon_holiday_2026_';
  const get = (k, fallback) => {try {return JSON.parse(localStorage.getItem(key+k)) ?? fallback;} catch {return fallback;}};
  const save = (k,v) => {try {localStorage.setItem(key+k, JSON.stringify(v));} catch {}};
  const icon = ['🎁','❄️','🔔','✉️','🎀','🍪','🦌','⭐','🧤','🕯️','🛷','🧭'];
  const dateLabel = d => Number(d.slice(8)) + (newYear(d) ? ' януари' : ' декември');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const tracks = [
    ['bells', 'Коледни звънчета'],
    ['night', 'Тиха нощ'],
    ['midnight', 'След полунощ']
  ];
  let selected = null, banner, backdrop, particles, audio, track, playing = false, change = 0, lastDate, effectTimer, slowMode = get('motion', true) === false;
  const savedTrack = get('track', 'bells');
  track = tracks.some(([id]) => id === savedTrack) ? savedTrack : 'bells';
  const storedStars = get('stars', []);
  const solved = new Set(Array.isArray(storedStars) ? storedStars.filter(x => dates.includes(x)) : []);
  const effectEnabled = () => !slowMode && !media.matches && !document.hidden && !document.fullscreenElement;
  const root = document.getElementById('app');

  function animation(type) {
    if (!active() || !effectEnabled()) return;
    if (type === 'sleigh' || type === 'elves') {
      const cls = type === 'sleigh' ? 'lg-sleigh' : 'lg-elf-parade';
      if (particles.querySelector('.'+cls)) return;
      const el = document.createElement('img');
      el.className = cls;
      el.src = type === 'sleigh' ? 'holiday-sleigh.svg' : 'holiday-elves.svg';
      el.alt = '';
      el.draggable = false;
      particles.append(el);
      setTimeout(() => el.remove(), 6400);
    } else {
      particles.querySelectorAll('.lg-spark').forEach(el => el.remove());
      for (let i=0; i<18; i++) {
        const el = document.createElement('i');
        const angle = 2*Math.PI*i/18;
        const radius = 65 + Math.random()*110;
        el.className = 'lg-spark';
        el.style.setProperty('--dx', Math.round(Math.cos(angle)*radius)+'px');
        el.style.setProperty('--dy', Math.round(Math.sin(angle)*radius)+'px');
        el.style.setProperty('--color', ['#f9d880','#fff','#80e1bd','#f68e85'][i%4]);
        particles.append(el);
        setTimeout(() => el.remove(), 1200);
      }
    }
  }

  function showSnow() {
    if (!particles) return;
    particles.replaceChildren();
    if (slowMode || media.matches) return;
    for (let i=0; i<20; i++) {
      const flake = document.createElement('i');
      flake.className = 'lg-flake';
      flake.style.cssText = '--x:'+(i*29%101)+'%;--size:'+(3+i%4)+'px;--delay:-'+i*1.12+'s;--duration:'+(9+i%9)+'s';
      particles.append(flake);
    }
  }

  function syncPlay() {
    const b = banner?.querySelector('[data-music]');
    if (!b) return;
    b.textContent = playing ? '⏸ Пауза' : '♫ Пусни музика';
    b.setAttribute('aria-pressed', String(playing));
  }

  async function play() {
    const version = ++change;
    const message = banner.querySelector('.lg-audio-note');
    message.textContent = '';
    try {
      await audio.play();
      if (version === change) {playing = true; syncPlay();}
    } catch (e) {
      if (version !== change) return;
      playing = false;
      syncPlay();
      if (e.name !== 'AbortError') message.textContent = 'Музиката не се зареди. Опитай пак.';
    }
  }

  function updateBanner(d) {
    banner.classList.toggle('lg-new-year', newYear(d));
    banner.querySelector('.lg-banner-title').textContent = newYear(d) ? 'Честита Нова година!' : 'Коледа в Логикон';
    banner.querySelector('.lg-banner-copy').textContent = newYear(d) ? '2027 започва с три финални загадки.' : '24 загадки. Една звезда за всяко решение.';
    banner.querySelector('[data-spark]').hidden = !newYear(d);
  }

  function mount(d) {
    document.body.classList.add('lg-holiday');
    backdrop = document.createElement('div');
    backdrop.className = 'lg-holiday-backdrop';
    backdrop.setAttribute('aria-hidden','true');
    backdrop.innerHTML = '<span class="lg-winter-left"></span><span class="lg-winter-right"></span>';
    document.body.prepend(backdrop);
    particles = document.createElement('div');
    particles.className = 'lg-holiday-particles';
    particles.setAttribute('aria-hidden','true');
    document.body.append(particles);
    showSnow();
    audio = new Audio('holiday-audio/'+track+'.mp3');
    audio.preload = 'none';
    audio.loop = true;
    audio.volume = .35;
    banner = document.createElement('section');
    banner.className = 'lg-holiday-banner';
    banner.setAttribute('aria-label','Празничен режим');
    banner.innerHTML = `
      <div class="lg-banner-main">
        <div class="lg-banner-kicker">✦ ПРАЗНИЧНО ИЗДАНИЕ · ДО 3 ЯНУАРИ</div>
        <p class="lg-banner-title"></p><p class="lg-banner-copy"></p>
        <button type="button" class="lg-gold" data-page="holiday">🎁 Отвори календара</button>
      </div>
      <div class="lg-banner-controls">
        <label><span>Празнична музика</span><select aria-label="Избери празнична мелодия">${tracks.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
        <div class="lg-controls-row"><button type="button" data-music aria-pressed="false"></button></div>
        <div class="lg-controls-row"><button type="button" data-sleigh aria-label="Пусни шейната">🎅 Шейна</button><button type="button" data-elves aria-label="Покажи елфите">🎁 Елфи</button><button type="button" data-spark hidden aria-label="Пусни новогодишни искри">✨ Искри</button><button type="button" data-motion aria-pressed="true" aria-label="Движещи се ефекти">❄ Ефекти</button></div>
        <small class="lg-audio-note" role="status"></small>
      </div>`;
    root.before(banner);
    const select = banner.querySelector('select');
    select.value = track;
    select.addEventListener('change', () => {
      const resume = playing || !audio.paused;
      track = select.value;
      save('track', track);
      ++change;
      audio.src = 'holiday-audio/'+track+'.mp3';
      if (resume) play();
    });
    banner.querySelector('[data-music]').onclick = () => {
      if (playing || !audio.paused) {++change; audio.pause(); playing = false; syncPlay();}
      else play();
    };
    const mode = banner.querySelector('[data-motion]');
    const setMotionLabel = () => {
      mode.setAttribute('aria-pressed', String(!slowMode && !media.matches));
      mode.disabled = media.matches;
      banner.querySelectorAll('[data-sleigh],[data-elves],[data-spark]').forEach(b=>b.disabled=slowMode||media.matches);
    };
    mode.onclick = () => {slowMode = !slowMode; save('motion', !slowMode); setMotionLabel(); showSnow();};
    banner.querySelector('[data-sleigh]').onclick = () => animation('sleigh');
    banner.querySelector('[data-elves]').onclick = () => animation('elves');
    banner.querySelector('[data-spark]').onclick = () => animation('spark');
    media.addEventListener('change', motionChanged);
    setMotionLabel(); syncPlay(); updateBanner(d);
    let effectIndex = 0;
    effectTimer = setInterval(() => {
      if (!effectEnabled()) return;
      const sequence = newYear(today()) ? ['sleigh','elves','spark'] : ['sleigh','elves'];
      animation(sequence[(effectIndex++) % sequence.length]);
    }, 42000);
    function motionChanged() {if (banner) {setMotionLabel(); showSnow();}}
    banner.stopMediaListener = () => media.removeEventListener('change', motionChanged);
  }

  function render(focusQuestion = false) {
    const d = today();
    if (!active(d)) return;
    const available = dates.filter(x=>x<=d);
    if (!selected || !available.includes(selected)) selected = d;
    const solvedCount = available.filter(x=>solved.has(x)).length;
    const question = puzzles[dates.indexOf(selected)];
    const [title, prompt, options, correct, explanation] = question;
    const done = solved.has(selected);
    root.innerHTML = `
      <section class="lg-calendar" aria-labelledby="lg-calendar-title">
        <div class="lg-calendar-head">
          <div><p class="lg-kicker">КОЛЕДНО ПРИКЛЮЧЕНИЕ · 11.12–03.01</p>
          <h1 id="lg-calendar-title">Шейната на Логикон</h1>
          <p>Помогни на Дядо Коледа да запали звездите над работилницата. Всяка дата крие по една логическа загадка. Пропуснатите дни остават достъпни до 3 януари.</p></div>
          <div class="lg-progress"><strong>⭐ ${solvedCount} / ${dates.length}</strong><progress value="${solvedCount}" max="${dates.length}" aria-label="Събрани звезди"></progress><small>Напредъкът се пази в този браузър.</small></div>
        </div>
        ${solvedCount === dates.length ? '<p class="lg-complete">🏆 Всички звезди светят! Спечели значката „Пазител на празника“.</p>' : ''}
        <div class="lg-calendar-body">
          <div class="lg-doors" aria-label="Дати в календара">
            ${dates.map((dt,i) => {
              const locked = dt>d, finished = !locked && solved.has(dt);
              const label = dateLabel(dt) + (finished ? ', решено' : locked ? ', заключено' : ', отворено');
              return `<button type="button" data-door="${dt}" class="lg-door${newYear(dt)?' lg-january':''}${finished?' lg-solved':''}" aria-label="${label}" ${dt===d?'aria-current="date"':''} aria-pressed="${dt===selected}" ${locked?'disabled':''}>
                  <span aria-hidden="true">${finished?'⭐':locked?'🔒':icon[i%icon.length]}</span>
                  <strong>${Number(dt.slice(8))}</strong><small>${newYear(dt)?'ЯНУ':'ДЕК'}</small>
                </button>`;
            }).join('')}
          </div>
          <article class="lg-question" aria-labelledby="lg-puzzle-title">
            <p class="lg-kicker">${dateLabel(selected)}${newYear(selected)?' · НОВОГОДИШЕН ФИНАЛ':''}</p>
            <h2 tabindex="-1" id="lg-puzzle-title">${title}</h2><p>${prompt}</p>
            <div class="lg-answers" aria-label="Възможни отговори">
              ${options.map((option,i)=>`<button type="button" data-answer="${i}" ${done?'disabled':''} class="${done&&i===correct?'lg-correct':''}"><span>${['А','Б','В','Г'][i]}</span>${option}</button>`).join('')}
            </div>
            <p class="lg-feedback${done?' lg-win':''}" role="status" tabindex="-1">${done?'⭐ Вярно! '+explanation:'Избери отговор. При грешка можеш да опиташ пак.'}</p>
          </article>
        </div>
      </section>`;
    if (focusQuestion) root.querySelector('#lg-puzzle-title').focus();
  }

  root.addEventListener('click', e => {
    const door = e.target.closest('[data-door]');
    const answer = e.target.closest('[data-answer]');
    const d = today();
    if (!active(d) || (!door && !answer)) return;
    if (door && dates.includes(door.dataset.door) && door.dataset.door <= d) {
      selected = door.dataset.door;
      render(true);
    }
    if (!answer || answer.disabled || !dates.includes(selected) || selected>d || solved.has(selected)) return;
    if (+answer.dataset.answer !== puzzles[dates.indexOf(selected)][3]) {
      answer.classList.add('lg-try');
      answer.disabled = true;
      root.querySelector('.lg-feedback').textContent = 'Не е този отговор. Опитай с друг.';
      root.querySelector('.lg-answers button:not(:disabled)')?.focus({preventScroll:true});
      return;
    }
    solved.add(selected);
    save('stars', [...solved]);
    render();
    root.querySelector('.lg-feedback').focus({preventScroll:true});
    animation('spark');
  });

  function refresh() {
    const d = today();
    if (d === lastDate) return;
    lastDate = d;
    if (active(d)) {
      if (!banner) mount(d);
      else updateBanner(d);
      if (root.querySelector('.lg-calendar')) render();
    } else if (banner) {
      ++change; audio.pause(); playing = false;
      clearInterval(effectTimer); banner.stopMediaListener();
      banner.remove(); particles.remove(); backdrop.remove(); banner = particles = backdrop = null;
      document.body.classList.remove('lg-holiday');
      if (root.querySelector('.lg-calendar')) navigate('home');
    }
  }
  window.logikonHoliday = {active, render};
  refresh();
  if (active() && location.hash === '#holiday') navigate('holiday');
  setInterval(refresh, 15000);
  document.addEventListener('visibilitychange', refresh);
})();
