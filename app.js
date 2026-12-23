/* Ascend — Core Application Logic
 * PRIVACY GUARANTEE:
 * Everything runs 100% on-device with zero server or cloud uploads.
 * Users control whether physique photos are kept locally in IndexedDB
 * (for Day 1 -> Day N progress tracking) or deleted anytime (photo-only
 * or full entry deletion).
 */

(function () {
  'use strict';

  const DATA = window.FORGE_DATA;
  const STORAGE_KEY = 'forge_workout_state_v1';

  const DEFAULT_FATIGUE_EXERCISES = [
    'Push-Ups',
    'Pull-Ups',
    'Chin-Ups',
    'Dips',
    'Diamond Push-Ups',
    'Bodyweight Squats',
    'Hanging Leg Raises',
    'Inverted Rows',
    'Burpees'
  ];

  // Helper: local date key YYYY-MM-DD
  function todayKey(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  // Persistent NON-SENSITIVE workout & streak state only
  function defaultWorkoutState() {
    return {
      activity: {}, // { 'YYYY-MM-DD': score (1..3+) }
      routineId: 'ppl',
      dayFocus: 'Push',
      goal: 'hypertrophy',
      level: 'intermediate',
      equipment: ['bodyweight', 'pullup_bar', 'dip_bars', 'dumbbells'],
      skillProgress: {}, // { skillId: completedStepCount (0..steps.length) }
      fatigueExercises: [...DEFAULT_FATIGUE_EXERCISES],
      activeFatigueEx: 'Push-Ups',
      fatigueSets: {}, // { 'YYYY-MM-DD': [ { id, exercise, reps, rpe, time } ] }
      keepPhotosOnSave: true,
      bodyProfile: {
        sex: 'male',
        age: '',
        height: '',
        weight: '',
        waist: '',
        neck: '',
        hip: '',
        activity: 1.55
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultWorkoutState();
      const parsed = JSON.parse(raw);
      return { ...defaultWorkoutState(), ...parsed };
    } catch {
      return defaultWorkoutState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
    updateStorageInspectorBadge();
  }

  let state = loadState();

  // EPHEMERAL COMPARISON STATE + LOCAL SAVED CHECK-INS CACHE (IndexedDB)
  const ramState = {
    activePose: 'Front',
    compareMode: 'side',
    mirrorB: false,
    showGrid: false,
    sliderPct: 50,
    timelineFilter: 'All',
    photos: {
      A: null, // { url, blob, name, width, height, brightness, date, dayNumber, label, weight, waist, fromSavedId }
      B: null
    }
  };

  let savedCheckins = []; // cached records from IndexedDB
  let timelineObjectUrls = []; // revoked on every re-render / unload

  // ===================== INDEXEDDB LOCAL STORAGE =====================
  const IDB_NAME = 'forge_physique_db';
  const IDB_STORE = 'checkins';
  let idbPromise = null;

  function openCheckinDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return idbPromise;
  }

  async function idbGetAll() {
    try {
      const db = await openCheckinDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  async function idbPut(record) {
    const db = await openCheckinDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(id) {
    const db = await openCheckinDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function idbClearAll() {
    const db = await openCheckinDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function parseDateKey(dateStr) {
    if (!dateStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }

  function daysBetween(dateA, dateB) {
    const a = parseDateKey(dateA);
    const b = parseDateKey(dateB);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000);
  }

  function computeDayNumber(dateStr, allRecords) {
    const dates = allRecords.map((r) => r.date).filter(Boolean);
    if (dateStr) dates.push(dateStr);
    if (!dates.length) return 1;
    dates.sort();
    return Math.max(1, daysBetween(dates[0], dateStr) + 1);
  }

  function sortAndNumberCheckins(records) {
    const sorted = [...records].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    const baseDate = sorted[0]?.date || todayKey();
    return sorted.map((rec) => ({
      ...rec,
      dayNumber: Math.max(1, daysBetween(baseDate, rec.date) + 1)
    }));
  }

  async function refreshSavedCheckins() {
    const raw = await idbGetAll();
    savedCheckins = sortAndNumberCheckins(raw);
    renderTimeline();
    updateRamBadges();
    updateStorageInspectorBadge();
    renderDaySpanStrip();
  }

  // Current generated routine list (in-memory)
  let currentPlan = [];

  // Counter runtime state
  let currentReps = 0;
  let currentRpe = 8;
  let repHistory = [];
  let timerTotalSec = 90;
  let timerLeftSec = 90;
  let timerInterval = null;

  // ===================== TOAST =====================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  // ===================== NAVIGATION =====================
  const VIEW_TITLES = {
    dashboard: 'Overview',
    physique: 'Physique Lab',
    routine: 'Smart Routine',
    bodymap: 'Body Map',
    skills: 'Calisthenics Skills',
    fatigue: 'Fatigue Counter'
  };

  function switchView(viewId) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-item, .bnav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    document.getElementById('pageTitle').textContent = VIEW_TITLES[viewId] || 'Ascend';
    if (viewId === 'dashboard') renderDashboard();
    if (viewId === 'bodymap') renderBodyMap();
  }

  function bindNavigation() {
    document.querySelectorAll('.nav-item, .bnav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => switchView(el.dataset.jump));
    });
    document.getElementById('topbarStreakBtn').addEventListener('click', () => switchView('dashboard'));
  }

  // ===================== STREAK ENGINE =====================
  function logActivity(weight = 1) {
    const key = todayKey();
    state.activity[key] = (state.activity[key] || 0) + weight;
    saveState();
    renderStreakUI();
  }

  function computeStreaks() {
    const keys = Object.keys(state.activity).filter((k) => state.activity[k] > 0).sort();
    const totalDays = keys.length;

    // Current streak (counts today if active, or yesterday if today not yet logged)
    let current = 0;
    let cursorOffset = state.activity[todayKey()] > 0 ? 0 : -1;
    while (state.activity[todayKey(cursorOffset)] > 0) {
      current++;
      cursorOffset--;
    }

    // Longest streak
    let longest = 0;
    let run = 0;
    let prevDate = null;
    for (const k of keys) {
      const [y, m, d] = k.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      if (prevDate) {
        const diffDays = Math.round((dt - prevDate) / 86400000);
        run = diffDays === 1 ? run + 1 : 1;
      } else {
        run = 1;
      }
      if (run > longest) longest = run;
      prevDate = dt;
    }

    return { current, longest, totalDays };
  }

  function renderStreakUI() {
    const { current, longest, totalDays } = computeStreaks();
    const todayActive = (state.activity[todayKey()] || 0) > 0;

    document.getElementById('topbarStreakCount').textContent = current;
    document.getElementById('heroStreakNum').textContent = current;
    document.getElementById('longestStreakVal').textContent = `${longest} ${longest === 1 ? 'day' : 'days'}`;
    document.getElementById('totalDaysVal').textContent = totalDays;
    document.getElementById('todayStatusVal').textContent = todayActive ? 'Logged ✓' : 'Pending';
    document.getElementById('todayStatusVal').style.color = todayActive ? 'var(--accent)' : 'var(--text-muted)';

    const msgEl = document.getElementById('heroStreakMessage');
    if (todayActive && current >= 7) {
      msgEl.textContent = `Unstoppable consistency — ${current} straight days locked in.`;
    } else if (todayActive) {
      msgEl.textContent = 'Today is checked in! Keep the momentum rolling tomorrow.';
    } else if (current > 0) {
      msgEl.textContent = `You're on a ${current}-day streak — log today to keep it alive.`;
    } else {
      msgEl.textContent = 'Log a workout, skill practice, or fatigue set to ignite your streak.';
    }

    syncNativeWidget();

    // Weekly strip (last 7 days ending today)
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekStrip = document.getElementById('weekStrip');
    weekStrip.innerHTML = '';
    for (let i = -6; i <= 0; i++) {
      const k = todayKey(i);
      const d = new Date();
      d.setDate(d.getDate() + i);
      const done = (state.activity[k] || 0) > 0;
      const cell = document.createElement('div');
      cell.className = `week-day${done ? ' done' : ''}${i === 0 ? ' today' : ''}`;
      cell.innerHTML = `<div>${dayLabels[d.getDay()]}</div><div class="w-dot">${done ? '✓' : ''}</div>`;
      weekStrip.appendChild(cell);
    }

    // 28-day heatmap
    const heatmap = document.getElementById('heatmapGrid');
    heatmap.innerHTML = '';
    let active28 = 0;
    for (let i = -27; i <= 0; i++) {
      const k = todayKey(i);
      const score = state.activity[k] || 0;
      if (score > 0) active28++;
      const lvl = score >= 4 ? 'lvl-3' : score >= 2 ? 'lvl-2' : score >= 1 ? 'lvl-1' : '';
      const box = document.createElement('div');
      box.className = `heat-cell ${lvl}`;
      box.title = `${k}: ${score > 0 ? `${score} output` : 'Rest day'}`;
      heatmap.appendChild(box);
    }
    document.getElementById('heatmapSummary').textContent = `${active28} / 28 days`;
  }

  function renderDashboard() {
    renderStreakUI();

    const todaySets = state.fatigueSets[todayKey()] || [];
    const totalReps = todaySets.reduce((sum, s) => sum + s.reps, 0);
    document.getElementById('kpiRepsToday').textContent = totalReps;
    document.getElementById('kpiSetsToday').textContent = `${todaySets.length} ${todaySets.length === 1 ? 'set' : 'sets'} logged`;

    const startedSkills = DATA.skills.filter((sk) => (state.skillProgress[sk.id] || 0) > 0).length;
    document.getElementById('kpiSkillsProgress').textContent = `${startedSkills}/${DATA.skills.length}`;
    const mastered = DATA.skills.filter((sk) => (state.skillProgress[sk.id] || 0) >= sk.steps.length).length;
    document.getElementById('kpiSkillsSub').textContent = mastered > 0 ? `${mastered} mastered` : 'skills started';

    const routineObj = DATA.routines.find((r) => r.id === state.routineId) || DATA.routines[0];
    document.getElementById('kpiRoutine').textContent = routineObj.name;
    document.getElementById('kpiEquipmentCount').textContent = `${state.equipment.length} equipment selected`;

    updateRamBadges();
  }

  // ===================== PHYSIQUE LAB (USER-CONTROLLED STORAGE) =====================
  function updateRamBadges() {
    const totalSaved = savedCheckins.length;
    const savedPhotoCount = savedCheckins.filter((c) => Boolean(c.imageBlob)).length;
    const ramCount = (ramState.photos.A ? 1 : 0) + (ramState.photos.B ? 1 : 0);

    document.getElementById('ramCounterBadge').textContent = `${totalSaved} saved • ${savedPhotoCount} ${savedPhotoCount === 1 ? 'photo' : 'photos'}`;
    document.getElementById('privacyPillText').textContent = totalSaved > 0
      ? `Saved: ${totalSaved} (${savedPhotoCount} pics)`
      : (ramCount > 0 ? `RAM: ${ramCount} (unsaved)` : 'Photos: 0 saved');

    const kpiMain = document.getElementById('kpiPhotosRam');
    if (kpiMain) kpiMain.textContent = `${totalSaved} saved`;
    const kpiSub = document.getElementById('kpiPhotosSub');
    if (kpiSub) {
      if (totalSaved > 0) {
        const latestDay = savedCheckins[savedCheckins.length - 1].dayNumber;
        kpiSub.textContent = `Day ${latestDay} reached • ${savedPhotoCount} ${savedPhotoCount === 1 ? 'pic' : 'pics'}`;
      } else {
        kpiSub.textContent = 'On-device • 0 cloud';
      }
    }

    const modeBadge = document.getElementById('sidebarPhysiqueBadge');
    if (modeBadge) {
      modeBadge.textContent = state.keepPhotosOnSave ? 'LOCAL' : 'DATA';
    }

    const metricMode = document.getElementById('metricStorageMode');
    if (metricMode) {
      metricMode.textContent = state.keepPhotosOnSave ? 'Keep Photo Locally' : 'Data Only (No Photo)';
    }
  }

  function analyzeImageInMemory(url, callback) {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const sampleSize = 64;
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const px = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
        let lumSum = 0;
        const total = px.length / 4;
        for (let i = 0; i < px.length; i += 4) {
          lumSum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
        }
        const brightness = Math.round((lumSum / total / 255) * 100);
        callback({ width: img.naturalWidth, height: img.naturalHeight, brightness });
      } catch {
        callback({ width: img.naturalWidth, height: img.naturalHeight, brightness: null });
      }
    };
    img.src = url;
  }

  function handlePhotoFile(slot, file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file.');
      return;
    }

    // Revoke previous object URL to immediately free RAM
    if (ramState.photos[slot]?.url) {
      URL.revokeObjectURL(ramState.photos[slot].url);
    }

    const url = URL.createObjectURL(file);
    const chosenDate = document.getElementById('checkinDate')?.value || todayKey();
    ramState.photos[slot] = {
      url,
      blob: file,
      name: file.name,
      width: 0,
      height: 0,
      brightness: null,
      date: slot === 'B' ? chosenDate : null,
      dayNumber: null,
      label: '',
      weight: null,
      waist: null,
      fromSavedId: null
    };

    analyzeImageInMemory(url, (meta) => {
      if (ramState.photos[slot] && ramState.photos[slot].url === url) {
        ramState.photos[slot].width = meta.width;
        ramState.photos[slot].height = meta.height;
        ramState.photos[slot].brightness = meta.brightness;
        renderPhysiqueLab();
      }
    });

    renderPhysiqueLab();
    showToast(`Photo ${slot} loaded. Click "Save Check-In" to keep it locally.`);
  }

  function wipeAllPhotos() {
    ['A', 'B'].forEach((slot) => {
      if (ramState.photos[slot]?.url) {
        URL.revokeObjectURL(ramState.photos[slot].url);
      }
      ramState.photos[slot] = null;
    });
    document.getElementById('fileInputA').value = '';
    document.getElementById('fileInputB').value = '';
    document.getElementById('ephemeralNotes').value = '';
    document.getElementById('checkinLabel').value = '';
    document.getElementById('checkinWeight').value = '';
    document.getElementById('checkinWaist').value = '';
    document.querySelectorAll('#physiqueChecklist input').forEach((c) => { c.checked = false; });
    renderPhysiqueLab();
    showToast('Current comparison session wiped (saved check-ins kept).');
  }

  function renderDaySpanStrip() {
    const strip = document.getElementById('daySpanStrip');
    const pA = ramState.photos.A;
    const pB = ramState.photos.B;

    if (!pA || !pB || (!pA.date && !pB.date)) {
      strip.classList.add('hidden');
      return;
    }

    const dA = pA.date || todayKey();
    const dB = pB.date || document.getElementById('checkinDate')?.value || todayKey();
    const elapsed = daysBetween(dA, dB);
    const dayA = pA.dayNumber || computeDayNumber(dA, savedCheckins);
    const dayB = pB.dayNumber || computeDayNumber(dB, savedCheckins);

    document.getElementById('spanDaysVal').textContent = `Day ${dayA} → Day ${dayB}`;
    document.getElementById('spanElapsedVal').textContent = `${Math.abs(elapsed)} ${Math.abs(elapsed) === 1 ? 'day' : 'days'}${elapsed < 0 ? ' (reversed)' : ''}`;

    const wA = pA.weight;
    const wB = pB.weight !== null ? pB.weight : parseFloat(document.getElementById('checkinWeight')?.value || '');
    if (Number.isFinite(wA) && Number.isFinite(wB)) {
      const diff = (wB - wA).toFixed(1);
      document.getElementById('spanWeightVal').textContent = `${diff > 0 ? '+' : ''}${diff}`;
    } else {
      document.getElementById('spanWeightVal').textContent = '—';
    }

    const wsA = pA.waist;
    const wsB = pB.waist !== null ? pB.waist : parseFloat(document.getElementById('checkinWaist')?.value || '');
    if (Number.isFinite(wsA) && Number.isFinite(wsB)) {
      const diff = (wsB - wsA).toFixed(1);
      document.getElementById('spanWaistVal').textContent = `${diff > 0 ? '+' : ''}${diff}`;
    } else {
      document.getElementById('spanWaistVal').textContent = '—';
    }

    strip.classList.remove('hidden');
  }

  function loadSavedIntoSlot(slot, rec) {
    if (!rec.imageBlob) {
      showToast('Photo was deleted for this entry — only progress data remains.');
      return;
    }
    if (ramState.photos[slot]?.url) {
      URL.revokeObjectURL(ramState.photos[slot].url);
    }
    const url = URL.createObjectURL(rec.imageBlob);
    ramState.photos[slot] = {
      url,
      blob: rec.imageBlob,
      name: rec.label || `Day ${rec.dayNumber}`,
      width: rec.width || 0,
      height: rec.height || 0,
      brightness: rec.brightness ?? null,
      date: rec.date,
      dayNumber: rec.dayNumber,
      label: rec.label || '',
      weight: rec.weight ?? null,
      waist: rec.waist ?? null,
      fromSavedId: rec.id
    };
    renderPhysiqueLab();
    showToast(`Loaded Day ${rec.dayNumber} (${rec.pose}) into Photo ${slot}.`);
    document.getElementById('view-physique').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function saveCurrentCheckin() {
    const pB = ramState.photos.B;
    const dateVal = document.getElementById('checkinDate').value || todayKey();
    const labelVal = document.getElementById('checkinLabel').value.trim();
    const weightRaw = document.getElementById('checkinWeight').value.trim();
    const waistRaw = document.getElementById('checkinWaist').value.trim();
    const weightVal = weightRaw !== '' ? parseFloat(weightRaw) : null;
    const waistVal = waistRaw !== '' ? parseFloat(waistRaw) : null;
    const checklist = [...document.querySelectorAll('#physiqueChecklist input:checked')].map((c) => c.dataset.note);
    const notes = document.getElementById('ephemeralNotes').value.trim();

    const shouldKeepPhoto = Boolean(state.keepPhotosOnSave && pB?.blob);
    if (!pB && !labelVal && weightVal === null && waistVal === null && !checklist.length && !notes) {
      showToast('Upload Photo B or enter at least one progress note/metric first.');
      return;
    }

    const record = {
      id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      date: dateVal,
      pose: ramState.activePose,
      label: labelVal,
      weight: Number.isFinite(weightVal) ? weightVal : null,
      waist: Number.isFinite(waistVal) ? waistVal : null,
      checklist,
      notes,
      width: pB?.width || 0,
      height: pB?.height || 0,
      brightness: pB?.brightness ?? null,
      imageBlob: shouldKeepPhoto ? pB.blob : null
    };

    try {
      await idbPut(record);
      logActivity(1);
      await refreshSavedCheckins();
      const updated = savedCheckins.find((c) => c.id === record.id);
      if (pB && updated) {
        pB.date = updated.date;
        pB.dayNumber = updated.dayNumber;
        pB.weight = updated.weight;
        pB.waist = updated.waist;
        pB.label = updated.label;
        pB.fromSavedId = updated.id;
        renderPhysiqueLab();
      }
      showToast(
        shouldKeepPhoto
          ? `Saved Day ${updated?.dayNumber || ''} check-in WITH photo locally!`
          : `Saved Day ${updated?.dayNumber || ''} progress data (no photo stored).`
      );
    } catch {
      showToast('Could not save locally — browser storage may be blocked or full.');
    }
  }

  function renderTimeline() {
    // Clean up previous thumbnail object URLs
    timelineObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    timelineObjectUrls = [];

    const grid = document.getElementById('timelineGrid');
    const summary = document.getElementById('timelineSummary');
    if (!grid) return;

    const filtered = savedCheckins.filter(
      (c) => ramState.timelineFilter === 'All' || c.pose === ramState.timelineFilter
    );

    if (savedCheckins.length === 0) {
      summary.textContent = 'No saved check-ins yet. Save Photo B above to start tracking Day 1 → Day 30 → Day 90.';
      grid.innerHTML = '<div class="empty-inline">Your saved day-by-day check-ins will appear here.</div>';
      return;
    }

    const first = savedCheckins[0];
    const last = savedCheckins[savedCheckins.length - 1];
    const totalSpan = Math.max(0, daysBetween(first.date, last.date));
    const photoCount = savedCheckins.filter((c) => Boolean(c.imageBlob)).length;
    summary.textContent = `${savedCheckins.length} check-in(s) across ${totalSpan + 1} day(s) • ${photoCount} photo(s) stored on-device`;

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-inline">No saved ${ramState.timelineFilter} check-ins yet.</div>`;
      return;
    }

    grid.innerHTML = '';
    [...filtered].reverse().forEach((rec) => {
      const card = document.createElement('div');
      card.className = 'timeline-card';

      let mediaHtml = `<div class="timeline-no-photo">Photo not stored<br/><span>Data &amp; notes kept</span></div>`;
      if (rec.imageBlob) {
        const thumbUrl = URL.createObjectURL(rec.imageBlob);
        timelineObjectUrls.push(thumbUrl);
        mediaHtml = `<img src="${thumbUrl}" alt="Day ${rec.dayNumber} ${escapeHtml(rec.pose)} check-in" />`;
      }

      const pills = [];
      if (rec.weight !== null) pills.push(`<span class="badge badge-subtle">Wt: ${rec.weight}</span>`);
      if (rec.waist !== null) pills.push(`<span class="badge badge-subtle">Waist: ${rec.waist}</span>`);
      if (rec.checklist?.length) pills.push(`<span class="badge badge-lime">${rec.checklist.length} checked</span>`);

      card.innerHTML = `
        <div class="timeline-card-media">
          ${mediaHtml}
          <span class="timeline-day-badge">DAY ${rec.dayNumber}</span>
          <span class="timeline-pose-badge">${escapeHtml(rec.pose)}</span>
        </div>
        <div class="timeline-card-body">
          <div class="timeline-card-title">${escapeHtml(rec.label || `${rec.pose} Check-In`)}</div>
          <div class="timeline-card-date">${rec.date}</div>
          ${pills.length ? `<div class="timeline-stats-pills">${pills.join('')}</div>` : ''}
          ${rec.notes ? `<p class="timeline-note-preview">${escapeHtml(rec.notes)}</p>` : ''}
          <div class="timeline-card-actions">
            <button class="btn-ghost-sm btn-load-a" ${rec.imageBlob ? '' : 'disabled'}>Set as A</button>
            <button class="btn-ghost-sm btn-load-b" ${rec.imageBlob ? '' : 'disabled'}>Set as B</button>
          </div>
          <div class="timeline-card-subactions">
            ${rec.imageBlob ? '<button class="btn-ghost-sm btn-del-photo">Delete Photo Only</button>' : '<span class="muted" style="font-size:0.72rem; align-self:center;">Data only</span>'}
            <button class="btn-danger-sm btn-del-entry" style="padding:4px 8px; font-size:0.72rem;">Delete</button>
          </div>
        </div>
      `;

      card.querySelector('.btn-load-a').addEventListener('click', () => loadSavedIntoSlot('A', rec));
      card.querySelector('.btn-load-b').addEventListener('click', () => loadSavedIntoSlot('B', rec));

      const delPhotoBtn = card.querySelector('.btn-del-photo');
      if (delPhotoBtn) {
        delPhotoBtn.addEventListener('click', async () => {
          const raw = savedCheckins.find((c) => c.id === rec.id);
          if (!raw) return;
          const { dayNumber: _ignore, ...clean } = raw;
          clean.imageBlob = null;
          await idbPut(clean);
          await refreshSavedCheckins();
          showToast(`Deleted photo for Day ${rec.dayNumber}. Progress data kept!`);
        });
      }

      card.querySelector('.btn-del-entry').addEventListener('click', async () => {
        await idbDelete(rec.id);
        await refreshSavedCheckins();
        showToast(`Deleted Day ${rec.dayNumber} check-in.`);
      });

      grid.appendChild(card);
    });
  }

  function renderPhysiqueLab() {
    const pA = ramState.photos.A;
    const pB = ramState.photos.B;

    // Thumbnails & slot tags inside dropzones
    ['A', 'B'].forEach((slot) => {
      const p = ramState.photos[slot];
      const thumb = document.getElementById(`thumb${slot}`);
      const inner = document.getElementById(`dropInner${slot}`);
      const metaTag = document.getElementById(`slotMeta${slot}`);
      if (p) {
        thumb.src = p.url;
        thumb.classList.remove('hidden');
        inner.classList.add('hidden');
        const label = p.dayNumber ? `Day ${p.dayNumber} • ${p.date || ''}` : (p.label || p.name || 'Unsaved photo');
        metaTag.textContent = label;
        metaTag.classList.remove('hidden');
      } else {
        thumb.removeAttribute('src');
        thumb.classList.add('hidden');
        inner.classList.remove('hidden');
        metaTag.classList.add('hidden');
      }
    });

    // Dynamic comparison stage tags
    const tagAText = pA?.dayNumber ? `A • DAY ${pA.dayNumber}` : 'A • BASELINE';
    const tagBText = pB?.dayNumber ? `B • DAY ${pB.dayNumber}` : 'B • CURRENT';
    document.getElementById('stageTagA').textContent = tagAText;
    document.getElementById('stageTagB').textContent = tagBText;
    document.getElementById('sliderTagA').textContent = tagAText;
    document.getElementById('sliderTagB').textContent = tagBText;

    renderDaySpanStrip();

    // Stage visibility
    const emptyEl = document.getElementById('compareEmpty');
    const sideEl = document.getElementById('sideView');
    const sliderEl = document.getElementById('sliderView');

    if (!pA && !pB) {
      emptyEl.classList.remove('hidden');
      sideEl.classList.add('hidden');
      sliderEl.classList.add('hidden');
    } else if (ramState.compareMode === 'slider' && pA && pB) {
      emptyEl.classList.add('hidden');
      sideEl.classList.add('hidden');
      sliderEl.classList.remove('hidden');

      const baseImg = document.getElementById('sliderImgBase');
      const topImg = document.getElementById('sliderImgTop');
      baseImg.src = pB.url;
      baseImg.classList.toggle('mirrored', ramState.mirrorB);
      topImg.src = pA.url;
      updateSliderPosition(ramState.sliderPct);
      document.getElementById('sliderGrid').classList.toggle('hidden', !ramState.showGrid);
    } else {
      emptyEl.classList.add('hidden');
      sliderEl.classList.add('hidden');
      sideEl.classList.remove('hidden');

      const sA = document.getElementById('stageImgA');
      const sB = document.getElementById('stageImgB');
      if (pA) { sA.src = pA.url; sA.style.opacity = '1'; } else { sA.removeAttribute('src'); sA.style.opacity = '0.2'; }
      if (pB) { sB.src = pB.url; sB.style.opacity = '1'; } else { sB.removeAttribute('src'); sB.style.opacity = '0.2'; }
      sB.classList.toggle('mirrored', ramState.mirrorB);

      sideEl.querySelectorAll('.symmetry-grid').forEach((g) => {
        g.classList.toggle('hidden', !ramState.showGrid);
      });
    }

    // In-memory lighting / framing analysis
    const lightEl = document.getElementById('metricLighting');
    const frameEl = document.getElementById('metricFraming');
    const deltaEl = document.getElementById('metricDelta');

    if (pA && pB && pA.brightness !== null && pB.brightness !== null) {
      const diff = Math.abs(pA.brightness - pB.brightness);
      lightEl.textContent = diff <= 10 ? 'Consistent ✓' : diff <= 20 ? 'Slight shift' : 'Noticeable difference';
      lightEl.style.color = diff <= 10 ? 'var(--accent)' : diff <= 20 ? 'var(--amber)' : 'var(--rose)';
      deltaEl.textContent = `${pB.brightness >= pA.brightness ? '+' : ''}${pB.brightness - pA.brightness}%`;

      const ratioA = pA.width / (pA.height || 1);
      const ratioB = pB.width / (pB.height || 1);
      const ratioMatch = Math.abs(ratioA - ratioB) < 0.15;
      frameEl.textContent = ratioMatch ? 'Matched aspect ✓' : 'Different crop';
    } else if (pA || pB) {
      const single = pA || pB;
      lightEl.textContent = single.brightness !== null ? `${single.brightness}% exposure` : 'Loaded';
      lightEl.style.color = 'var(--text)';
      frameEl.textContent = single.width ? `${single.width}×${single.height}px` : 'Measuring...';
      deltaEl.textContent = 'Add 2nd photo';
    } else {
      lightEl.textContent = 'Waiting for photo';
      lightEl.style.color = 'var(--text)';
      frameEl.textContent = 'Waiting for photo';
      deltaEl.textContent = '—';
    }

    updateRamBadges();
  }

  function updateSliderPosition(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    ramState.sliderPct = clamped;
    document.getElementById('sliderOverlay').style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    const handle = document.getElementById('sliderHandle');
    handle.style.left = `${clamped}%`;
    handle.setAttribute('aria-valuenow', String(Math.round(clamped)));
  }

  function bindPhysiqueLab() {
    // Drag & drop + file input
    ['A', 'B'].forEach((slot) => {
      const input = document.getElementById(`fileInput${slot}`);
      const dz = document.getElementById(`dropzone${slot}`);
      input.addEventListener('change', (e) => {
        if (e.target.files?.[0]) handlePhotoFile(slot, e.target.files[0]);
      });
      dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
      dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
      dz.addEventListener('drop', (e) => {
        e.preventDefault();
        dz.classList.remove('dragover');
        if (e.dataTransfer.files?.[0]) handlePhotoFile(slot, e.dataTransfer.files[0]);
      });
    });

    // Pose selector
    document.querySelectorAll('#poseSlotSelector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#poseSlotSelector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ramState.activePose = btn.dataset.pose;
      });
    });

    // Mode selector
    document.querySelectorAll('#compareModeSelector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#compareModeSelector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ramState.compareMode = btn.dataset.mode;
        if (ramState.compareMode === 'slider' && (!ramState.photos.A || !ramState.photos.B)) {
          showToast('Upload both Photo A & B to use the split slider.');
        }
        renderPhysiqueLab();
      });
    });

    document.getElementById('gridOverlayToggle').addEventListener('change', (e) => {
      ramState.showGrid = e.target.checked;
      renderPhysiqueLab();
    });

    document.getElementById('mirrorToggle').addEventListener('change', (e) => {
      ramState.mirrorB = e.target.checked;
      renderPhysiqueLab();
    });

    document.getElementById('wipePhotosBtn').addEventListener('click', wipeAllPhotos);

    // Interactive slider drag
    const wrap = document.getElementById('sliderWrap');
    let dragging = false;
    function setFromClientX(clientX) {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width) return;
      updateSliderPosition(((clientX - rect.left) / rect.width) * 100);
    }
    wrap.addEventListener('pointerdown', (e) => { dragging = true; setFromClientX(e.clientX); });
    window.addEventListener('pointermove', (e) => { if (dragging) setFromClientX(e.clientX); });
    window.addEventListener('pointerup', () => { dragging = false; });

    document.getElementById('sliderHandle').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') updateSliderPosition(ramState.sliderPct - 4);
      if (e.key === 'ArrowRight') updateSliderPosition(ramState.sliderPct + 4);
    });

    // Checklist actions
    document.getElementById('clearChecklistBtn').addEventListener('click', () => {
      document.querySelectorAll('#physiqueChecklist input').forEach((c) => { c.checked = false; });
      document.getElementById('ephemeralNotes').value = '';
      document.getElementById('checkinLabel').value = '';
      document.getElementById('checkinWeight').value = '';
      document.getElementById('checkinWaist').value = '';
      showToast('Check-in fields cleared.');
    });

    // Default date to today
    const dateInput = document.getElementById('checkinDate');
    dateInput.value = todayKey();
    dateInput.addEventListener('change', () => {
      if (ramState.photos.B && !ramState.photos.B.fromSavedId) {
        ramState.photos.B.date = dateInput.value;
      }
      renderDaySpanStrip();
    });

    ['checkinWeight', 'checkinWaist'].forEach((id) => {
      document.getElementById(id).addEventListener('input', renderDaySpanStrip);
    });

    // Toggle: keep photos locally when saving
    const keepToggle = document.getElementById('keepPhotosToggle');
    keepToggle.checked = Boolean(state.keepPhotosOnSave);
    keepToggle.addEventListener('change', (e) => {
      state.keepPhotosOnSave = e.target.checked;
      saveState();
      updateRamBadges();
      showToast(
        state.keepPhotosOnSave
          ? 'Photos will be kept locally when you save a check-in.'
          : 'Data-only mode: photos will NOT be saved when saving.'
      );
    });

    // Save Check-In button
    document.getElementById('saveCheckinBtn').addEventListener('click', saveCurrentCheckin);

    // Timeline pose filter
    document.querySelectorAll('#timelinePoseFilter .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#timelinePoseFilter .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ramState.timelineFilter = btn.dataset.filter;
        renderTimeline();
      });
    });

    // Delete all saved check-ins
    document.getElementById('deleteAllCheckinsBtn').addEventListener('click', async () => {
      if (savedCheckins.length === 0) {
        showToast('No saved check-ins to delete.');
        return;
      }
      await idbClearAll();
      await refreshSavedCheckins();
      showToast('All saved check-ins & photos deleted from this device.');
    });

    document.getElementById('copyPhysiqueSummaryBtn').addEventListener('click', async () => {
      const checks = [...document.querySelectorAll('#physiqueChecklist input:checked')].map((c) => `- ${c.dataset.note}`);
      const notes = document.getElementById('ephemeralNotes').value.trim();
      const dateStr = document.getElementById('checkinDate').value || todayKey();
      const wt = document.getElementById('checkinWeight').value.trim();
      const ws = document.getElementById('checkinWaist').value.trim();
      const text = [
        `Ascend Check-In (${dateStr} • ${ramState.activePose} pose)`,
        wt ? `Weight: ${wt}` : '',
        ws ? `Waist: ${ws}` : '',
        checks.length ? checks.join('\n') : '- No checklist items selected',
        notes ? `Notes: ${notes}` : ''
      ].filter(Boolean).join('\n');

      try {
        await navigator.clipboard.writeText(text);
        showToast('Summary copied to clipboard.');
      } catch {
        showToast('Could not copy automatically.');
      }
    });

    // Auto-revoke object URLs on tab unload
    window.addEventListener('beforeunload', () => {
      ['A', 'B'].forEach((slot) => {
        if (ramState.photos[slot]?.url) URL.revokeObjectURL(ramState.photos[slot].url);
      });
      timelineObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    });
  }

  // ===================== SMART ROUTINE BUILDER =====================
  function dayToCategories(dayFocus) {
    switch (dayFocus) {
      case 'Push':
      case 'Push Skill':
        return ['Push', 'Core'];
      case 'Pull':
      case 'Pull Skill':
        return ['Pull', 'Core'];
      case 'Legs':
        return ['Legs', 'Core'];
      case 'Upper':
        return ['Push', 'Pull'];
      case 'Lower':
      case 'Core & Legs':
        return ['Legs', 'Core'];
      case 'Full Body':
      case 'Conditioning':
        return ['Push', 'Pull', 'Legs', 'Core'];
      case 'Fat Loss HIIT':
      case 'Zone 2 / LISS':
        return ['Cardio', 'Core'];
      default:
        return ['Push', 'Pull', 'Legs', 'Core'];
    }
  }

  function hasRequiredEquipment(ex) {
    return ex.requires.every((eq) => state.equipment.includes(eq));
  }

  function prescriptionFor(goal, level) {
    if (goal === 'strength') return level === 'beginner' ? '4 × 5–6' : '5 × 4–6';
    if (goal === 'endurance') return level === 'beginner' ? '3 × 15' : '4 × 18–25';
    if (goal === 'calisthenics') return '4 × 6–12 / hold';
    return level === 'beginner' ? '3 × 10–12' : '4 × 8–12';
  }

  function getEligiblePool(categories) {
    return DATA.exercises.filter((ex) => categories.includes(ex.category) && hasRequiredEquipment(ex));
  }

  function generateRoutinePlan(shuffle = false) {
    const categories = dayToCategories(state.dayFocus);
    let pool = getEligiblePool(categories);

    // Prioritize matching level & goal
    pool.sort((a, b) => {
      const aScore = (a.levels.includes(state.level) ? 2 : 0) + (a.goals.includes(state.goal) ? 2 : 0) + (shuffle ? Math.random() * 3 : 0);
      const bScore = (b.levels.includes(state.level) ? 2 : 0) + (b.goals.includes(state.goal) ? 2 : 0) + (shuffle ? Math.random() * 3 : 0);
      return bScore - aScore;
    });

    const targetCount = 6;
    const picked = [];
    const seen = new Set();

    // Pick balanced across categories first
    for (const cat of categories) {
      const match = pool.find((e) => e.category === cat && !seen.has(e.id));
      if (match) {
        picked.push(match);
        seen.add(match.id);
      }
    }
    for (const ex of pool) {
      if (picked.length >= targetCount) break;
      if (!seen.has(ex.id)) {
        picked.push(ex);
        seen.add(ex.id);
      }
    }

    currentPlan = picked;
    renderRoutineExercises();
  }

  function renderRoutineControls() {
    // Routine splits
    const splitEl = document.getElementById('routineSplitChips');
    splitEl.innerHTML = '';
    DATA.routines.forEach((r) => {
      const btn = document.createElement('button');
      btn.className = `chip${state.routineId === r.id ? ' active' : ''}`;
      btn.textContent = r.name;
      btn.addEventListener('click', () => {
        state.routineId = r.id;
        state.dayFocus = r.days[0];
        saveState();
        renderRoutineControls();
        generateRoutinePlan(false);
      });
      splitEl.appendChild(btn);
    });

    // Day focuses
    const activeRoutine = DATA.routines.find((r) => r.id === state.routineId) || DATA.routines[0];
    if (!activeRoutine.days.includes(state.dayFocus)) {
      state.dayFocus = activeRoutine.days[0];
    }
    const dayEl = document.getElementById('routineDayChips');
    dayEl.innerHTML = '';
    activeRoutine.days.forEach((d) => {
      const btn = document.createElement('button');
      btn.className = `chip${state.dayFocus === d ? ' active' : ''}`;
      btn.textContent = d;
      btn.addEventListener('click', () => {
        state.dayFocus = d;
        saveState();
        renderRoutineControls();
        generateRoutinePlan(false);
      });
      dayEl.appendChild(btn);
    });

    // Equipment toggles
    const eqEl = document.getElementById('equipmentChips');
    eqEl.innerHTML = '';
    DATA.equipmentOptions.forEach((eq) => {
      const isSelected = state.equipment.includes(eq.id);
      const btn = document.createElement('button');
      btn.className = `chip${isSelected ? ' active' : ''}`;
      btn.textContent = eq.label;
      btn.addEventListener('click', () => {
        if (eq.id === 'bodyweight') return; // always available as baseline
        if (isSelected) {
          state.equipment = state.equipment.filter((x) => x !== eq.id);
        } else {
          state.equipment.push(eq.id);
        }
        saveState();
        renderRoutineControls();
        generateRoutinePlan(false);
      });
      eqEl.appendChild(btn);
    });

    document.getElementById('goalSelect').value = state.goal;
    document.getElementById('levelSelect').value = state.level;
  }

  function renderRoutineExercises() {
    const routineObj = DATA.routines.find((r) => r.id === state.routineId) || DATA.routines[0];
    document.getElementById('routinePlanTitle').textContent = `${routineObj.name} — ${state.dayFocus}`;
    document.getElementById('routinePlanMeta').textContent = `${currentPlan.length} exercises strictly matched to your ${state.equipment.length} equipment option(s) • ${state.goal} • ${state.level}`;

    const listEl = document.getElementById('exerciseList');
    listEl.innerHTML = '';
    const prescription = prescriptionFor(state.goal, state.level);

    currentPlan.forEach((ex, idx) => {
      const eqLabels = ex.requires.length
        ? ex.requires.map((id) => DATA.equipmentOptions.find((e) => e.id === id)?.label || id)
        : ['Bodyweight'];

      const card = document.createElement('div');
      card.className = 'card exercise-card';
      card.innerHTML = `
        <div class="ex-top">
          <div>
            <div class="ex-name">${escapeHtml(ex.name)}</div>
            <div class="subtext">${ex.muscles.join(' • ')}</div>
          </div>
          <span class="ex-prescription">${prescription}</span>
        </div>
        <div class="ex-tags">
          <span class="badge badge-subtle">${ex.category}</span>
          ${eqLabels.map((l) => `<span class="badge badge-green">${escapeHtml(l)}</span>`).join('')}
        </div>
        <p class="ex-cue">${escapeHtml(ex.cue)}</p>
        <div class="ex-actions">
          <button class="btn-secondary btn-swap" data-idx="${idx}">Swap Exercise</button>
          ${ex.fatigueName ? `<button class="btn-ghost-sm btn-send-fatigue" data-name="${escapeHtml(ex.fatigueName)}">Track in Counter →</button>` : ''}
        </div>
      `;

      card.querySelector('.btn-swap').addEventListener('click', () => {
        const categories = dayToCategories(state.dayFocus);
        const used = new Set(currentPlan.map((p) => p.id));
        const alts = getEligiblePool(categories).filter((e) => e.category === ex.category && !used.has(e.id));
        const fallback = getEligiblePool(categories).filter((e) => !used.has(e.id));
        const replacement = alts[0] || fallback[0];
        if (!replacement) {
          showToast('No more equipment-matched swaps available.');
          return;
        }
        currentPlan[idx] = replacement;
        renderRoutineExercises();
        showToast(`Swapped to ${replacement.name}`);
      });

      const fatigueBtn = card.querySelector('.btn-send-fatigue');
      if (fatigueBtn) {
        fatigueBtn.addEventListener('click', () => {
          const name = fatigueBtn.dataset.name;
          if (!state.fatigueExercises.includes(name)) state.fatigueExercises.push(name);
          state.activeFatigueEx = name;
          saveState();
          renderFatigueSection();
          switchView('fatigue');
        });
      }

      listEl.appendChild(card);
    });
  }

  function bindRoutineBuilder() {
    document.getElementById('goalSelect').addEventListener('change', (e) => {
      state.goal = e.target.value;
      saveState();
      generateRoutinePlan(false);
    });
    document.getElementById('levelSelect').addEventListener('change', (e) => {
      state.level = e.target.value;
      saveState();
      generateRoutinePlan(false);
    });
    document.getElementById('regenerateRoutineBtn').addEventListener('click', () => {
      generateRoutinePlan(true);
      showToast('Shuffled equipment-matched variations.');
    });
    document.getElementById('completeWorkoutBtn').addEventListener('click', () => {
      logActivity(2);
      showToast('Workout complete! Streak updated 🔥');
    });
  }

  // ===================== CALISTHENICS SKILLS =====================
  let skillFilter = 'all';

  function renderSkillsGrid() {
    const grid = document.getElementById('skillsGrid');
    grid.innerHTML = '';

    const filtered = DATA.skills.filter((sk) => skillFilter === 'all' || sk.category === skillFilter);
    filtered.forEach((sk) => {
      const doneCount = Math.min(state.skillProgress[sk.id] || 0, sk.steps.length);
      const pct = Math.round((doneCount / sk.steps.length) * 100);
      const nextStep = sk.steps[doneCount] || sk.steps[sk.steps.length - 1];

      const card = document.createElement('div');
      card.className = 'card skill-card';
      card.innerHTML = `
        <div class="skill-meta-row">
          <span class="badge ${doneCount === sk.steps.length ? 'badge-lime' : 'badge-amber'}">${sk.difficulty}</span>
          <span class="badge badge-subtle">${sk.category}</span>
        </div>
        <div class="skill-title">${escapeHtml(sk.name)}</div>
        <p class="skill-desc">${escapeHtml(sk.summary)}</p>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="skill-step-summary">
          <span>${doneCount}/${sk.steps.length} steps mastered</span>
          <span>Next: ${escapeHtml(nextStep.title)}</span>
        </div>
      `;
      card.addEventListener('click', () => openSkillModal(sk));
      grid.appendChild(card);
    });
  }

  function openSkillModal(sk) {
    document.getElementById('skillModalCategory').textContent = `${sk.category} • ${sk.difficulty} • ${sk.equipment}`;
    document.getElementById('skillModalTitle').textContent = sk.name;

    const doneCount = state.skillProgress[sk.id] || 0;
    const body = document.getElementById('skillModalBody');

    body.innerHTML = `
      <p class="subtext">${escapeHtml(sk.summary)}</p>
      <div class="step-timeline">
        ${sk.steps.map((st, idx) => {
          const isDone = idx < doneCount;
          return `
            <div class="step-card${isDone ? ' completed' : ''}">
              <div class="step-card-head">
                <div class="step-title">${idx + 1}. ${escapeHtml(st.title)}</div>
                <span class="badge ${isDone ? 'badge-lime' : 'badge-subtle'}">${escapeHtml(st.target)}</span>
              </div>
              <p class="step-detail">${escapeHtml(st.detail)}</p>
              <div style="margin-top:8px;">
                <button class="btn-ghost-sm btn-mark-step" data-count="${isDone ? idx : idx + 1}">
                  ${isDone ? 'Completed ✓ (undo)' : 'Mark Step Mastered'}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="divider"></div>
      <h4>Recommended Drills</h4>
      <ul class="subtext" style="padding-left:18px; margin-top:6px;">
        ${sk.drills.map((d) => `<li style="margin-bottom:4px;">${escapeHtml(d)}</li>`).join('')}
      </ul>

      <div class="divider"></div>
      <h4>Common Mistakes to Avoid</h4>
      <ul class="subtext" style="padding-left:18px; margin-top:6px;">
        ${sk.mistakes.map((m) => `<li style="margin-bottom:4px;">${escapeHtml(m)}</li>`).join('')}
      </ul>

      <div class="panel-actions" style="margin-top:18px;">
        <button class="btn-primary" id="logSkillPracticeBtn">Log Skill Practice (+Streak)</button>
      </div>
    `;

    body.querySelectorAll('.btn-mark-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.skillProgress[sk.id] = Number(btn.dataset.count);
        saveState();
        openSkillModal(sk);
        renderSkillsGrid();
        showToast(`${sk.name} progress updated!`);
      });
    });

    body.querySelector('#logSkillPracticeBtn').addEventListener('click', () => {
      logActivity(1);
      showToast(`Logged ${sk.name} practice! Streak updated 🔥`);
    });

    document.getElementById('skillModal').classList.remove('hidden');
  }

  function bindSkills() {
    document.querySelectorAll('#skillFilterBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#skillFilterBar .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        skillFilter = btn.dataset.filter;
        renderSkillsGrid();
      });
    });
    document.getElementById('closeSkillModalBtn').addEventListener('click', () => {
      document.getElementById('skillModal').classList.add('hidden');
    });
  }

  // ===================== FATIGUE COUNTER & REST TIMER =====================
  const RPE_LABELS = {
    4: '4 — Easy (plenty left)',
    6: '6 — Moderate (4 reps left)',
    8: '8 — Hard (2 reps left)',
    9: '9 — Near Failure (1 rep left)',
    10: '10 — True Failure!'
  };

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.12;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close(); }, 220);
    } catch {
      // Ignore audio block
    }
  }

  function startTimer(resetFirst = false) {
    if (resetFirst) timerLeftSec = timerTotalSec;
    clearInterval(timerInterval);
    document.getElementById('timerStartPauseBtn').textContent = 'Pause';
    timerInterval = setInterval(() => {
      timerLeftSec--;
      if (timerLeftSec <= 0) {
        timerLeftSec = 0;
        clearInterval(timerInterval);
        timerInterval = null;
        document.getElementById('timerStartPauseBtn').textContent = 'Start';
        playBeep();
        showToast('Rest complete — hit your next set!');
      }
      renderTimer();
    }, 1000);
    renderTimer();
  }

  function pauseTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    document.getElementById('timerStartPauseBtn').textContent = 'Start';
  }

  function resetTimer() {
    pauseTimer();
    timerLeftSec = timerTotalSec;
    renderTimer();
  }

  function renderTimer() {
    document.getElementById('timerDisplay').textContent = formatTime(timerLeftSec);
    const pct = timerTotalSec > 0 ? (timerLeftSec / timerTotalSec) * 100 : 0;
    document.getElementById('timerProgressFill').style.width = `${pct}%`;
  }

  function adjustReps(delta) {
    repHistory.push(currentReps);
    if (repHistory.length > 30) repHistory.shift();
    currentReps = Math.max(0, currentReps + delta);
    document.getElementById('counterValue').textContent = currentReps;
  }

  function undoReps() {
    if (repHistory.length > 0) {
      currentReps = repHistory.pop();
      document.getElementById('counterValue').textContent = currentReps;
    }
  }

  function logFatigueSet() {
    if (currentReps <= 0) {
      showToast('Add at least 1 rep before logging the set.');
      return;
    }
    const key = todayKey();
    if (!state.fatigueSets[key]) state.fatigueSets[key] = [];
    const now = new Date();
    state.fatigueSets[key].push({
      id: Date.now(),
      exercise: state.activeFatigueEx,
      reps: currentReps,
      rpe: currentRpe,
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    currentReps = 0;
    repHistory = [];
    logActivity(1);
    renderFatigueSection();
    startTimer(true);
    showToast(`Logged ${state.activeFatigueEx} set! Rest timer started.`);
  }

  function renderFatigueSection() {
    // Exercise selector pills
    const chipsEl = document.getElementById('fatigueExerciseChips');
    chipsEl.innerHTML = '';
    state.fatigueExercises.forEach((name) => {
      const btn = document.createElement('button');
      btn.className = `chip${state.activeFatigueEx === name ? ' active' : ''}`;
      btn.textContent = name;
      btn.addEventListener('click', () => {
        state.activeFatigueEx = name;
        currentReps = 0;
        repHistory = [];
        saveState();
        renderFatigueSection();
      });
      chipsEl.appendChild(btn);
    });

    const todaySets = state.fatigueSets[todayKey()] || [];
    const exSets = todaySets.filter((s) => s.exercise === state.activeFatigueEx);

    document.getElementById('activeFatigueName').textContent = state.activeFatigueEx;
    document.getElementById('counterValue').textContent = currentReps;
    document.getElementById('counterSetHint').textContent = `Set ${exSets.length + 1} • Push close to clean failure`;
    document.getElementById('dropoffTitle').textContent = `${state.activeFatigueEx} Today`;

    // Fatigue drop-off bars
    const barsEl = document.getElementById('dropoffBars');
    const totalReps = exSets.reduce((sum, s) => sum + s.reps, 0);
    const bestSet = exSets.length ? Math.max(...exSets.map((s) => s.reps)) : 0;

    document.getElementById('exTotalReps').textContent = `${totalReps} reps`;
    document.getElementById('exBestSet').textContent = bestSet;
    document.getElementById('exSetCount').textContent = exSets.length;

    if (exSets.length === 0) {
      barsEl.innerHTML = '<div class="empty-inline">Log sets to visualize your fatigue curve across sets.</div>';
      document.getElementById('dropoffRateBadge').textContent = '0% drop-off';
    } else {
      const maxReps = Math.max(...exSets.map((s) => s.reps), 1);
      barsEl.innerHTML = exSets.map((s, i) => {
        const h = Math.max(14, Math.round((s.reps / maxReps) * 86));
        return `
          <div class="dropoff-bar-col">
            <span class="dropoff-bar-val">${s.reps}</span>
            <div class="dropoff-bar" style="height:${h}px;" title="Set ${i + 1}: ${s.reps} reps (RPE ${s.rpe})"></div>
            <span class="dropoff-bar-lbl">S${i + 1}</span>
          </div>
        `;
      }).join('');

      if (exSets.length >= 2 && exSets[0].reps > 0) {
        const drop = Math.round(((exSets[0].reps - exSets[exSets.length - 1].reps) / exSets[0].reps) * 100);
        document.getElementById('dropoffRateBadge').textContent = drop > 0 ? `-${drop}% fatigue drop` : `+${Math.abs(drop)}% build`;
      } else {
        document.getElementById('dropoffRateBadge').textContent = 'Baseline set';
      }
    }

    // Full today's log
    const logEl = document.getElementById('setLogList');
    if (todaySets.length === 0) {
      logEl.innerHTML = '<div class="empty-inline">No sets logged yet today.</div>';
    } else {
      logEl.innerHTML = [...todaySets].reverse().map((s) => `
        <div class="set-log-row">
          <div>
            <strong>${escapeHtml(s.exercise)}</strong>
            <span class="muted"> • ${s.time}</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="badge ${s.rpe >= 10 ? 'badge-rose' : s.rpe >= 8 ? 'badge-amber' : 'badge-subtle'}">RPE ${s.rpe}</span>
            <strong>${s.reps} reps</strong>
          </div>
        </div>
      `).join('');
    }
  }

  function bindFatigueCounter() {
    document.querySelectorAll('.tap-btn').forEach((btn) => {
      btn.addEventListener('click', () => adjustReps(Number(btn.dataset.delta)));
    });

    document.querySelectorAll('#rpeButtons .rpe-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentRpe = Number(btn.dataset.rpe);
        document.querySelectorAll('#rpeButtons .rpe-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('rpeLabel').textContent = RPE_LABELS[currentRpe] || `RPE ${currentRpe}`;
        document.getElementById('fatigueMeterFill').style.width = `${currentRpe * 10}%`;
      });
    });

    document.getElementById('resetCounterBtn').addEventListener('click', () => {
      currentReps = 0;
      repHistory = [];
      document.getElementById('counterValue').textContent = '0';
    });

    document.getElementById('logSetBtn').addEventListener('click', logFatigueSet);

    // Timer controls
    document.querySelectorAll('#timerPresets .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#timerPresets .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        timerTotalSec = Number(btn.dataset.sec);
        resetTimer();
      });
    });

    document.getElementById('timerStartPauseBtn').addEventListener('click', () => {
      if (timerInterval) pauseTimer(); else startTimer(false);
    });
    document.getElementById('timerResetBtn').addEventListener('click', resetTimer);

    document.getElementById('clearTodaySetsBtn').addEventListener('click', () => {
      state.fatigueSets[todayKey()] = [];
      saveState();
      renderFatigueSection();
      showToast("Cleared today's fatigue log.");
    });

    // Custom exercise modal
    const modal = document.getElementById('customExModal');
    document.getElementById('addCustomExerciseBtn').addEventListener('click', () => {
      modal.classList.remove('hidden');
      document.getElementById('customExInput').focus();
    });
    document.getElementById('closeCustomExBtn').addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('cancelCustomExBtn').addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('saveCustomExBtn').addEventListener('click', () => {
      const name = document.getElementById('customExInput').value.trim();
      if (!name) return;
      if (!state.fatigueExercises.includes(name)) state.fatigueExercises.push(name);
      state.activeFatigueEx = name;
      document.getElementById('customExInput').value = '';
      saveState();
      renderFatigueSection();
      modal.classList.add('hidden');
      showToast(`Added "${name}" to counter.`);
    });

    // Keyboard shortcuts when Fatigue Counter view is active
    window.addEventListener('keydown', (e) => {
      const activeView = document.getElementById('view-fatigue').classList.contains('active');
      if (!activeView) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

      if (e.code === 'Space') { e.preventDefault(); adjustReps(1); }
      else if (e.key === 'Enter') { e.preventDefault(); logFatigueSet(); }
      else if (e.key === 'z' || e.key === 'Z') { undoReps(); }
      else if (e.key === 'r' || e.key === 'R') { resetTimer(); }
    });
  }

  // ===================== PRIVACY INSPECTOR MODAL =====================
  function updateStorageInspectorBadge() {
    const raw = localStorage.getItem(STORAGE_KEY) || '';
    const bytes = new Blob([raw]).size;
    const el = document.getElementById('inspectorLocalBytes');
    if (el) el.textContent = `${bytes} bytes`;
    const cEl = document.getElementById('inspectorCheckinCount');
    if (cEl) cEl.textContent = `${savedCheckins.length} ${savedCheckins.length === 1 ? 'entry' : 'entries'}`;
    const pCount = savedCheckins.filter((c) => Boolean(c.imageBlob)).length;
    const pEl = document.getElementById('inspectorPhotoCount');
    if (pEl) pEl.textContent = `${pCount} ${pCount === 1 ? 'photo' : 'photos'}`;
  }

  function bindModalsAndQuickActions() {
    document.getElementById('quickCheckInBtn').addEventListener('click', () => {
      logActivity(1);
      renderDashboard();
      showToast("Today's check-in logged! Streak updated 🔥");
    });

    const pModal = document.getElementById('privacyModal');
    const openInspector = () => {
      updateStorageInspectorBadge();
      pModal.classList.remove('hidden');
    };
    document.getElementById('openPrivacyBtn').addEventListener('click', openInspector);
    const topInfoBtn = document.getElementById('topbarInfoBtn');
    if (topInfoBtn) topInfoBtn.addEventListener('click', openInspector);
    document.getElementById('closePrivacyModalBtn').addEventListener('click', () => pModal.classList.add('hidden'));
    document.getElementById('closePrivacyOkBtn').addEventListener('click', () => pModal.classList.add('hidden'));

    document.getElementById('inspectorDeletePhotosOnlyBtn').addEventListener('click', async () => {
      const withPhotos = savedCheckins.filter((c) => Boolean(c.imageBlob));
      if (withPhotos.length === 0) {
        showToast('No saved photos to remove.');
        return;
      }
      for (const rec of withPhotos) {
        const { dayNumber: _ignore, ...clean } = rec;
        clean.imageBlob = null;
        await idbPut(clean);
      }
      await refreshSavedCheckins();
      showToast(`Deleted ${withPhotos.length} photo(s). All day/progress data kept!`);
    });

    document.getElementById('inspectorDeleteCheckinsBtn').addEventListener('click', async () => {
      if (savedCheckins.length === 0) {
        showToast('No saved check-ins to delete.');
        return;
      }
      await idbClearAll();
      await refreshSavedCheckins();
      showToast('Deleted all saved check-ins & photos.');
    });

    document.getElementById('resetAllWorkoutDataBtn').addEventListener('click', () => {
      state = defaultWorkoutState();
      saveState();
      renderDashboard();
      renderRoutineControls();
      generateRoutinePlan(false);
      renderSkillsGrid();
      renderFatigueSection();
      showToast('Workout preferences & streak reset.');
    });

    // Close modals on backdrop click
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
  }

  // ===================== NATIVE WIDGET BRIDGE & AUTO UPDATE CHECK =====================
  const APP_VERSION = '1.3.1';
  const GITHUB_RELEASES_API = 'https://api.github.com/repos/vaiibhav770/Body/releases/latest';

  function syncNativeWidget() {
    if (!window.UpgratedNative || typeof window.UpgratedNative.updateWidget !== 'function') return;
    try {
      const { current } = computeStreaks();
      const todaySets = state.fatigueSets[todayKey()] || [];
      const repsToday = todaySets.reduce((sum, s) => sum + s.reps, 0);
      const todayLogged = (state.activity[todayKey()] || 0) > 0;
      window.UpgratedNative.updateWidget(current, repsToday, todayLogged);
    } catch {
      // Ignore bridge errors gracefully
    }
  }

  function compareVersions(a, b) {
    const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function getLocalAppVersion() {
    return (window.UpgratedNative && typeof window.UpgratedNative.getAppVersion === 'function')
      ? window.UpgratedNative.getAppVersion()
      : APP_VERSION;
  }

  function renderAppVersion() {
    const v = getLocalAppVersion();
    const sideEl = document.getElementById('sidebarVersion');
    if (sideEl) sideEl.textContent = `Ascend v${v}`;
    const inspEl = document.getElementById('inspectorAppVersion');
    if (inspEl) inspEl.textContent = `v${v}`;
  }

  async function checkForAppUpdate(manual = false) {
    try {
      const localVersion = getLocalAppVersion();
      const res = await fetch(GITHUB_RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store'
      });
      if (!res.ok) {
        if (manual) showToast(`You're on the latest version (v${localVersion}).`);
        return;
      }
      const release = await res.json();
      const latestTag = release.tag_name;
      if (!latestTag || compareVersions(latestTag, localVersion) <= 0) {
        if (manual) showToast(`You're on the latest version (v${localVersion}).`);
        return;
      }

      const apkAsset = (release.assets || []).find((a) => a.name && a.name.toLowerCase().endsWith('.apk'));
      const downloadUrl = apkAsset?.browser_download_url || release.html_url;
      const banner = document.getElementById('updateBanner');
      if (!banner) return;

      document.getElementById('updateBannerMsg').textContent = `Update available: ${latestTag} (you have v${localVersion})`;
      document.getElementById('updateDownloadBtn').href = downloadUrl;
      banner.classList.remove('hidden');
      if (manual) showToast(`New update found: ${latestTag}!`);
    } catch {
      if (manual) showToast('Could not check updates (offline).');
    }
  }

  // ===================== BODY METRICS & SMART CARDIO ADVISOR =====================
  function computeBodyMetrics(profile) {
    const h = parseFloat(profile.height);
    const w = parseFloat(profile.weight);
    const age = parseFloat(profile.age) || 24;
    const waist = parseFloat(profile.waist);
    const neck = parseFloat(profile.neck);
    const hip = parseFloat(profile.hip);
    const sex = profile.sex === 'female' ? 'female' : 'male';
    const act = parseFloat(profile.activity) || 1.55;

    if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) {
      return null;
    }

    const hm = h / 100;
    const bmi = w / (hm * hm);
    let bmiLabel = 'Healthy range';
    if (bmi < 18.5) bmiLabel = 'Underweight';
    else if (bmi >= 25 && bmi < 30) bmiLabel = 'Slightly elevated';
    else if (bmi >= 30) bmiLabel = 'High (fat-loss focus)';

    // US Navy Body Fat % when measurements are available
    let bf = null;
    let bfSource = 'BMI estimate';
    if (sex === 'male' && Number.isFinite(waist) && Number.isFinite(neck) && waist > neck) {
      bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
      bfSource = 'US Navy formula';
    } else if (sex === 'female' && Number.isFinite(waist) && Number.isFinite(neck) && Number.isFinite(hip) && waist + hip > neck) {
      bf = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(h)) - 450;
      bfSource = 'US Navy formula';
    } else {
      // Rough Deurenberg BMI-based estimate (always labeled as rough!)
      const sexFlag = sex === 'male' ? 1 : 0;
      bf = 1.2 * bmi + 0.23 * age - 10.8 * sexFlag - 5.4;
      bfSource = 'Rough BMI est. (add waist/neck)';
    }
    bf = Math.max(4, Math.min(55, bf));

    const fatKg = (w * bf) / 100;
    const leanKg = w - fatKg;

    // Mifflin-St Jeor BMR & TDEE
    const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161);
    const tdee = Math.round(bmr * act);

    return { bmi, bmiLabel, bf, bfSource, fatKg, leanKg, tdee, sex };
  }

  function renderBodyAdvisor() {
    const bp = state.bodyProfile || {};
    const m = computeBodyMetrics(bp);

    const outBmi = document.getElementById('outBmi');
    const outBmiLbl = document.getElementById('outBmiLabel');
    const outBf = document.getElementById('outBodyFat');
    const outBfLbl = document.getElementById('outBfLabel');
    const outLF = document.getElementById('outLeanFat');
    const outTdee = document.getElementById('outTdee');
    const outGoal = document.getElementById('outCalGoal');
    const recTitle = document.getElementById('cardioRecTitle');
    const recBody = document.getElementById('cardioRecBody');
    if (!outBmi) return;

    if (!m) {
      outBmi.textContent = '—';
      outBmiLbl.textContent = 'Enter height & weight';
      outBf.textContent = '—';
      outBfLbl.textContent = 'Add waist & neck for Navy %';
      outLF.textContent = '—';
      outTdee.textContent = '—';
      outGoal.textContent = 'Maintenance estimate';
      recTitle.textContent = 'Fill in your stats above for a tailored fat-loss & cardio plan';
      recBody.textContent = 'Once entered, Ascend calculates whether to focus on Fat Loss (Zone 2 + HIIT), Body Recomp, or Conditioning — and matches cardio sessions to your equipment.';
      return;
    }

    outBmi.textContent = m.bmi.toFixed(1);
    outBmiLbl.textContent = m.bmiLabel;
    outBf.textContent = `${m.bf.toFixed(1)}%`;
    outBfLbl.textContent = m.bfSource;
    outLF.textContent = `${m.leanKg.toFixed(1)} / ${m.fatKg.toFixed(1)}`;
    outTdee.textContent = `${m.tdee} kcal`;

    const highBf = m.sex === 'male' ? m.bf >= 22 : m.bf >= 30;
    const modBf = m.sex === 'male' ? m.bf >= 15 : m.bf >= 23;

    if (highBf) {
      outGoal.textContent = `Fat-loss target: ~${m.tdee - 450} kcal/day`;
      recTitle.textContent = 'Priority: Sustainable Fat Loss (Zone 2 + Light HIIT)';
      recBody.textContent = 'Aim for 4× 35-min Zone 2 sessions (Brisk Walk, Incline Treadmill, or steady Cycle) + 1–2× 12-min low-impact HIIT/week, plus 9k–10k daily steps while keeping protein high.';
    } else if (modBf) {
      outGoal.textContent = `Recomp target: ~${m.tdee - 250} kcal/day`;
      recTitle.textContent = 'Priority: Body Recomposition (Strength + Mixed Cardio)';
      recBody.textContent = 'Pair your lifting/calisthenics split with 2× 25-min Zone 2 + 1–2× 15-min HIIT (Jump Rope, Mountain Climbers, Shadowboxing, or Rowing intervals) and 8k daily steps.';
    } else {
      outGoal.textContent = `Lean build: ~${m.tdee + 200} kcal/day`;
      recTitle.textContent = 'Priority: Conditioning & Lean Maintenance';
      recBody.textContent = 'You’re already lean! Keep cardio light (2× 20-min Zone 2 or 1× sharp HIIT session/week) so you build muscle & calisthenics strength while protecting heart health.';
    }
  }

  function bindBodyAdvisor() {
    const map = [
      ['metaSex', 'sex'],
      ['metaAge', 'age'],
      ['metaHeight', 'height'],
      ['metaWeight', 'weight'],
      ['metaWaist', 'waist'],
      ['metaNeck', 'neck'],
      ['metaHip', 'hip'],
      ['metaActivity', 'activity']
    ];
    if (!state.bodyProfile) state.bodyProfile = {};

    map.forEach(([elId, key]) => {
      const el = document.getElementById(elId);
      if (!el) return;
      if (state.bodyProfile[key] !== undefined && state.bodyProfile[key] !== '') {
        el.value = state.bodyProfile[key];
      }
      el.addEventListener('input', () => {
        state.bodyProfile[key] = el.value;
        saveState();
        renderBodyAdvisor();
      });
      el.addEventListener('change', () => {
        state.bodyProfile[key] = el.value;
        saveState();
        renderBodyAdvisor();
      });
    });

    const jumpBtn = document.getElementById('jumpToCardioBtn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        state.routineId = 'cardio';
        state.dayFocus = 'Fat Loss HIIT';
        saveState();
        renderRoutineControls();
        generateRoutinePlan(false);
        switchView('routine');
      });
    }
  }

  // ===================== HIIT / CARDIO INTERVAL TIMER =====================
  let hiitInterval = null;
  let hiitRunning = false;
  let hiitPhase = 'work'; // 'work' | 'rest'
  let hiitRound = 0;
  let hiitTimeLeft = 40;
  let hiitTotalPhaseSec = 40;

  function readHiitConfig() {
    const work = Math.max(5, parseInt(document.getElementById('hiitWorkSec')?.value, 10) || 40);
    const rest = Math.max(5, parseInt(document.getElementById('hiitRestSec')?.value, 10) || 20);
    const rounds = Math.max(1, parseInt(document.getElementById('hiitRounds')?.value, 10) || 8);
    return { work, rest, rounds };
  }

  function renderHiitTimer() {
    const { rounds } = readHiitConfig();
    const disp = document.getElementById('hiitTimerDisplay');
    const badge = document.getElementById('hiitRoundBadge');
    const phaseTxt = document.getElementById('hiitPhaseText');
    const fill = document.getElementById('hiitProgressFill');
    if (!disp) return;

    disp.textContent = formatTime(Math.max(0, hiitTimeLeft));
    disp.style.color = hiitPhase === 'work' ? 'var(--accent)' : 'var(--teal)';
    badge.textContent = `Round ${hiitRound} / ${rounds}`;
    phaseTxt.textContent = !hiitRunning && hiitRound === 0
      ? 'Ready — configure work, rest & rounds below.'
      : (hiitPhase === 'work' ? 'WORK — Push the pace!' : 'REST — Catch your breath');
    const pct = hiitTotalPhaseSec > 0 ? (hiitTimeLeft / hiitTotalPhaseSec) * 100 : 0;
    fill.style.width = `${pct}%`;
    fill.style.background = hiitPhase === 'work' ? 'var(--accent)' : 'var(--teal)';
  }

  function stopHiit() {
    clearInterval(hiitInterval);
    hiitInterval = null;
    hiitRunning = false;
    const btn = document.getElementById('hiitStartPauseBtn');
    if (btn) btn.textContent = 'Start';
  }

  function resetHiit() {
    stopHiit();
    const { work } = readHiitConfig();
    hiitPhase = 'work';
    hiitRound = 0;
    hiitTimeLeft = work;
    hiitTotalPhaseSec = work;
    renderHiitTimer();
  }

  function bindHiitTimer() {
    const startBtn = document.getElementById('hiitStartPauseBtn');
    const resetBtn = document.getElementById('hiitResetBtn');
    if (!startBtn || !resetBtn) return;

    startBtn.addEventListener('click', () => {
      if (hiitRunning) {
        stopHiit();
        return;
      }
      const cfg = readHiitConfig();
      if (hiitRound === 0) {
        hiitRound = 1;
        hiitPhase = 'work';
        hiitTimeLeft = cfg.work;
        hiitTotalPhaseSec = cfg.work;
      }
      hiitRunning = true;
      startBtn.textContent = 'Pause';
      renderHiitTimer();

      hiitInterval = setInterval(() => {
        hiitTimeLeft--;
        if (hiitTimeLeft <= 0) {
          playBeep();
          const c = readHiitConfig();
          if (hiitPhase === 'work') {
            if (hiitRound >= c.rounds) {
              stopHiit();
              hiitTimeLeft = 0;
              logActivity(2);
              showToast('HIIT cardio complete! Streak updated 🔥');
              renderHiitTimer();
              return;
            }
            hiitPhase = 'rest';
            hiitTimeLeft = c.rest;
            hiitTotalPhaseSec = c.rest;
          } else {
            hiitRound++;
            hiitPhase = 'work';
            hiitTimeLeft = c.work;
            hiitTotalPhaseSec = c.work;
          }
        }
        renderHiitTimer();
      }, 1000);
    });

    resetBtn.addEventListener('click', resetHiit);
    ['hiitWorkSec', 'hiitRestSec', 'hiitRounds'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { if (!hiitRunning) resetHiit(); });
    });
    renderHiitTimer();
  }

  // ===================== INTERACTIVE MUSCLE BODY MAP =====================
  let activeBodySide = 'Front';
  let activeMuscleId = 'chest';

  function renderBodyMap() {
    const frontSvg = document.getElementById('bodySvgFront');
    const backSvg = document.getElementById('bodySvgBack');
    if (!frontSvg || !backSvg) return;

    frontSvg.classList.toggle('hidden', activeBodySide !== 'Front');
    backSvg.classList.toggle('hidden', activeBodySide !== 'Back');

    document.querySelectorAll('.muscle-part').forEach((part) => {
      part.classList.toggle('active', part.dataset.muscle === activeMuscleId);
    });

    const groups = DATA.muscleGroups || {};
    const sideMuscles = Object.entries(groups).filter(([, m]) => m.side === activeBodySide);
    if (!groups[activeMuscleId] || groups[activeMuscleId].side !== activeBodySide) {
      activeMuscleId = sideMuscles[0]?.[0] || 'chest';
    }

    // Quick muscle selector pills (clean short labels so nothing collides with Front/Back)
    const SHORT_MUSCLE_LABELS = {
      chest: 'Chest',
      front_delts: 'Delts',
      biceps: 'Biceps',
      forearms: 'Forearms',
      abs: 'Abs',
      obliques: 'Obliques',
      quads: 'Quads',
      calves: 'Calves',
      traps: 'Traps',
      rear_delts: 'Rear Delts',
      lats: 'Lats',
      upper_back: 'Upper Back',
      triceps: 'Triceps',
      lower_back: 'Lower Back',
      glutes: 'Glutes',
      hamstrings: 'Hamstrings'
    };
    const chipsEl = document.getElementById('muscleQuickChips');
    chipsEl.innerHTML = '';
    sideMuscles.forEach(([id, m]) => {
      const btn = document.createElement('button');
      btn.className = `chip${activeMuscleId === id ? ' active' : ''}`;
      btn.textContent = SHORT_MUSCLE_LABELS[id] || m.name.split(' ')[0];
      btn.addEventListener('click', () => {
        activeMuscleId = id;
        renderBodyMap();
      });
      chipsEl.appendChild(btn);
    });

    const sel = groups[activeMuscleId];
    if (!sel) return;

    document.getElementById('muscleSideBadge').textContent = `${sel.side.toUpperCase()} MUSCLE GROUP`;
    document.getElementById('muscleTitle').textContent = sel.name;
    document.getElementById('muscleRole').textContent = sel.role;
    document.getElementById('muscleTip').textContent = sel.tip;

    // Match exercises strictly against user's selected equipment (fallback shows all labeled)
    const allForMuscle = sel.exerciseIds
      .map((id) => DATA.exercises.find((e) => e.id === id))
      .filter(Boolean);
    const matched = allForMuscle.filter(hasRequiredEquipment);
    const displayList = matched.length ? matched : allForMuscle;

    document.getElementById('muscleEquipNote').textContent = matched.length
      ? `${matched.length} matched to your gear`
      : 'Showing all (enable gear in Routine)';

    const listEl = document.getElementById('muscleExerciseList');
    listEl.innerHTML = '';
    displayList.forEach((ex) => {
      const eqLabels = ex.requires.length
        ? ex.requires.map((id) => DATA.equipmentOptions.find((e) => e.id === id)?.label || id)
        : ['Bodyweight'];
      const row = document.createElement('div');
      row.className = 'muscle-ex-row';
      row.innerHTML = `
        <div class="muscle-ex-row-top">
          <span class="muscle-ex-name">${escapeHtml(ex.name)}</span>
          <span class="badge badge-green">${escapeHtml(eqLabels.join(', '))}</span>
        </div>
        <p class="ex-cue">${escapeHtml(ex.cue)}</p>
        <div class="panel-actions" style="margin-top:4px;">
          ${ex.fatigueName ? `<button class="btn-ghost-sm btn-bm-fatigue" data-name="${escapeHtml(ex.fatigueName)}">Track in Counter →</button>` : ''}
          <button class="btn-secondary btn-bm-log" style="padding:5px 10px; font-size:0.75rem;">Log Set (+Streak)</button>
        </div>
      `;
      const fBtn = row.querySelector('.btn-bm-fatigue');
      if (fBtn) {
        fBtn.addEventListener('click', () => {
          const name = fBtn.dataset.name;
          if (!state.fatigueExercises.includes(name)) state.fatigueExercises.push(name);
          state.activeFatigueEx = name;
          saveState();
          renderFatigueSection();
          switchView('fatigue');
        });
      }
      row.querySelector('.btn-bm-log').addEventListener('click', () => {
        logActivity(1);
        showToast(`Logged ${ex.name}! Streak updated 🔥`);
      });
      listEl.appendChild(row);
    });
  }

  function bindBodyMap() {
    document.querySelectorAll('#bodySideToggle .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#bodySideToggle .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeBodySide = btn.dataset.side;
        renderBodyMap();
      });
    });

    document.querySelectorAll('.muscle-part').forEach((part) => {
      part.addEventListener('click', () => {
        activeMuscleId = part.dataset.muscle;
        renderBodyMap();
      });
    });
  }

  // ===================== BOOT =====================
  function init() {
    bindNavigation();
    bindPhysiqueLab();
    bindBodyAdvisor();
    bindRoutineBuilder();
    bindHiitTimer();
    bindBodyMap();
    bindSkills();
    bindFatigueCounter();
    bindModalsAndQuickActions();

    renderDashboard();
    renderPhysiqueLab();
    renderBodyAdvisor();
    renderRoutineControls();
    generateRoutinePlan(false);
    renderBodyMap();
    renderSkillsGrid();
    renderFatigueSection();
    renderTimer();
    updateStorageInspectorBadge();
    refreshSavedCheckins();
    syncNativeWidget();
    renderAppVersion();

    const checkBtn = document.getElementById('checkUpdatesBtn');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => checkForAppUpdate(true));
    }

    const dismissBtn = document.getElementById('updateDismissBtn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        document.getElementById('updateBanner').classList.add('hidden');
      });
    }
    checkForAppUpdate(false);

    // Register offline Service Worker for PWA install support
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
