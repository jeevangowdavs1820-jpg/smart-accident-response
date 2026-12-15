(() => {
  'use strict';

  // ---------- State ----------
  const state = {
    lat: 12.9716,
    lon: 77.5946,
    city: 'Bengaluru, IN',
    isDay: 1,
    weatherDesc: 'Clear Sky',
    temperature: null,
    seedHex: '#18b87a',
    harmonyMode: 'analogic-complement',
    surfacePreference: 'auto', // 'auto' | 'dark' | 'light'
    themeSource: 'Original Deck',
    viewMode: 'scroll', // 'scroll' | 'slide'
    currentSlide: 1,
    totalSlides: 11,
    simTimerId: null,
    simRemaining: 0,
    simTotal: 15,
    audioCtx: null,
    buzzerIntervalId: null
  };

  // ---------- DOM Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const el = {
    html: document.documentElement,
    themeDrawerToggle: $('#themeDrawerToggle'),
    openThemeStudioHero: $('#openThemeStudioHero'),
    apiThemePanel: $('#apiThemePanel'),
    liveWeatherBadge: $('#liveWeatherBadge'),
    useGpsBtn: $('#useGpsBtn'),
    citySearchForm: $('#citySearchForm'),
    cityInput: $('#cityInput'),
    weatherCity: $('#weatherCity'),
    weatherCond: $('#weatherCond'),
    weatherDayNight: $('#weatherDayNight'),
    weatherThemeMood: $('#weatherThemeMood'),
    seedColorPicker: $('#seedColorPicker'),
    seedHexLabel: $('#seedHexLabel'),
    harmonySelect: $('#harmonySelect'),
    surfaceModeSelect: $('#surfaceModeSelect'),
    fetchColorApiBtn: $('#fetchColorApiBtn'),
    randomSeedBtn: $('#randomSeedBtn'),
    resetDeckThemeBtn: $('#resetDeckThemeBtn'),
    apiSwatchStrip: $('#apiSwatchStrip'),
    apiLogOutput: $('#apiLogOutput'),
    apiLatencyBadge: $('#apiLatencyBadge'),
    heroThemeSource: $('#heroThemeSource'),
    heroWeatherHint: $('#heroWeatherHint'),
    footerThemeSource: $('#footerThemeSource'),
    footerCity: $('#footerCity'),
    footerHex: $('#footerHex'),

    // View mode / slides
    viewModeToggle: $('#viewModeToggle'),
    viewModeLabel: $('#viewModeLabel'),
    slideHud: $('#slideHud'),
    prevSlideBtn: $('#prevSlideBtn'),
    nextSlideBtn: $('#nextSlideBtn'),
    slideCounter: $('#slideCounter'),

    // Simulator
    impactSlider: $('#impactSlider'),
    tiltSlider: $('#tiltSlider'),
    windowSlider: $('#windowSlider'),
    impactVal: $('#impactVal'),
    tiltVal: $('#tiltVal'),
    windowVal: $('#windowVal'),
    simBumpBtn: $('#simBumpBtn'),
    simCrashBtn: $('#simCrashBtn'),
    simCustomBtn: $('#simCustomBtn'),
    simResetBtn: $('#simResetBtn'),
    cancelAlarmBtn: $('#cancelAlarmBtn'),
    buzzerAudioToggle: $('#buzzerAudioToggle'),
    countdownRing: $('#countdownRing'),
    simTimerText: $('#simTimerText'),
    simStateSub: $('#simStateSub'),
    simEventLog: $('#simEventLog'),
    podLedBar: $('#podLedBar'),

    // SMS preview
    smsCoords: $('#smsCoords'),
    smsTimeHeader: $('#smsTimeHeader'),
    smsTimeBody: $('#smsTimeBody'),
    smsEvent: $('#smsEvent'),
    smsWeatherContext: $('#smsWeatherContext'),
    syncSmsCoordsBtn: $('#syncSmsCoordsBtn'),
    resetSmsSampleBtn: $('#resetSmsSampleBtn')
  };

  // ---------- Color & Contrast Utilities ----------
  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function getContrastInk(hex) {
    const { r, g, b } = hexToRgb(hex);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.56 ? '#091522' : '#ffffff';
  }

  function tintDarkSurface(hex, amount = 0.14) {
    const { r, g, b } = hexToRgb(hex);
    const base = { r: 12, g: 24, b: 42 };
    const mix = (a, bVal) => Math.round(a * (1 - amount) + bVal * amount);
    return `rgb(${mix(base.r, r)}, ${mix(base.g, g)}, ${mix(base.b, b)})`;
  }

  function appendApiLog(line) {
    const now = new Date().toLocaleTimeString([], { hour12: false });
    const lines = el.apiLogOutput.textContent.split('\n').filter(Boolean);
    lines.unshift(`[${now}] ${line}`);
    el.apiLogOutput.textContent = lines.slice(0, 14).join('\n');
  }

  function applySurfaceMode(isDayFlag) {
    const mode = state.surfacePreference === 'auto'
      ? (isDayFlag ? 'light' : 'dark')
      : state.surfacePreference;
    el.html.setAttribute('data-theme-mode', mode);
    return mode;
  }

  function applyThemeColors({ primary, secondary, alertHex, sourceLabel, tintSurface }) {
    const root = el.html.style;
    const { r, g, b } = hexToRgb(primary);
    root.setProperty('--accent-primary', primary);
    root.setProperty('--accent-primary-ink', getContrastInk(primary));
    root.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.16)`);
    if (secondary) root.setProperty('--accent-secondary', secondary);
    if (alertHex) root.setProperty('--accent-alert', alertHex);

    const mode = el.html.getAttribute('data-theme-mode');
    if (tintSurface && mode === 'dark') {
      root.setProperty('--bg-primary', tintDarkSurface(primary, 0.12));
      root.setProperty('--bg-alt', tintDarkSurface(primary, 0.17));
      root.setProperty('--bg-card', tintDarkSurface(primary, 0.22));
    } else {
      root.removeProperty('--bg-primary');
      root.removeProperty('--bg-alt');
      root.removeProperty('--bg-card');
    }

    state.seedHex = primary;
    state.themeSource = sourceLabel;
    el.seedColorPicker.value = primary;
    el.seedHexLabel.textContent = primary.toUpperCase();
    el.heroThemeSource.textContent = sourceLabel;
    el.footerThemeSource.textContent = sourceLabel;
    el.footerHex.textContent = primary.toUpperCase();
  }

  function resetToOriginalDeckTheme() {
    state.surfacePreference = 'dark';
    el.surfaceModeSelect.value = 'dark';
    el.html.setAttribute('data-theme-mode', 'dark');
    applyThemeColors({
      primary: '#18b87a',
      secondary: '#3b82f6',
      alertHex: '#e5484d',
      sourceLabel: 'Original Presentation Deck',
      tintSurface: false
    });
    el.apiSwatchStrip.innerHTML = '';
    appendApiLog('Reset theme to Original Presentation Deck (#0F243D + #18B87A).');
  }

  // ---------- Real-Life API 1: Open-Meteo Weather & Daylight ----------
  function interpretWmoCode(code, isDay) {
    if (code === 0) {
      return isDay
        ? { label: 'Clear Sunny Sky', seed: '#0f9f78', mood: 'Daylight Clear' }
        : { label: 'Clear Night Sky', seed: '#18b87a', mood: 'Night Ride Emerald' };
    }
    if ([1, 2, 3].includes(code)) {
      return isDay
        ? { label: 'Partly Cloudy / Overcast', seed: '#2563eb', mood: 'Cloudy Slate Blue' }
        : { label: 'Cloudy Night', seed: '#38bdf8', mood: 'Midnight Cyan' };
    }
    if ([45, 48].includes(code)) {
      return { label: 'Fog / Low Visibility', seed: '#f59e0b', mood: 'High-Vis Amber Fog' };
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return { label: 'Rain / Wet Roads', seed: '#06b6d4', mood: 'Storm Rain Cyan' };
    }
    if (code >= 71 && code <= 77 || code === 85 || code === 86) {
      return { label: 'Snow / Freezing', seed: '#60a5fa', mood: 'Arctic Ice Blue' };
    }
    if (code >= 95) {
      return { label: 'Thunderstorm Warning', seed: '#f97316', mood: 'Storm Hazard Orange' };
    }
    return { label: 'Variable Sky', seed: '#18b87a', mood: 'Adaptive Safety' };
  }

  async function syncWeatherApi(lat, lon, cityLabel, triggerColorApi = true) {
    const t0 = performance.now();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day,cloud_cover&timezone=auto`;
    el.liveWeatherBadge.textContent = 'Fetching…';
    appendApiLog(`GET Open-Meteo (${lat.toFixed(2)}, ${lon.toFixed(2)})…`);

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const ms = Math.round(performance.now() - t0);
      const cur = data.current;

      state.lat = lat;
      state.lon = lon;
      state.city = cityLabel;
      state.isDay = cur.is_day;
      state.temperature = cur.temperature_2m;

      const interpreted = interpretWmoCode(cur.weather_code, cur.is_day);
      state.weatherDesc = interpreted.label;

      const appliedMode = applySurfaceMode(cur.is_day);
      el.weatherCity.textContent = cityLabel;
      el.weatherCond.textContent = `${cur.temperature_2m}°C · ${interpreted.label}`;
      el.weatherDayNight.textContent = cur.is_day ? 'Daytime (Light Surface)' : 'Nighttime (Dark Surface)';
      el.weatherThemeMood.textContent = `${interpreted.mood} (${appliedMode})`;
      el.liveWeatherBadge.textContent = `${Math.round(cur.temperature_2m)}°C ${cur.is_day ? '☀️' : '🌙'}`;
      el.apiLatencyBadge.textContent = `${ms} ms · 200 OK`;
      el.heroWeatherHint.textContent = `${cityLabel}: ${cur.temperature_2m}°C ${interpreted.label}`;
      el.footerCity.textContent = cityLabel;
      el.smsWeatherContext.textContent = `Weather at site (${cityLabel}): ${cur.temperature_2m}°C, ${interpreted.label}`;

      appendApiLog(`200 OK (${ms}ms) → ${cityLabel}: ${cur.temperature_2m}°C, WMO=${cur.weather_code}, is_day=${cur.is_day}`);

      if (triggerColorApi) {
        await fetchColorSchemeApi(interpreted.seed, state.harmonyMode, `Open-Meteo + Color API (${cityLabel})`);
      }
    } catch (err) {
      el.liveWeatherBadge.textContent = 'Offline';
      el.apiLatencyBadge.textContent = 'Fallback';
      el.weatherCond.textContent = 'Network unavailable (using deck fallback)';
      el.smsWeatherContext.textContent = 'Weather at site: Offline fallback mode';
      appendApiLog(`Open-Meteo error: ${err.message}. Kept safe local fallback.`);
    }
  }

  async function searchCityAndSync(cityName) {
    const query = cityName.trim();
    if (!query) return;
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    appendApiLog(`GET Geocoding API for "${query}"…`);
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (!data.results || !data.results.length) {
        appendApiLog(`No city match found for "${query}".`);
        el.weatherCond.textContent = `City "${query}" not found`;
        return;
      }
      const place = data.results[0];
      const label = `${place.name}${place.country_code ? ', ' + place.country_code : ''}`;
      await syncWeatherApi(place.latitude, place.longitude, label, true);
    } catch (err) {
      appendApiLog(`Geocoding error: ${err.message}`);
    }
  }

  // ---------- Real-Life API 2: The Color API (thecolorapi.com) ----------
  async function fetchColorSchemeApi(seedHex, mode, customSourceLabel) {
    const cleanHex = seedHex.replace('#', '');
    const t0 = performance.now();
    const url = `https://www.thecolorapi.com/scheme?hex=${cleanHex}&mode=${encodeURIComponent(mode)}&count=5`;
    appendApiLog(`GET TheColorAPI scheme?hex=${cleanHex}&mode=${mode}…`);

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const ms = Math.round(performance.now() - t0);

      const colors = data.colors || [];
      if (!colors.length) throw new Error('Empty palette');

      // Render interactive swatches
      el.apiSwatchStrip.innerHTML = '';
      colors.forEach((c) => {
        const hex = c.hex.value;
        const name = c.name.value;
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'swatch-item';
        item.title = `Apply ${name} (${hex}) as primary accent`;
        item.innerHTML = `
          <div class="swatch-color" style="background:${hex}"></div>
          <div class="swatch-meta">
            <code>${hex}</code>
            <span>${name}</span>
          </div>
        `;
        item.addEventListener('click', () => {
          applyThemeColors({
            primary: hex,
            secondary: colors[2]?.hex?.value || '#3b82f6',
            alertHex: '#e5484d',
            sourceLabel: `Color API Swatch: ${name}`,
            tintSurface: true
          });
          appendApiLog(`Applied API swatch "${name}" (${hex}) to CSS variables.`);
        });
        el.apiSwatchStrip.appendChild(item);
      });

      const primaryColor = colors[0].hex.value;
      const secondaryColor = colors[2]?.hex?.value || colors[1]?.hex?.value || '#3b82f6';
      const primaryName = colors[0].name.value;

      applyThemeColors({
        primary: primaryColor,
        secondary: secondaryColor,
        alertHex: '#e5484d',
        sourceLabel: customSourceLabel || `TheColorAPI (${mode} · ${primaryName})`,
        tintSurface: true
      });

      el.apiLatencyBadge.textContent = `${ms} ms · 200 OK`;
      appendApiLog(`200 OK (${ms}ms) → Palette: ${colors.map((c) => `${c.hex.value} (${c.name.value})`).join(', ')}`);
    } catch (err) {
      appendApiLog(`TheColorAPI error: ${err.message}. Applying seed #${cleanHex} directly.`);
      applyThemeColors({
        primary: `#${cleanHex}`,
        secondary: '#3b82f6',
        alertHex: '#e5484d',
        sourceLabel: 'Local Seed Fallback',
        tintSurface: true
      });
    }
  }

  // ---------- Interactive Theme Drawer Events ----------
  function toggleThemeDrawer(forceOpen) {
    const isHidden = el.apiThemePanel.hasAttribute('hidden');
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isHidden;
    if (shouldOpen) {
      el.apiThemePanel.removeAttribute('hidden');
      el.themeDrawerToggle.setAttribute('aria-expanded', 'true');
    } else {
      el.apiThemePanel.setAttribute('hidden', '');
      el.themeDrawerToggle.setAttribute('aria-expanded', 'false');
    }
  }

  el.themeDrawerToggle.addEventListener('click', () => toggleThemeDrawer());
  el.openThemeStudioHero.addEventListener('click', () => {
    toggleThemeDrawer(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.citySearchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    searchCityAndSync(el.cityInput.value);
  });

  $$('.quick-cities .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const lat = parseFloat(chip.dataset.lat);
      const lon = parseFloat(chip.dataset.lon);
      syncWeatherApi(lat, lon, chip.dataset.city, true);
    });
  });

  el.useGpsBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      appendApiLog('Browser Geolocation not supported.');
      return;
    }
    appendApiLog('Requesting browser GPS permission…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        syncWeatherApi(latitude, longitude, `My GPS (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`, true);
        el.smsCoords.textContent = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      },
      (err) => {
        appendApiLog(`Geolocation denied/unavailable: ${err.message}`);
      },
      { timeout: 8000 }
    );
  });

  el.seedColorPicker.addEventListener('input', (e) => {
    el.seedHexLabel.textContent = e.target.value.toUpperCase();
  });

  el.harmonySelect.addEventListener('change', (e) => {
    state.harmonyMode = e.target.value;
  });

  el.surfaceModeSelect.addEventListener('change', (e) => {
    state.surfacePreference = e.target.value;
    applySurfaceMode(state.isDay);
  });

  el.fetchColorApiBtn.addEventListener('click', () => {
    fetchColorSchemeApi(el.seedColorPicker.value, el.harmonySelect.value);
  });

  el.randomSeedBtn.addEventListener('click', () => {
    const randomHex = '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
    el.seedColorPicker.value = randomHex;
    el.seedHexLabel.textContent = randomHex.toUpperCase();
    fetchColorSchemeApi(randomHex, el.harmonySelect.value);
  });

  el.resetDeckThemeBtn.addEventListener('click', resetToOriginalDeckTheme);

  // ---------- View Mode: Scroll Page vs Slide Deck ----------
  function showSlide(n) {
    state.currentSlide = Math.max(1, Math.min(state.totalSlides, n));
    $$('.slide-section').forEach((sec) => {
      sec.classList.toggle('active-slide', Number(sec.dataset.slide) === state.currentSlide);
    });
    el.slideCounter.textContent = `Slide ${state.currentSlide} / ${state.totalSlides}`;
    el.prevSlideBtn.disabled = state.currentSlide === 1;
    el.nextSlideBtn.disabled = state.currentSlide === state.totalSlides;
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    el.html.setAttribute('data-view-mode', mode);
    if (mode === 'slide') {
      el.viewModeLabel.textContent = 'Scroll Page';
      el.slideHud.removeAttribute('hidden');
      showSlide(state.currentSlide);
    } else {
      el.viewModeLabel.textContent = 'Slide Mode';
      el.slideHud.setAttribute('hidden', '');
    }
  }

  el.viewModeToggle.addEventListener('click', () => {
    setViewMode(state.viewMode === 'scroll' ? 'slide' : 'scroll');
  });

  el.prevSlideBtn.addEventListener('click', () => showSlide(state.currentSlide - 1));
  el.nextSlideBtn.addEventListener('click', () => showSlide(state.currentSlide + 1));

  document.addEventListener('keydown', (e) => {
    if (state.viewMode !== 'slide') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') showSlide(state.currentSlide + 1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') showSlide(state.currentSlide - 1);
  });

  // ---------- Design Thinking Interactive Tabs (Slide 4) ----------
  const dtDetails = {
    1: '<strong>Stage 1 — Empathize:</strong> Understanding the anxiety riders face on isolated roads and the helplessness families feel when there is no location update.',
    2: '<strong>Stage 2 — Define:</strong> Pinpointing the core failure: an injured or unconscious rider cannot dial out, and responders lack exact GPS coordinates.',
    3: '<strong>Stage 3 — Ideate:</strong> Combining an accelerometer + gyroscope, GPS, GSM cellular radio, and a local cancel buzzer into one compact enclosure.',
    4: '<strong>Stage 4 — Prototype:</strong> Assembling the ESP32 / Arduino controller with MPU6050, GPS NEO, GSM SIM module, Li-Ion battery, and tactile cancel button.',
    5: '<strong>Stage 5 — Test:</strong> Running controlled impact & tilt trials, tuning the 15–20 second cancel window, and verifying reliable SMS delivery.'
  };

  $$('.dt-card').forEach((card) => {
    card.addEventListener('click', () => {
      $$('.dt-card').forEach((c) => {
        c.classList.remove('active');
        c.setAttribute('aria-selected', 'false');
      });
      card.classList.add('active');
      card.setAttribute('aria-selected', 'true');
      $('#dtDetailBanner').innerHTML = dtDetails[card.dataset.stage];
    });
  });

  // ---------- Hardware Inside View Explorer (Slide 6) ----------
  function selectHardware(hwKey) {
    $$('.hw-hotspot').forEach((g) => g.classList.toggle('active', g.dataset.hw === hwKey));
    $$('.hw-card').forEach((c) => c.classList.toggle('active', c.dataset.hw === hwKey));
  }

  $$('.hw-hotspot, .hw-card').forEach((node) => {
    node.addEventListener('click', () => selectHardware(node.dataset.hw));
  });

  // ---------- Usage Cards (Slide 8) ----------
  $$('.usage-card').forEach((card) => {
    card.addEventListener('click', () => {
      $$('.usage-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
    });
  });

  // ---------- Interactive Crash & False-Alarm Simulator (Slide 5) ----------
  const RING_CIRCUMFERENCE = 326.7;

  function logSim(msg) {
    const ts = new Date().toLocaleTimeString([], { hour12: false });
    const row = document.createElement('div');
    row.textContent = `[${ts}] ${msg}`;
    el.simEventLog.prepend(row);
  }

  function highlightPipelineStep(stepNum) {
    $$('.pipe-card').forEach((c) => {
      c.classList.toggle('active-step', Number(c.dataset.pipe) === stepNum);
    });
  }

  function stopBuzzerSound() {
    if (state.buzzerIntervalId) {
      clearInterval(state.buzzerIntervalId);
      state.buzzerIntervalId = null;
    }
  }

  function triggerBeep() {
    if (!el.buzzerAudioToggle.checked) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.06, state.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, state.audioCtx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start();
      osc.stop(state.audioCtx.currentTime + 0.17);
    } catch (_) {
      // Ignore audio restriction errors
    }
  }

  function resetSimulator() {
    if (state.simTimerId) {
      clearInterval(state.simTimerId);
      state.simTimerId = null;
    }
    stopBuzzerSound();
    el.cancelAlarmBtn.disabled = true;
    el.countdownRing.style.strokeDashoffset = '0';
    el.countdownRing.style.stroke = 'var(--accent-primary)';
    el.simTimerText.textContent = 'READY';
    el.simStateSub.textContent = 'Monitoring';
    el.podLedBar.setAttribute('fill', 'var(--accent-primary)');
    highlightPipelineStep(1);
  }

  function evaluateTelemetry(impactG, tiltDeg, windowSec) {
    resetSimulator();
    el.impactSlider.value = impactG;
    el.tiltSlider.value = tiltDeg;
    el.impactVal.textContent = `${impactG.toFixed(1)} G`;
    el.tiltVal.textContent = `${tiltDeg}°`;

    logSim(`Sensor read: Impact=${impactG.toFixed(1)}G, Tilt=${tiltDeg}°`);

    // Dual-check logic: must pass both impact spike and tilt check
    if (impactG < 4.0 || tiltDeg < 45) {
      el.simTimerText.textContent = 'IGNORED';
      el.simStateSub.textContent = 'Road Bump Filtered';
      logSim('False alarm filtered! Impact < 4.0G or Tilt < 45° — no alert sent.');
      return;
    }

    // Step 1 -> Step 2: Crash detected, buzzer & cancel countdown begin
    highlightPipelineStep(2);
    state.simTotal = windowSec;
    state.simRemaining = windowSec;
    el.cancelAlarmBtn.disabled = false;
    el.countdownRing.style.stroke = 'var(--accent-alert)';
    el.podLedBar.setAttribute('fill', 'var(--accent-alert)');
    el.simTimerText.textContent = `${state.simRemaining}s`;
    el.simStateSub.textContent = 'Buzzer Alerting!';
    logSim(`IMPACT + TILT DETECTED! Starting ${windowSec}s cancel window…`);

    triggerBeep();
    state.buzzerIntervalId = setInterval(triggerBeep, 1000);

    state.simTimerId = setInterval(() => {
      state.simRemaining -= 1;
      const ratio = 1 - state.simRemaining / state.simTotal;
      el.countdownRing.style.strokeDashoffset = String(ratio * RING_CIRCUMFERENCE);
      el.simTimerText.textContent = `${Math.max(0, state.simRemaining)}s`;

      if (state.simRemaining <= Math.floor(state.simTotal / 2) && state.simRemaining > 0) {
        highlightPipelineStep(3);
        el.simStateSub.textContent = 'No response yet…';
      }

      if (state.simRemaining <= 0) {
        clearInterval(state.simTimerId);
        state.simTimerId = null;
        stopBuzzerSound();
        el.cancelAlarmBtn.disabled = true;

        // Step 4 -> Step 5
        highlightPipelineStep(4);
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const coordsStr = `${state.lat.toFixed(4)}, ${state.lon.toFixed(4)}`;
        el.smsCoords.textContent = coordsStr;
        el.smsTimeHeader.textContent = nowStr;
        el.smsTimeBody.textContent = nowStr;
        el.smsEvent.textContent = `Severe impact (${impactG.toFixed(1)}G, ${tiltDeg}° tilt)`;

        setTimeout(() => {
          highlightPipelineStep(5);
          el.simTimerText.textContent = 'SENT';
          el.simStateSub.textContent = 'Emergency SMS Dispatched';
          logSim(`ALERT SENT via GSM to Emergency Contacts! GPS: ${coordsStr}`);
        }, 450);
      }
    }, 1000);
  }

  el.impactSlider.addEventListener('input', () => {
    el.impactVal.textContent = `${parseFloat(el.impactSlider.value).toFixed(1)} G`;
  });
  el.tiltSlider.addEventListener('input', () => {
    el.tiltVal.textContent = `${el.tiltSlider.value}°`;
  });
  el.windowSlider.addEventListener('input', () => {
    el.windowVal.textContent = `${el.windowSlider.value} sec`;
  });

  el.simCustomBtn.addEventListener('click', () => {
    evaluateTelemetry(
      parseFloat(el.impactSlider.value),
      Number(el.tiltSlider.value),
      Number(el.windowSlider.value)
    );
  });

  el.simBumpBtn.addEventListener('click', () => {
    evaluateTelemetry(2.4, 14, Number(el.windowSlider.value));
  });

  el.simCrashBtn.addEventListener('click', () => {
    evaluateTelemetry(6.8, 72, Number(el.windowSlider.value));
  });

  el.simResetBtn.addEventListener('click', () => {
    resetSimulator();
    logSim('Simulator reset. Sensors armed.');
  });

  el.cancelAlarmBtn.addEventListener('click', () => {
    if (state.simTimerId) {
      clearInterval(state.simTimerId);
      state.simTimerId = null;
    }
    stopBuzzerSound();
    el.cancelAlarmBtn.disabled = true;
    el.countdownRing.style.stroke = 'var(--accent-primary)';
    el.countdownRing.style.strokeDashoffset = '0';
    el.podLedBar.setAttribute('fill', 'var(--accent-primary)');
    el.simTimerText.textContent = 'SAFE';
    el.simStateSub.textContent = 'Cancelled by Rider';
    highlightPipelineStep(1);
    logSim('Alarm CANCELLED by rider! False alert prevented.');
  });

  // ---------- Sample SMS Actions (Slide 10) ----------
  el.syncSmsCoordsBtn.addEventListener('click', () => {
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    el.smsCoords.textContent = `${state.lat.toFixed(4)}, ${state.lon.toFixed(4)}`;
    el.smsTimeHeader.textContent = nowStr;
    el.smsTimeBody.textContent = nowStr;
  });

  el.resetSmsSampleBtn.addEventListener('click', () => {
    el.smsCoords.textContent = '12.9716, 77.5946';
    el.smsTimeHeader.textContent = '14:32';
    el.smsTimeBody.textContent = '14:32';
    el.smsEvent.textContent = 'Severe impact (possible fall)';
  });

  // ---------- Initial Boot ----------
  // Sync live weather + Color API automatically on load (using Bengaluru 12.9716, 77.5946 from slide 10)
  syncWeatherApi(state.lat, state.lon, state.city, true);
})();
