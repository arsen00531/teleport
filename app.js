(() => {
  const appRoot = document.getElementById('appRoot');
  const toastEl = document.getElementById('toast');
  const transitOverlay = document.getElementById('transitOverlay');
  const resetBtn = document.getElementById('moderatorResetBtn');

  const state = {
    screen: 'map',
    mapFocus: 't1', // 't1' | 't4' | 't9'
    mapZoom: 1,
    activeTab: 'map', // 'map' | 'routes' | 'trips' | 'profile'
    receiptReturnScreen: 'arrived',
    queueSeconds: 127, // 2:07
    stationSeconds: 27, // 00:27
    ratedGate: false,
  };

  let timerInterval = null;
  let toastTimeout = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function format00SS(sec) {
    return `00:${String(sec).padStart(2, '0')}`;
  }

  function stopTimers() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startScreenTimers() {
    stopTimers();
    if (state.screen === 'queue') {
      timerInterval = setInterval(() => {
        if (state.queueSeconds > 5) state.queueSeconds -= 1;
        const el = document.getElementById('queueTimerText');
        if (el) el.textContent = `До конца слота ${formatMMSS(state.queueSeconds)}`;
      }, 1000);
    } else if (state.screen === 'at-station') {
      timerInterval = setInterval(() => {
        state.stationSeconds = state.stationSeconds > 1 ? state.stationSeconds - 1 : 27;
        const el = document.getElementById('stationTimerText');
        const bar = document.getElementById('stationProgressBar');
        if (el) el.textContent = format00SS(state.stationSeconds);
        if (bar) bar.style.width = `${Math.max(8, (state.stationSeconds / 30) * 100)}%`;
      }, 1000);
    }
  }

  function goTo(screen, opts = {}) {
    if (opts.receiptReturnScreen) state.receiptReturnScreen = opts.receiptReturnScreen;
    if (opts.mapFocus) state.mapFocus = opts.mapFocus;
    if (screen === 'queue') state.queueSeconds = 127;
    if (screen === 'at-station') state.stationSeconds = 27;
    state.screen = screen;
    render();
    startScreenTimers();
  }

  function resetAll() {
    stopTimers();
    state.screen = 'map';
    state.mapFocus = 't1';
    state.mapZoom = 1;
    state.activeTab = 'map';
    state.receiptReturnScreen = 'arrived';
    state.queueSeconds = 127;
    state.stationSeconds = 27;
    state.ratedGate = false;
    render();
    showToast('Сценарий сброшен на стартовый экран');
  }

  function topBarHeader(title, backTarget, closeTarget) {
    return `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" data-go="${backTarget}" aria-label="Назад">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <span class="brand-mark"><span class="lime-sq"></span>${title}</span>
        </div>
        <div class="top-bar-right">
          <span class="status-pill"><span class="lime-sq" style="width:5px;height:5px;"></span>RU-MOW<br/>ОНЛАЙН</span>
          <button class="icon-btn circle-fill" data-toast="Профиль пассажира (демо)" aria-label="Профиль">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.33 0-8 2.17-8 5v1h16v-1c0-2.83-3.67-5-8-5z"/></svg>
          </button>
          <button class="icon-btn" data-go="${closeTarget}" aria-label="Закрыть">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </header>
    `;
  }

  function renderMapScreen() {
    if (state.activeTab !== 'map') {
      const titles = {
        routes: ['МАРШРУТЫ', 'Сохранённый маршрут: Тверская Т1 → Сколково Т4 (380 ₽). Вернитесь на карту для запуска поездки.'],
        trips: ['ПОЕЗДКИ', 'История поездок пока пуста. После завершения квантового транзита здесь появится квитанция #TLP-9941.'],
        profile: ['ПРОФИЛЬ', 'FaceID / Биометрия привязана. Основной способ оплаты: Mir Pay •••• 8412.'],
      };
      const [t, desc] = titles[state.activeTab];
      return `
        <header class="top-bar">
          <span class="brand-mark"><span class="lime-sq"></span>TELEPORT</span>
          <button class="icon-btn circle-fill" data-tab="map" aria-label="На карту">✕</button>
        </header>
        <div class="scroll-body">
          <h1 class="screen-title">${t}</h1>
          <div class="card">
            <p style="font-size:13.5px;line-height:1.5;color:#cbd5e1;margin-bottom:16px;">${desc}</p>
            <button class="btn-primary" data-tab="map">ВЕРНУТЬСЯ НА КАРТУ →</button>
          </div>
        </div>
        ${renderTabBar()}
      `;
    }

    const t4Active = state.mapFocus === 't4';
    const t9Active = state.mapFocus === 't9';

    return `
      <header class="top-bar">
        <span class="brand-mark"><span class="lime-sq"></span>TELEPORT</span>
        <button class="icon-btn circle-fill" data-tab="profile" aria-label="Профиль">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.33 0-8 2.17-8 5v1h16v-1c0-2.83-3.67-5-8-5z"/></svg>
        </button>
      </header>

      <div class="scroll-body" style="padding-top:4px;">
        <h1 class="screen-title">КУДА ЕДЕМ?</h1>

        <div class="search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
          <div class="search-input-wrap" data-toast="В прототипе направление предзаполнено: Сколково Т4">
            <span class="label-xs">КУДА</span>
            <div class="search-value">Москва-Сити, Сколково...</div>
          </div>
          <button class="btn-small-dark" data-go="slot-expired">ВЫБРАТЬ</button>
        </div>

        <div class="map-viewport">
          <div class="map-canvas" style="transform: scale(${state.mapZoom});">
            <svg class="map-grid-svg" viewBox="0 0 360 280" preserveAspectRatio="none">
              <path d="M240 0 L240 110 L110 280" stroke="#182032" stroke-width="1.2" fill="none"/>
              <path d="M0 130 L360 130" stroke="#121826" stroke-width="1" fill="none"/>
              <path d="M12 248 L125 148 L295 148 L360 198" stroke="#5b21b6" stroke-width="1.4" stroke-dasharray="4 5" fill="none"/>
              <circle cx="52" cy="48" r="2.2" fill="#334155"/>
              <circle cx="72" cy="240" r="2.2" fill="#334155"/>
            </svg>

            <!-- Статичные метки альтернативных станций (для проверки гипотезы H1) -->
            <div class="map-label-static" style="right:14px; top:48px; text-align:right;">
              <div class="map-tag ${t4Active ? 'active' : ''}">Т4 БЕЛОРУССКАЯ <span style="width:5px;height:5px;background:#fff;display:inline-block;"></span></div>
              <div class="map-sub">8 МИН ПЕШКОМ</div>
            </div>

            <div class="map-label-static" style="left:18px; top:82px;">
              <div class="map-tag ${t9Active ? 'active' : ''}"><span style="width:5px;height:5px;background:#fff;display:inline-block;"></span> Т9 СИТИ-ТЕРМИНАЛ</div>
              <div class="map-sub">18 МИН ПЕШКОМ</div>
            </div>

            <div class="user-dot"></div>
            <div class="user-here-badge">ВЫ ЗДЕСЬ: ТВЕРСКАЯ, 12</div>

            <button class="pin-t1" data-focus="t1" title="Сфокусироваться на Т1 Тверская">
              <span class="pin-t1-num">01</span>
              <span class="pin-t1-text"><span class="lime-sq"></span><span>Т1<br/>ТВЕРСКАЯ</span></span>
            </button>
          </div>

          <div class="map-zoom">
            <button class="zoom-btn" id="zoomInBtn" aria-label="Приблизить">+</button>
            <button class="zoom-btn" id="zoomOutBtn" aria-label="Отдалить">−</button>
          </div>
        </div>

        <div class="card">
          <div class="label-xs" style="color:var(--lime);display:flex;align-items:center;gap:6px;margin-bottom:6px;">
            <span class="lime-sq"></span>РЕКОМЕНДУЕМ
          </div>
          <div style="font-family:var(--font-display);font-size:21px;letter-spacing:0.02em;">Т1 ТВЕРСКАЯ</div>
          <div class="metrics-row">
            <div>
              <div class="label-xs">ПЕШКОМ</div>
              <div class="metric-val">2 МИН</div>
            </div>
            <div>
              <div class="label-xs">В ОЧЕРЕДИ</div>
              <div class="metric-val">1 ЧЕЛ.</div>
            </div>
          </div>
          <button class="btn-primary" data-go="slot-expired">МАРШРУТ ЧЕРЕЗ Т1 →</button>
        </div>

        <div class="alt-stations">
          <button class="alt-card ${t4Active ? 'selected' : ''}" data-focus="t4">
            <div>
              <div class="label-xs" style="font-size:8.5px;">ПОКАЗАТЬ НА КАРТЕ</div>
              <div class="alt-card-name">Т4<br/>БЕЛОРУССКАЯ</div>
            </div>
            <span class="alt-card-time">8 МИН</span>
          </button>
          <button class="alt-card ${t9Active ? 'selected' : ''}" data-focus="t9">
            <div>
              <div class="label-xs" style="font-size:8.5px;">ПОКАЗАТЬ НА КАРТЕ</div>
              <div class="alt-card-name">Т9 СИТИ-<br/>ТЕРМИНАЛ</div>
            </div>
            <span class="alt-card-time">18 МИН</span>
          </button>
        </div>
      </div>

      ${renderTabBar()}
    `;
  }

  function renderTabBar() {
    const items = [
      { id: 'map', label: 'КАРТА', icon: '<path d="M21 3L3 10.5l7.5 2.5L13 20.5 21 3z"/>' },
      { id: 'routes', label: 'МАРШРУТЫ', icon: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M6 8.5V15a3 3 0 0 0 3 3h6.5"/>' },
      { id: 'trips', label: 'ПОЕЗДКИ', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
      { id: 'profile', label: 'ПРОФИЛЬ', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.3 3.6-5 8-5s8 1.7 8 5"/>' },
    ];
    return `
      <nav class="tab-bar">
        ${items.map(it => `
          <button class="tab-btn ${state.activeTab === it.id ? 'active' : ''}" data-tab="${it.id}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${it.icon}</svg>
            <span>${it.label}</span>
          </button>
        `).join('')}
      </nav>
    `;
  }

  function renderSlotExpired() {
    return `
      ${topBarHeader('БРОНИРОВАНИЕ', 'map', 'map')}
      <div class="scroll-body">
        <h1 class="screen-title">СЛОТ ИСТЁК</h1>
        <button class="btn-primary" data-go="new-slot" style="margin-bottom:14px;">ВЫБРАТЬ НОВЫЙ СЛОТ</button>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="label-xs" style="color:#93c5fd;">МАРШРУТ TL-049</span>
            <span class="label-xs" style="color:var(--purple-soft);display:inline-flex;align-items:center;gap:5px;"><span class="purple-sq"></span>ПРЯМОЙ ТРАНЗИТ</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
            <span class="lime-sq"></span>
            <div>
              <div class="label-xs">ОТПРАВЛЕНИЕ</div>
              <div style="font-family:var(--font-display);font-size:15px;">ТВЕРСКАЯ Т1</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
            <span class="blue-sq"></span>
            <div>
              <div class="label-xs">НАЗНАЧЕНИЕ</div>
              <div style="font-family:var(--font-display);font-size:15px;">СКОЛКОВО Т4</div>
            </div>
          </div>
          <div style="background:#0c0f17;padding:10px 12px;border:1px solid #1b2232;">
            <div class="label-xs">ПРЕДЫДУЩИЙ СЛОТ</div>
            <div style="font-family:var(--font-display);font-size:18px;margin-top:2px;">10:17</div>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="label-xs">ЦЕНА МАРШРУТА</span>
            <span class="label-xs">ТАРИФ: ГОРОД-ЭКСПРЕСС</span>
          </div>
          <div style="font-family:var(--font-display);font-size:30px;margin:6px 0 10px;">380 ₽</div>
          <div style="background:#171c28;padding:8px 10px;font-family:var(--font-mono);font-size:9.5px;color:#94a3b8;line-height:1.35;">
            ВКЛЮЧАЕТ НДС 20% И<br/>ТЕРМИНАЛЬНЫЙ СБОР
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="label-xs">ВХОД НА СТАНЦИЮ</span>
            <span class="label-xs" style="color:#e2e8f0;">СЛОТ ЗАКРЫТ</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;margin-bottom:14px;">ТЕРМИНАЛ 1 · ШЛЮЗ А-2 · КАПСУЛА 04</div>
          <div style="margin-bottom:12px;">
            <div class="label-xs" style="margin-bottom:4px;">ИДЕНТИФИКАЦИЯ</div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#cbd5e1;">
              <span><span style="color:var(--lime);margin-right:6px;">✔</span>FaceID / Биометрия привязана</span>
              <span style="color:var(--text-muted);">🔒</span>
            </div>
          </div>
          <div>
            <div class="label-xs" style="margin-bottom:6px;">СПОСОБ ОПЛАТЫ</div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:13px;color:#cbd5e1;">💳 Mir Pay •••• 8412</span>
              <button class="btn-small-dark" data-toast="Привязана основная карта Mir Pay •••• 8412">ИЗМЕНИТЬ</button>
            </div>
          </div>
        </div>

        <button class="text-link-center" data-go="map">ИЗМЕНИТЬ МАРШРУТ</button>
      </div>
    `;
  }

  function renderNewSlot() {
    return `
      <div class="centered-screen">
        <div class="brand-small">TELEPORT</div>
        <h1 class="modal-title">ВЫБЕРИТЕ НОВЫЙ СЛОТ</h1>
        <p class="modal-desc">Т1 Тверская → Сколково Т4<br/>Прямой маршрут · 380 ₽</p>
        <div class="stack-btns">
          <button class="btn-primary" data-go="queue">Подтвердить слот 10:19</button>
          <button class="btn-secondary" data-go="slot-expired">Вернуться к бронированию</button>
        </div>
      </div>
    `;
  }

  function renderQueue() {
    return `
      ${topBarHeader('ОЧЕРЕДЬ', 'slot-expired', 'map')}
      <div class="scroll-body">
        <div class="card">
          <div style="font-family:var(--font-display);font-size:21px;line-height:1.15;">Перед вами 2 человека</div>
          <div id="queueTimerText" style="font-family:var(--font-mono);font-size:13px;color:#cbd5e1;margin-top:4px;">До конца слота ${formatMMSS(state.queueSeconds)}</div>

          <!-- Не кликабельный синий инфоблок (проверка H3) -->
          <div class="info-banner-blue">
            <div style="font-size:20px;line-height:1;">🚪</div>
            <div>
              <div class="info-banner-title">Пройдите в зону ожидания</div>
              <div class="info-banner-sub">Подойдите к турникету, когда появится приглашение.</div>
            </div>
          </div>
        </div>

        <button class="btn-primary" data-go="navigate-gate" style="margin-bottom:12px;">ОТКРЫТЬ МАРШРУТ К ШЛЮЗУ →</button>

        <div class="card">
          <button class="text-link-center" style="padding:2px 0 12px;color:#cbd5e1;" data-toast="Перенос слота на +5 мин недоступен в демо-режиме">
            ⏱ ЗАДЕРЖКА? ПЕРЕНЕСТИ СЛОТ НА +5 МИН
          </button>
          <button class="gate-card-clickable" data-go="navigate-gate">
            <div>
              <div style="font-family:var(--font-display);font-size:13px;margin-bottom:3px;">Т1 Тверская · шлюз А-2</div>
              <div style="font-size:11.5px;color:var(--text-dim);">120 метров пешком • Платформа 4</div>
            </div>
            <span style="width:32px;height:32px;background:#161d2c;display:inline-flex;align-items:center;justify-content:center;font-size:15px;">↗</span>
          </button>
        </div>

        <div class="card">
          <div style="font-family:var(--font-display);font-size:12.5px;margin-bottom:10px;letter-spacing:0.03em;">ДАЛЕЕ — ПРОХОД ЧЕРЕЗ ТУРНИКЕТ</div>
          <div class="timeline-item done">
            <div style="display:flex;align-items:center;"><span class="step-badge">✓</span>1. Оплата и валидация</div>
            <span class="label-xs" style="color:var(--lime);">ГОТОВО</span>
          </div>
          <!-- Активный некликабельный шаг (проверка H3) -->
          <div class="timeline-item active">
            <div style="display:flex;align-items:center;"><span class="step-badge">02</span>2. К шлюзу А-2</div>
            <span class="label-xs" style="color:#fff;">АКТИВНО</span>
          </div>
          <div class="timeline-item">
            <div style="display:flex;align-items:center;"><span class="step-badge">03</span>3. Проверка биометрии</div>
            <span class="label-xs">ОЖИДАНИЕ</span>
          </div>
          <div class="timeline-item" style="margin-bottom:0;">
            <div style="display:flex;align-items:center;"><span class="step-badge">04</span>4. Квантовый транзит</div>
            <span class="label-xs">4.2 СЕК</span>
          </div>
        </div>

        <div class="card card-tight" style="display:flex;align-items:center;gap:12px;">
          <div style="width:44px;height:44px;background:linear-gradient(135deg,#1d4ed8,#7c3aed);border:1px solid #3b82f6;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:9px;font-weight:700;">ID</div>
          <div style="flex:1;">
            <div style="display:flex;justify-content:space-between;">
              <span class="label-xs" style="color:var(--purple-soft);">ТОКЕН ПРОХОДА</span>
              <span class="label-xs">#TR-88219</span>
            </div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">Криптографический ID активен</div>
            <div style="font-size:11px;color:var(--text-muted);">Действителен для одного транзита</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderNavigateGate() {
    return `
      ${topBarHeader('К ШЛЮЗУ', 'queue', 'map')}
      <div class="scroll-body">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">
            <div>
              <div class="label-xs" style="color:var(--purple-soft);margin-bottom:4px;">СЛЕДУЮЩИЙ МАНЕВР</div>
              <div style="font-family:var(--font-display);font-size:18px;line-height:1.2;">ЧЕРЕЗ 60 М<br/>ПОВЕРНИТЕ НАПРАВО</div>
            </div>
            <div style="width:40px;height:40px;background:var(--purple);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">↱</div>
          </div>
          <div style="background:#171c29;padding:10px 12px;font-size:12.5px;color:#cbd5e1;display:flex;align-items:center;gap:8px;">
            <span>➤</span> Вход в подземный павильон
          </div>
        </div>

        <div class="card" style="padding:0;overflow:hidden;position:relative;height:215px;background:#080a0f;">
          <div style="position:absolute;top:10px;left:10px;background:#141925;padding:4px 8px;font-family:var(--font-mono);font-size:10px;display:inline-flex;align-items:center;gap:5px;z-index:2;">
            <span class="lime-sq"></span>ШЛЮЗ А-2
          </div>
          <svg viewBox="0 0 340 215" style="width:100%;height:100%;">
            <rect x="25" y="25" width="70" height="55" fill="#0f131d"/>
            <rect x="115" y="20" width="85" height="65" fill="#0f131d"/>
            <rect x="220" y="15" width="90" height="75" fill="#0f131d"/>
            <path d="M64 170 L168 170 L168 82 L272 82 L272 48" stroke="#0059ff" stroke-width="4" fill="none" stroke-linecap="square"/>
            <circle cx="64" cy="170" r="10" fill="rgba(0,89,255,0.28)" stroke="#0059ff" stroke-width="2"/>
            <circle cx="64" cy="170" r="4" fill="#fff"/>
            <circle cx="272" cy="48" r="10" fill="rgba(180,255,0,0.18)" stroke="#b4ff00" stroke-width="2"/>
            <rect x="269" y="45" width="6" height="6" fill="#b4ff00"/>
          </svg>
          <div style="position:absolute;right:10px;bottom:10px;background:#141925;padding:5px 9px;font-family:var(--font-mono);font-size:10px;color:#e2e8f0;">
            <span style="color:var(--lime);margin-right:5px;">▮▮</span>СТАНЦИЯ ТВЕРСКАЯ Т1
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:10px;margin-bottom:12px;">
          <div class="card" style="margin-bottom:0;">
            <div class="label-xs">ДО ШЛЮЗА</div>
            <div style="font-family:var(--font-display);font-size:19px;margin-top:8px;">120 м · 2 мин</div>
          </div>
          <div class="card" style="margin-bottom:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="label-xs">СЛОТ</span>
              <span class="lime-sq" style="width:5px;height:5px;"></span>
            </div>
            <div style="font-family:var(--font-display);font-size:20px;color:var(--lime);margin-top:6px;">10:19</div>
            <div class="label-xs" style="margin-top:2px;">ВОВРЕМЯ</div>
          </div>
        </div>

        <div class="card" style="display:flex;gap:12px;align-items:flex-start;">
          <div style="width:28px;height:28px;background:#1a2132;display:flex;align-items:center;justify-content:center;color:#93c5fd;flex-shrink:0;">↴</div>
          <div>
            <div class="label-xs" style="color:#e2e8f0;margin-bottom:4px;">ВХОД НА УРОВНЕ −1</div>
            <div style="font-size:12.5px;line-height:1.45;color:var(--text-dim);">Шлюз А-2 в центральном зале. Спуститесь на эскалаторе справа от турникетов.</div>
          </div>
        </div>

        <div class="stack-btns">
          <button class="btn-primary" data-go="at-station">ПОДТВЕРДИТЬ ПРИБЫТИЕ →</button>
          <button class="btn-secondary" data-toast="Схема терминала: уровень −1 (турникеты), уровень −2 (капсулы А-1..А-4)">СХЕМА ТЕРМИНАЛА (УРОВНИ −1 / −2)</button>
        </div>
      </div>
    `;
  }

  function renderAtStation() {
    const pct = Math.max(8, (state.stationSeconds / 30) * 100);
    return `
      ${topBarHeader('НА СТАНЦИИ', 'navigate-gate', 'map')}
      <div class="scroll-body">
        <h1 class="screen-title">ВЫ НА СТАНЦИИ</h1>
        <div class="pill-row">
          <span class="meta-chip">СТАНЦИЯ Т1</span>
          <span class="meta-chip">ШЛЮЗ А-2</span>
          <span class="meta-chip">КАПСУЛА 04</span>
        </div>

        <div class="timer-box">
          <span class="turn-badge">■ ВАШ ЧЕРЁД</span>
          <div class="label-xs">ВРЕМЯ ДО КОНЦА СЛОТА</div>
          <div id="stationTimerText" class="big-timer">${format00SS(state.stationSeconds)}</div>
          <div class="progress-track">
            <div id="stationProgressBar" class="progress-fill" style="width:${pct}%;"></div>
            <div class="progress-tip"></div>
          </div>
        </div>

        <!-- Кликабельный блок 01 и штрихкод (проверка гипотезы H4: без явной кнопки «Далее») -->
        <button class="station-step-card interactive" data-go="code-accepted">
          <span class="step-num-big">01</span>
          <div>
            <div style="font-size:13.5px;line-height:1.35;margin-bottom:4px;">Покажите код считывателю турникета.</div>
            <div class="label-xs">ДЕРЖИТЕ ЭКРАН В 5–10 СМ ОТ СКАНЕРА</div>
          </div>
        </button>

        <button class="barcode-card" data-go="code-accepted" aria-label="Код прохода — штрихкод">
          <div class="label-xs" style="color:var(--lime);">КОД ПРОХОДА</div>
          <svg class="barcode-svg" viewBox="0 0 320 48" preserveAspectRatio="none">
            <rect x="4" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="12" y="2" width="9" height="44" fill="#f8fafc"/>
            <rect x="25" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="33" y="2" width="5" height="44" fill="#f8fafc"/>
            <rect x="43" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="52" y="2" width="11" height="44" fill="#f8fafc"/>
            <rect x="68" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="77" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="85" y="2" width="7" height="44" fill="#f8fafc"/>
            <rect x="98" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="108" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="116" y="2" width="10" height="44" fill="#f8fafc"/>
            <rect x="132" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="142" y="2" width="6" height="44" fill="#f8fafc"/>
            <rect x="154" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="163" y="2" width="12" height="44" fill="#f8fafc"/>
            <rect x="180" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="189" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="198" y="2" width="8" height="44" fill="#f8fafc"/>
            <rect x="212" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="222" y="2" width="10" height="44" fill="#f8fafc"/>
            <rect x="238" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="247" y="2" width="6" height="44" fill="#f8fafc"/>
            <rect x="259" y="2" width="3" height="44" fill="#f8fafc"/>
            <rect x="268" y="2" width="9" height="44" fill="#f8fafc"/>
            <rect x="283" y="2" width="4" height="44" fill="#f8fafc"/>
            <rect x="293" y="2" width="7" height="44" fill="#f8fafc"/>
            <rect x="306" y="2" width="5" height="44" fill="#f8fafc"/>
          </svg>
        </button>

        <div class="station-step-card" data-toast="Сначала предъявите код прохода на шаге 01">
          <span class="step-num-big purple">02</span>
          <div>
            <div style="font-size:13.5px;line-height:1.35;margin-bottom:4px;">Встаньте в отмеченную зону у шлюза А-2 и стойте 4 секунды.</div>
            <div class="label-xs">БИОМЕТРИЧЕСКАЯ ПРОВЕРКА</div>
          </div>
        </div>

        <button class="text-link-center" data-toast="Оператор шлюза А-2 уведомлён и уже идёт к вам">🎧 ПОМОЩЬ ОПЕРАТОРА</button>
      </div>
    `;
  }

  function renderCodeAccepted() {
    return `
      <div class="centered-screen">
        <div class="brand-small">TELEPORT</div>
        <h1 class="modal-title">КОД ПРИНЯТ</h1>
        <p class="modal-desc">Шлюз А-2 · Капсула 04<br/>Встаньте в отмеченную зону.<br/>Проверка займёт 4 секунды.</p>
        <div class="stack-btns">
          <button class="btn-primary" id="biometryBtn">Пройти биометрическую проверку</button>
          <button class="btn-secondary" data-go="at-station">Вернуться к коду</button>
        </div>
      </div>
    `;
  }

  function renderArrived() {
    return `
      ${topBarHeader('ПРИБЫТИЕ', 'at-station', 'map')}
      <div class="scroll-body">
        <h1 class="screen-title">ВЫ В СКОЛКОВО Т4</h1>
        <div class="screen-subtitle">Платформа 01 · Терминал 4</div>

        <div class="card" style="display:flex;gap:12px;align-items:flex-start;">
          <div style="width:32px;height:32px;background:#1a2132;display:flex;align-items:center;justify-content:center;flex-shrink:0;">🚶</div>
          <div>
            <div class="label-xs" style="color:#e2e8f0;margin-bottom:4px;">КУДА ИДТИ</div>
            <div style="font-size:13px;line-height:1.45;color:var(--text-dim);">Идите по синей линии до Северного атриума. Пешком 1 минута.</div>
          </div>
        </div>

        <button class="btn-primary" data-go="final-route">МАРШРУТ ДО КОНЕЧНОЙ ТОЧКИ →</button>

        <!-- Сдержанная строка чека (проверка гипотезы H5) -->
        <button class="receipt-row-subtle" data-receipt="arrived">
          <span>🧾 СОХРАНИТЬ ЭЛЕКТРОННЫЙ ЧЕК</span>
          <span style="color:#fff;">380 ₽</span>
        </button>

        <div class="card">
          <div class="label-xs">ДЕТАЛИ ПОЕЗДКИ · ВРЕМЯ ПЕРЕНОСА</div>
          <div style="margin-top:8px;">
            <span style="font-family:var(--font-display);font-size:32px;">4,2</span>
            <span style="font-family:var(--font-display);font-size:20px;color:var(--purple-soft);margin-left:6px;">СЕК</span>
          </div>
        </div>

        <div class="card">
          <div class="label-xs" style="margin-bottom:10px;">МАРШРУТ</div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div>
              <div class="label-xs">ОТПРАВЛЕНИЕ</div>
              <div style="font-family:var(--font-display);font-size:14.5px;margin-top:3px;">ТВЕРСКАЯ Т1</div>
            </div>
            <span style="color:#93c5fd;font-size:18px;">→</span>
            <div style="text-align:right;">
              <div class="label-xs">ПРИБЫТИЕ</div>
              <div style="font-family:var(--font-display);font-size:14.5px;margin-top:3px;">СКОЛКОВО Т4</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderFinalRoute() {
    return `
      ${topBarHeader('ПЕШКОМ', 'arrived', 'end-early')}
      <div class="scroll-body">
        <div class="card">
          <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:14px;">
            <div style="width:32px;height:32px;background:var(--blue);display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;">↗</div>
            <div style="flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <span class="label-xs" style="color:#93c5fd;">СЛЕДУЮЩИЙ ШАГ</span>
                <span class="label-xs" style="color:#cbd5e1;">320 М ОСТАЛОСЬ</span>
              </div>
              <div style="font-size:14px;font-weight:700;line-height:1.3;margin-bottom:4px;">Поднимитесь на эскалаторе на уровень земли</div>
              <div style="font-size:11.5px;color:var(--text-dim);">Северный атриум Сколково Т-4 → Сквозной выход 3</div>
            </div>
          </div>

          <div class="label-xs" style="margin-bottom:8px;">СХЕМА МАРШРУТА</div>
          <div style="background:#080a0f;border:1px solid #1b2232;padding:10px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
              <div style="background:#141925;padding:6px 8px;font-family:var(--font-mono);font-size:9px;color:var(--text-muted);">УРОВЕНЬ −2<br/>(ШЛЮЗ)</div>
              <div style="background:#1a1829;border:1px solid #4c1d95;padding:6px 8px;font-family:var(--font-mono);font-size:9px;color:var(--purple-soft);">УРОВЕНЬ 0<br/>(ПОВЕРХНОСТЬ)</div>
            </div>
            <svg viewBox="0 0 300 66" style="width:100%;height:56px;display:block;">
              <path d="M24 50 L105 50 L155 16 L274 16" stroke="#0059ff" stroke-width="3" stroke-dasharray="6 4" fill="none"/>
              <circle cx="24" cy="50" r="6" fill="#080a0f" stroke="#b4ff00" stroke-width="3"/>
              <circle cx="105" cy="50" r="4" fill="#0059ff"/>
              <circle cx="274" cy="16" r="6" fill="#7c3aed"/>
            </svg>
            <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:9px;">
              <span style="color:var(--lime);">ВЫХОД ИЗ КВАНТ-КАМЕРЫ</span>
              <span style="color:var(--text-dim);">R&amp;D ПОРТАЛ A1</span>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:#cbd5e1;">
            <span>→ Шаг 2. Прямо по аллее Нобеля</span>
            <span class="label-xs">2 МИН</span>
          </div>
        </div>

        <div class="card">
          <span class="turn-badge" style="margin-bottom:8px;">КУДА ИДЁМ</span>
          <div style="font-family:var(--font-display);font-size:21px;line-height:1.15;margin-bottom:8px;">КЛАСТЕР R&amp;D<br/>СКОЛТЕХ</div>
          <div style="font-size:12.5px;color:var(--text-dim);">➤ Большой бульвар, 30с1</div>
        </div>

        <!-- Кликабельная карточка квитанции (проверка H5) -->
        <button class="receipt-card-final" data-receipt="final-route">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="label-xs" style="color:#e2e8f0;display:inline-flex;align-items:center;gap:6px;"><span style="width:7px;height:7px;border-radius:50%;background:var(--lime);display:inline-block;"></span>ТРАНЗИТ ОПЛАЧЕН</span>
            <span style="font-family:var(--font-display);font-size:18px;">380 ₽</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--text-muted);">
            <span>💳 Mir Pay •••• 8412</span>
            <span class="label-xs">КВИТАНЦИЯ #TLP-9941</span>
          </div>
        </button>

        <button class="btn-secondary" data-go="end-early" style="margin-bottom:6px;">ЗАВЕРШИТЬ ПОЕЗДКУ ДОСРОЧНО</button>
        <button class="text-link-center" id="rateGateBtn" style="margin-bottom:6px;">
          ${state.ratedGate ? '✓ Спасибо! Чистота шлюза Т4 оценена' : '🛡 Оценить чистоту шлюза Т4'}
        </button>
        <button class="btn-primary" data-go="trip-completed">Я на месте · завершить поездку</button>
      </div>
    `;
  }

  function renderReceipt() {
    return `
      <div class="centered-screen">
        <div class="brand-small">TELEPORT</div>
        <h1 class="modal-title">ЭЛЕКТРОННЫЙ ЧЕК</h1>
        <p class="modal-desc">
          Т1 Тверская → Сколково Т4<br/>
          Оплачено 380 ₽ · Mir Pay •••• 8412<br/>
          Квитанция #TLP-9941
        </p>
        <div class="stack-btns">
          <button class="btn-primary" data-go="${state.receiptReturnScreen}">Вернуться к маршруту</button>
        </div>
      </div>
    `;
  }

  function renderEndEarly() {
    return `
      <div class="centered-screen">
        <div class="brand-small">TELEPORT</div>
        <h1 class="modal-title">ЗАВЕРШИТЬ ПОЕЗДКУ?</h1>
        <p class="modal-desc">Пеший маршрут будет закрыт.<br/>Электронный чек останется доступен.</p>
        <div class="stack-btns">
          <button class="btn-primary" data-go="final-route">Продолжить пеший маршрут</button>
          <button class="btn-secondary" data-go="trip-completed">Завершить досрочно</button>
        </div>
      </div>
    `;
  }

  function renderTripCompleted() {
    return `
      <div class="centered-screen">
        <div class="brand-small">TELEPORT</div>
        <h1 class="modal-title">ПОЕЗДКА ЗАВЕРШЕНА</h1>
        <p class="modal-desc">
          Сколково Т4 · Кластер R&amp;D Сколтех<br/>
          Оплачено 380 ₽ · Квитанция #TLP-9941
        </p>
        <div class="stack-btns">
          <button class="btn-primary" data-go="map">Вернуться на карту</button>
        </div>
      </div>
    `;
  }

  function render() {
    const map = {
      'map': renderMapScreen,
      'slot-expired': renderSlotExpired,
      'new-slot': renderNewSlot,
      'queue': renderQueue,
      'navigate-gate': renderNavigateGate,
      'at-station': renderAtStation,
      'code-accepted': renderCodeAccepted,
      'arrived': renderArrived,
      'final-route': renderFinalRoute,
      'receipt': renderReceipt,
      'end-early': renderEndEarly,
      'trip-completed': renderTripCompleted,
    };
    appRoot.innerHTML = (map[state.screen] || renderMapScreen)();
    bindEvents();
  }

  function bindEvents() {
    appRoot.querySelectorAll('[data-go]').forEach(el => {
      el.addEventListener('click', () => {
        const target = el.getAttribute('data-go');
        if (target === 'map') state.activeTab = 'map';
        goTo(target);
      });
    });

    appRoot.querySelectorAll('[data-focus]').forEach(el => {
      el.addEventListener('click', () => {
        state.mapFocus = el.getAttribute('data-focus');
        render();
      });
    });

    appRoot.querySelectorAll('[data-tab]').forEach(el => {
      el.addEventListener('click', () => {
        state.activeTab = el.getAttribute('data-tab');
        render();
      });
    });

    appRoot.querySelectorAll('[data-receipt]').forEach(el => {
      el.addEventListener('click', () => {
        goTo('receipt', { receiptReturnScreen: el.getAttribute('data-receipt') });
      });
    });

    appRoot.querySelectorAll('[data-toast]').forEach(el => {
      el.addEventListener('click', () => {
        showToast(el.getAttribute('data-toast'));
      });
    });

    const zoomIn = document.getElementById('zoomInBtn');
    const zoomOut = document.getElementById('zoomOutBtn');
    if (zoomIn) {
      zoomIn.addEventListener('click', () => {
        state.mapZoom = Math.min(1.35, +(state.mapZoom + 0.12).toFixed(2));
        render();
      });
    }
    if (zoomOut) {
      zoomOut.addEventListener('click', () => {
        state.mapZoom = Math.max(0.88, +(state.mapZoom - 0.12).toFixed(2));
        render();
      });
    }

    const biometryBtn = document.getElementById('biometryBtn');
    if (biometryBtn) {
      biometryBtn.addEventListener('click', () => {
        transitOverlay.classList.add('active');
        setTimeout(() => {
          transitOverlay.classList.remove('active');
          goTo('arrived');
        }, 1150);
      });
    }

    const rateBtn = document.getElementById('rateGateBtn');
    if (rateBtn) {
      rateBtn.addEventListener('click', () => {
        state.ratedGate = true;
        render();
        showToast('Оценка чистоты шлюза Т4 сохранена');
      });
    }
  }

  resetBtn.addEventListener('click', resetAll);
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') && !e.ctrlKey && !e.metaKey) {
      resetAll();
    }
  });

  render();
})();
