(() => {
  'use strict';

  /* ---------- sample data ---------- */
  const CHANNELS = [
    ['all', 'All updates', '★'],
    ['games', 'Games', 'G'],
    ['practice', 'Practices', 'P'],
    ['gear', 'Uniforms & gear', 'U'],
    ['carpool', 'Carpool', 'C'],
    ['fees', 'Fees & payments', '$'],
    ['volunteers', 'Volunteers', 'V'],
  ];
  const CH_NAME = Object.fromEntries(CHANNELS.map(c => [c[0], c[1]]));
  const PRIO = { urgent: 'Urgent', important: 'Important', fyi: 'FYI' };
  const PRIO_RANK = { urgent: 0, important: 1, fyi: 2 };

  const TEAMS = {
    u10: {
      name: 'Riverside FC U10', sport: 'Soccer', short: 'RF', color: '#1c6a43', families: 16,
      coach: 'Coach Dana Okafor',
      wx: { temp: 54, sky: 'Partly cloudy', rain: 20, wind: 8, status: 'Field 4 is open', warn: false },
      todos: ['Shin guards and both jerseys', 'Water bottle, labeled', 'Arrive by 9:00 for warm-up'],
      rides: [['Okafor family', 'Leaves Maple St. 8:30', 2], ['Nguyen family', 'Leaves Oak Ave. 8:35', 1], ['Raman family', 'Leaves Hill Rd. 8:20', 0]],
      roster: [['Maya O.', 7, 'Dana Okafor'], ['Leo N.', 4, 'Trang Nguyen'], ['Anika R.', 10, 'Priya Raman'], ['Sam B.', 2, 'Jordan Blake'], ['Zoe M.', 11, 'Chris Mendez'], ['Eli K.', 5, 'Robin Katz'], ['Nora A.', 9, 'Sami Adeyemi'], ['Theo W.', 1, 'Alex Wong']],
      files: [['Medical release form', 'Required before the first game', 13], ['Uniform size chart', 'Order one size up if between sizes', null], ['Winter season schedule', 'All games and practices through February', null], ['Snack rotation', 'One family per home game', null]],
    },
    hawks: {
      name: 'Hawks 12U Baseball', sport: 'Baseball', short: 'HK', color: '#8a3b12', families: 13,
      coach: 'Coach Marcus Bell',
      wx: { temp: 61, sky: 'Light rain early', rain: 60, wind: 12, status: 'Field decision by 7:00 AM', warn: true },
      todos: ['Helmet and glove', 'White pants for the tournament', 'Check-in closes 30 min before first pitch'],
      rides: [['Bell family', 'Leaves the rec center 7:15', 3], ['Ortiz family', 'Leaves Pine Ct. 7:20', 1]],
      roster: [['Jake B.', 12, 'Marcus Bell'], ['Mateo O.', 3, 'Elena Ortiz'], ['Ryan P.', 21, 'Kim Park'], ['Dev S.', 8, 'Asha Shah'], ['Cole H.', 15, 'Pat Hughes'], ['Ian F.', 6, 'Morgan Flynn']],
      files: [['Tournament waiver', 'One per player', 9], ['Bracket and field map', 'Posted by the league', null]],
    },
    swim: {
      name: 'Dolphins Swim Club', sport: 'Swimming', short: 'DS', color: '#235a8c', families: 22,
      coach: 'Coach Renee Park',
      wx: { temp: 82, sky: 'Indoor pool', rain: 0, wind: 0, status: 'Pool deck opens 6:45 AM', warn: false },
      todos: ['Team cap and two pairs of goggles', 'Warm clothes for between heats', 'Heat sheet is in Files'],
      rides: [['Park family', 'Leaves the aquatic center lot 6:15', 2], ['Silva family', 'Leaves Birch Ln. 6:20', 2]],
      roster: [['Ava P.', 1, 'Renee Park'], ['Lucas S.', 2, 'Marta Silva'], ['Mina T.', 3, 'Ken Tanaka'], ['Owen D.', 4, 'Riley Doyle'], ['Isla G.', 5, 'Sasha Green'], ['Kai L.', 6, 'Jamie Lee']],
      files: [['Meet heat sheet', 'Sunday invitational', null], ['Volunteer timer guide', 'Read before your shift', null]],
    },
  };

  // h = hours ago; seen = families who have opened it
  const SEED = [
    ['m1', 'u10', 'games', 'urgent', 1, 9, "Saturday's game moved to 9:30 AM, Field 4", "The league reshuffled the bracket. We're now on Field 4 at Riverside Park (the turf field by the north lot), not Field 2. Arrive by 9:00 for warm-up."],
    ['m2', 'u10', 'practice', 'important', 5, 12, 'Tuesday practice is indoors', "Fields are closed for reseeding. We're in the Lincoln Elementary gym, 5:30 to 6:30. Bring indoor shoes and a water bottle. No cleats on the gym floor."],
    ['m3', 'u10', 'fees', 'important', 26, 13, 'Winter season fee due Sunday', '$85 per player covers indoor field time and the end-of-season tournament.', { pay: 85 }],
    ['m4', 'u10', 'gear', 'fyi', 30, 14, 'Uniform orders close Friday', 'The size chart is in Files. Order one size up if your player is between sizes. They run small.'],
    ['m5', 'u10', 'carpool', 'fyi', 49, 15, 'Seats open for Saturday', 'Three seats are open across two cars. Claim one in the Carpool panel so drivers know who to wait for.'],
    ['m6', 'u10', 'volunteers', 'fyi', 74, 16, 'Snack rotation: the Nguyens have Saturday', 'Orange slices and water are plenty. Please keep it nut-free.'],
    ['m7', 'u10', 'games', 'fyi', 170, 16, 'Great effort on Saturday, a 3–2 win', 'Everyone played at least half the game. We will work on throw-ins this week.'],
    ['h1', 'hawks', 'practice', 'urgent', 2, 6, 'Practice cancelled tonight', 'The batting cages are closed for a repair. No practice tonight. We pick back up Thursday at 6:00.'],
    ['h2', 'hawks', 'games', 'important', 20, 10, 'Tournament bracket posted', 'We play at 8:00 AM Saturday on Diamond 2. The full bracket and field map are in Files.'],
    ['h3', 'hawks', 'gear', 'fyi', 52, 12, 'Helmet check on Thursday', 'Bring helmets to practice so we can check fit and chin straps before the tournament.'],
    ['h4', 'hawks', 'fees', 'fyi', 100, 13, 'Tournament fee collected, thank you', 'All 13 families are paid. Nothing more is due this season.'],
    ['s1', 'swim', 'games', 'important', 3, 11, 'Warm-ups start at 7:15 AM Sunday', 'Pool deck opens at 6:45. Swimmers should be in the water by 7:15. First heat is at 8:00.'],
    ['s2', 'swim', 'volunteers', 'important', 22, 15, 'Need 4 timers for Sunday', 'Each shift is 90 minutes. Reply to Coach Renee or sign up at the check-in table.'],
    ['s3', 'swim', 'practice', 'fyi', 60, 19, 'Holiday practice schedule', 'No practice Dec 24 through Jan 1. Optional open swim on Dec 30, 9 to 10 AM.'],
    ['s4', 'swim', 'gear', 'fyi', 120, 22, 'Team caps have arrived', 'Pick yours up at the front desk. One per swimmer; extras are $8.'],
  ].map(([id, team, ch, prio, h, seen, title, body, extra]) => ({ id, team, ch, prio, ts: Date.now() - h * 36e5, seen, title, body, by: TEAMS[team].coach, ...extra }));

  // dow: 0=Sun … 6=Sat, wk: weeks ahead
  const EVENTS = [
    ['e1', 'u10', 'game', 6, 0, '9:30 AM', 'vs. Eastside United', 'Riverside Park · Field 4', 'Was 11:00 AM on Field 2', 11],
    ['e2', 'u10', 'practice', 2, 0, '5:30 PM', 'Practice (indoors)', 'Lincoln Elementary gym', '', 13],
    ['e3', 'u10', 'practice', 4, 0, '5:30 PM', 'Practice', 'Riverside Park · Field 2', '', 12],
    ['e4', 'u10', 'game', 6, 1, '10:00 AM', 'at Northgate SC', 'Northgate Fields · Field A', '', 7],
    ['e5', 'hawks', 'game', 6, 0, '8:00 AM', 'Fall Classic, game 1', 'Legion Park · Diamond 2', '', 10],
    ['e6', 'hawks', 'practice', 4, 0, '6:00 PM', 'Practice + helmet check', 'Legion Park · Diamond 1', '', 9],
    ['e7', 'swim', 'game', 0, 0, '7:15 AM', 'Winter Invitational', 'Eastside Aquatic Center', '', 17],
    ['e8', 'swim', 'practice', 3, 0, '4:30 PM', 'Practice', 'Eastside Aquatic Center · Lanes 1–4', '', 15],
  ].map(([id, team, type, dow, wk, time, title, where, changed, going]) => {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (((dow - d.getDay() + 7) % 7) || 7) + wk * 7);
    const [hm, ap] = time.split(' '); const [hh, mm] = hm.split(':').map(Number);
    d.setHours((hh % 12) + (ap === 'PM' ? 12 : 0), mm);
    return { id, team, type, date: d, time, title, where, changed, going };
  }).sort((a, b) => a.date - b.date);

  /* ---------- state ---------- */
  const KEY = 'teamcomm.v1';
  const state = Object.assign({
    team: 'u10', channel: 'all', tab: 'updates', view: 'home', role: 'coach', prio: 'all', q: '',
    read: {}, ack: {}, rsvp: {}, todos: {}, seats: {}, paid: {}, signed: {}, posts: [],
    prefs: { important: true, digest: true, weather: true, quiet: false },
    draft: { ch: 'games', prio: 'important', title: '', body: '' },
  }, load());
  if (!TEAMS[state.team]) state.team = 'u10';
  const ui = { menu: false, panel: false, compose: false, search: false };
  const isPhone = () => matchMedia('(max-width: 720px)').matches;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ } }

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const team = () => TEAMS[state.team];
  const me = () => state.role === 'coach' ? { name: team().coach, init: 'CO', label: 'Coach view' } : { name: 'Parent', init: 'PA', label: 'Parent view' };
  const allMsgs = () => [...state.posts, ...SEED].sort((a, b) => b.ts - a.ts);
  const isRead = m => m.mine || (state.read[m.id] ?? (Date.now() - m.ts > 40 * 36e5));
  const fmtDay = d => d.toLocaleDateString('en-US', { weekday: 'long' });
  const fmtDate = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  function ago(ts) {
    const m = Math.max(0, Math.round((Date.now() - ts) / 6e4));
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    if (m < 24 * 60) return `${Math.round(m / 60)}h ago`;
    const d = Math.round(m / 1440);
    return d === 1 ? 'Yesterday' : `${d} days ago`;
  }
  function until(d) {
    const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
    return days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
  }
  function teamMsgs(t = state.team) { return allMsgs().filter(m => m.team === t); }
  function needsMe(m) { return m.prio !== 'fyi' && !isRead(m); }

  let toastTimer;
  function toast(text) {
    const el = $('#toast'); el.textContent = text; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- render: sidebar ---------- */
  function renderSidebar() {
    const t = team(), msgs = teamMsgs();
    const crest = (id) => `<span class="crest" style="background:${TEAMS[id].color}">${TEAMS[id].short}</span>`;
    const menu = ui.menu ? `<div class="team-menu" role="menu">${Object.keys(TEAMS).map(id => {
      const n = teamMsgs(id).filter(m => !isRead(m)).length;
      return `<button role="menuitem" data-action="team" data-id="${id}">${crest(id)}<span><span class="team-name">${esc(TEAMS[id].name)}</span><br><span class="team-sub">${TEAMS[id].sport} · ${TEAMS[id].families} families</span></span>${n ? `<span class="count" style="margin-left:auto">${n}</span>` : ''}</button>`;
    }).join('')}</div>` : '';
    const chans = CHANNELS.map(([id, name, glyph]) => {
      const list = id === 'all' ? msgs : msgs.filter(m => m.ch === id);
      const unread = list.filter(m => !isRead(m));
      const hot = unread.some(m => m.prio === 'urgent');
      const on = state.view === 'home' && state.tab === 'updates' && state.channel === id;
      return `<button class="chan${on ? ' on' : ''}" data-action="channel" data-id="${id}"${on ? ' aria-current="true"' : ''}>
        <span class="chan-dot">${glyph}</span>
        <span class="chan-text"><span class="chan-name">${name}</span><span class="chan-last">${list[0] ? esc(list[0].title) : 'Nothing yet'}</span></span>
        ${unread.length ? `<span class="count${hot ? ' hot' : ''}" aria-label="${unread.length} unread">${unread.length}</span>` : ''}
      </button>`;
    }).join('');
    $('#sidebar').innerHTML = `
      <div class="team-switch">
        <button class="team-btn" data-action="menu" aria-haspopup="menu" aria-expanded="${ui.menu}">
          ${crest(state.team)}
          <span><span class="team-name">${esc(t.name)}</span><br><span class="team-sub">${t.sport} · ${t.families} families</span></span>
          <span class="chev" aria-hidden="true">›</span>
        </button>${menu}
      </div>
      <input class="search" id="search" type="search" placeholder="Search updates" aria-label="Search updates" value="${esc(state.q)}">
      <div class="side-label">Channels</div>
      <div>${chans}</div>`;
  }

  /* ---------- render: main ---------- */
  function msgHTML(m, showTeam) {
    const t = TEAMS[m.team], unread = !isRead(m), acked = state.ack[m.id];
    let actions = '';
    if (state.role === 'coach') {
      const seen = m.mine ? 0 : m.seen, left = t.families - seen;
      actions = `<span class="meter" title="Families who opened this"><i><b style="width:${Math.round(seen / t.families * 100)}%"></b></i>Read by ${seen} of ${t.families}</span>` +
        (left > 0 ? `<button class="btn" data-action="nudge" data-id="${m.id}">Nudge ${left}</button>` : '');
    } else {
      if (m.pay) actions += state.paid[m.id]
        ? `<button class="btn done" disabled>Paid $${m.pay}</button>`
        : `<button class="btn primary" data-action="pay" data-id="${m.id}">Pay $${m.pay}</button>`;
      actions += `<button class="btn${acked ? ' done' : ''}" data-action="ack" data-id="${m.id}" aria-pressed="${!!acked}">${acked ? '✓ Got it' : 'Got it'}</button>`;
    }
    return `<article class="msg p-${m.prio}${unread ? ' unread' : ''}" data-action="read" data-id="${m.id}">
      <div class="msg-head"><span class="chip ${m.prio}">${PRIO[m.prio]}</span><span>${showTeam ? esc(t.name) + ' · ' : ''}${CH_NAME[m.ch]}</span><span>·</span><time>${ago(m.ts)}</time>${unread ? '<span class="sr">· New</span>' : ''}</div>
      <h3>${esc(m.title)}</h3>
      ${m.body ? `<p>${esc(m.body)}</p>` : ''}
      <div class="msg-foot"><span class="by">${esc(m.by)}</span>${actions}</div>
    </article>`;
  }

  function composerHTML() {
    const d = state.draft, t = team();
    const opts = (list, cur) => list.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`).join('');
    return `<form class="composer" id="composer" aria-label="New update">
      <div class="sheet-head"><strong>New update</strong><button type="button" class="link" data-action="close-drawers">Cancel</button></div>
      <span class="avatar" aria-hidden="true">${me().init}</span>
      <div>
        <input type="text" id="dTitle" maxlength="90" placeholder="What changed? e.g. Practice moved to 6:00" aria-label="Update headline" value="${esc(d.title)}">
        <textarea id="dBody" maxlength="600" placeholder="Details families need: where, when, what to bring" aria-label="Details">${esc(d.body)}</textarea>
        <div class="composer-row">
          <select id="dCh" aria-label="Channel">${opts(CHANNELS.slice(1), d.ch)}</select>
          <select id="dPrio" aria-label="Priority">${opts(Object.entries(PRIO), d.prio)}</select>
          <span class="hint">Urgent sends a push right away, even in quiet hours.</span>
          <button class="btn primary" type="submit">Send to ${t.families} families</button>
        </div>
      </div>
    </form>`;
  }

  function feedList() {
    const q = state.q.trim().toLowerCase();
    const list = teamMsgs().filter(m =>
      (state.channel === 'all' || m.ch === state.channel) &&
      (state.prio === 'all' || m.prio === state.prio) &&
      (!q || (m.title + ' ' + m.body).toLowerCase().includes(q)));
    return {
      title: (state.channel === 'all' ? 'Latest updates' : CH_NAME[state.channel]) + (q ? ` matching “${state.q.trim()}”` : ''),
      html: list.length ? list.map(m => msgHTML(m)).join('') : `<div class="empty">No updates here${q || state.prio !== 'all' ? ' for this filter' : ' yet'}.</div>`,
    };
  }

  function updatesHTML() {
    const t = team(), msgs = teamMsgs(), evs = EVENTS.filter(e => e.team === state.team);
    const game = evs.find(e => e.type === 'game'), prac = evs.find(e => e.type === 'practice');
    const need = msgs.filter(needsMe);
    const feed = feedList();
    const evCard = (e, kicker) => e ? `<button class="card" data-action="tab" data-id="schedule">
        <span class="card-kicker">${kicker} · ${until(e.date)}</span>
        <span class="card-big">${fmtDay(e.date)} ${e.time}</span>
        <span class="card-sub">${esc(e.title)} · ${esc(e.where)}</span>
        ${e.changed ? `<span class="changed">${esc(e.changed)}</span>` : ''}
      </button>` : `<div class="card"><span class="card-kicker">${kicker}</span><span class="card-sub">Nothing scheduled</span></div>`;
    const pills = [['all', 'All'], ...Object.entries(PRIO)].map(([v, l]) =>
      `<button class="pill${state.prio === v ? ' on' : ''}" data-action="prio" data-id="${v}" aria-pressed="${state.prio === v}">${l}</button>`).join('');
    const sum = need.length ? `${need.length} update${need.length > 1 ? 's' : ''} need${need.length > 1 ? '' : 's'} a look` : "You're caught up";
    return `
      ${ui.search || state.q ? `<input class="search m-search" id="msearch" type="search" placeholder="Search updates" aria-label="Search updates" value="${esc(state.q)}">` : ''}
      <header class="page-head team-head">
        <h1>${esc(t.name)}</h1>
        <p>${sum}${game ? ` · next game ${fmtDay(game.date)} at ${game.time}` : ''}</p>
      </header>
      <div class="cards">
        ${evCard(game, 'Next game')}
        ${evCard(prac, 'Next practice')}
        <button class="card${need.length ? ' alert' : ''}" data-action="needs">
          <span class="card-kicker">Needs a look</span>
          <span class="card-big">${need.length || 'All clear'}</span>
          <span class="card-sub">${need.length ? esc(need[0].title) : 'No unread urgent or important updates'}</span>
        </button>
      </div>
      <div class="section-row">
        <h2 id="feedTitle">${esc(feed.title)}</h2>
        <div class="pills">${pills}</div>
        <button class="link" data-action="read-all">Mark all read</button>
      </div>
      <div class="feed" id="feedWrap">${feed.html}</div>
      ${state.role === 'coach' ? composerHTML() : ''}`;
  }

  function rsvpHTML(e) {
    const r = state.rsvp[e.id];
    return `<div class="row-actions">
      <button class="btn${r === 'yes' ? ' done' : ''}" data-action="rsvp" data-id="${e.id}" data-v="yes" aria-pressed="${r === 'yes'}">${r === 'yes' ? '✓ Going' : 'Going'}</button>
      <button class="btn no${r === 'no' ? ' on' : ''}" data-action="rsvp" data-id="${e.id}" data-v="no" aria-pressed="${r === 'no'}">Can't go</button>
    </div>`;
  }

  function scheduleHTML() {
    const t = team(), evs = EVENTS.filter(e => e.team === state.team);
    return `<header class="page-head"><h1>Schedule</h1><p>Every game and practice for ${esc(t.name)}. Changes show in red.</p></header>
      <div class="rows">${evs.map(e => `<div class="row">
        <div class="datebox"><small>${e.date.toLocaleDateString('en-US', { weekday: 'short' })}</small>${e.date.getDate()}</div>
        <div class="row-main">
          <div class="row-title">${e.time} · ${esc(e.title)}</div>
          <div class="row-sub">${esc(e.where)} · ${e.going + (state.rsvp[e.id] === 'yes' ? 1 : 0)} of ${t.families} going</div>
          ${e.changed ? `<div class="changed">${esc(e.changed)}</div>` : ''}
        </div>
        ${rsvpHTML(e)}
      </div>`).join('')}</div>`;
  }

  function rosterHTML() {
    const t = team(), latest = teamMsgs()[0];
    return `<header class="page-head"><h1>Roster</h1><p>${t.roster.length} of ${t.families} families shown. Read status is for “${esc(latest ? latest.title : 'latest update')}”.</p></header>
      <div class="rows">${t.roster.map(([p, n, g], i) => {
        const seen = i % 4 !== 2;
        return `<div class="row"><span class="num">${n}</span>
          <div class="row-main"><div class="row-title">${esc(p)}</div><div class="row-sub">Guardian: ${esc(g)}</div></div>
          <span class="status${seen ? '' : ' off'}">${seen ? 'Read' : 'Not opened yet'}</span>
          ${!seen && state.role === 'coach' ? `<button class="btn" data-action="nudge-one" data-id="${esc(g)}">Nudge</button>` : ''}
        </div>`;
      }).join('')}</div>`;
  }

  function alertsHTML() {
    const list = allMsgs().filter(needsMe).sort((a, b) => PRIO_RANK[a.prio] - PRIO_RANK[b.prio] || b.ts - a.ts);
    return `<header class="page-head"><h1>Alerts</h1><p>Unread urgent and important updates across all your teams.</p></header>
      <div class="feed" style="margin-top:16px">${list.length ? list.map(m => msgHTML(m, true)).join('') : '<div class="empty">Nothing waiting on you. Nice.</div>'}</div>`;
  }

  function filesHTML() {
    const t = team();
    return `<header class="page-head"><h1>Files &amp; forms</h1><p>Everything ${esc(t.name)} families need, in one place.</p></header>
      <div class="rows">${t.files.map(([name, sub, signedBy], i) => {
        const id = state.team + i, mine = state.signed[id];
        const form = signedBy != null;
        return `<div class="row"><span class="num" aria-hidden="true">${form ? '✎' : '▤'}</span>
          <div class="row-main"><div class="row-title">${esc(name)}</div><div class="row-sub">${esc(sub)}${form ? ` · ${signedBy + (mine ? 1 : 0)} of ${t.families} signed` : ''}</div></div>
          ${form ? `<button class="btn${mine ? ' done' : ' primary'}" data-action="sign" data-id="${id}" aria-pressed="${!!mine}">${mine ? '✓ Signed' : 'Mark signed'}</button>` : '<span class="row-sub">Sample file</span>'}
        </div>`;
      }).join('')}</div>`;
  }

  function settingsHTML() {
    const p = state.prefs;
    const sw = (k, title, sub, locked) => `<label class="row switch">
      <input type="checkbox" data-pref="${k}" ${locked || p[k] ? 'checked' : ''} ${locked ? 'disabled' : ''}>
      <span class="row-main"><span class="row-title">${title}</span><br><span class="row-sub">${sub}</span></span></label>`;
    return `<header class="page-head"><h1>Settings</h1><p>Choose how updates reach you.</p></header>
      <div class="section-row"><h2>Viewing as</h2>
        <div class="seg">${['coach', 'parent'].map(r => `<button class="${state.role === r ? 'on' : ''}" data-action="set-role" data-id="${r}" aria-pressed="${state.role === r}">${r === 'coach' ? 'Coach' : 'Parent'}</button>`).join('')}</div>
      </div>
      <div class="section-row"><h2>Notifications</h2></div>
      <div class="rows" style="margin-top:0">
        ${sw('urgent', 'Urgent updates', 'Always pushed right away. Game changes and cancellations.', true)}
        ${sw('important', 'Important updates', 'Push notification when posted.')}
        ${sw('digest', 'FYI digest', 'One email each evening instead of a ping per post.')}
        ${sw('weather', 'Weather alerts', 'Heads-up when rain or heat may affect a game.')}
        ${sw('quiet', 'Quiet hours, 9 PM to 7 AM', 'Hold everything except urgent updates.')}
      </div>
      <div class="section-row"><h2>Plan</h2></div>
      <div class="plans" style="margin-top:0">
        <div class="plan"><div class="card-kicker">Family</div><div class="price">$7<small> / month</small></div>
          <ul><li>All teams your kids play on</li><li>Push, email and text delivery</li><li>Carpool and RSVP</li></ul></div>
        <div class="plan on"><div class="card-kicker">Team · current</div><div class="price">$399<small> / year</small></div>
          <ul><li>Covers every family on the team</li><li>Read receipts and nudges</li><li>Fee collection and reminders</li></ul></div>
      </div>
      <div class="section-row"><button class="link" data-action="reset">Reset demo data</button></div>`;
  }

  const TABS = [['updates', 'Updates'], ['schedule', 'Schedule'], ['roster', 'Roster']];
  const VIEW_TITLE = { alerts: 'Alerts', files: 'Files & forms', settings: 'Settings' };

  function renderMain() {
    const drawerBtns = `<span class="tabs-spacer"></span><button class="icon-btn panel" data-action="panel">This week</button>`;
    $('#tabs').innerHTML = state.view === 'home'
      ? `<div role="tablist" style="display:contents">${TABS.map(([id, l]) => `<button class="tab${state.tab === id ? ' on' : ''}" role="tab" aria-selected="${state.tab === id}" data-action="tab" data-id="${id}">${l}</button>`).join('')}</div>` + drawerBtns
      : `<span class="tabs-title">${VIEW_TITLE[state.view]}</span><button class="link" data-action="view" data-v="home">Back to team</button>` + drawerBtns;
    const html = state.view === 'alerts' ? alertsHTML() : state.view === 'files' ? filesHTML() : state.view === 'settings' ? settingsHTML()
      : state.tab === 'schedule' ? scheduleHTML() : state.tab === 'roster' ? rosterHTML() : updatesHTML();
    $('#content').innerHTML = html + `<p class="m-status">${statusHTML()}</p>`;
  }

  /* ---------- render: right bar, bottom bar, rail ---------- */
  function renderRight() {
    const t = team(), e = EVENTS.find(x => x.team === state.team);
    if (!e) { $('#rightbar').innerHTML = '<div class="rb-sub">Nothing scheduled.</div>'; return; }
    const todos = t.todos.map((x, i) => {
      const id = state.team + i, on = !!state.todos[id];
      return `<label class="todo${on ? ' done' : ''}"><input type="checkbox" data-todo="${id}" ${on ? 'checked' : ''}><span>${esc(x)}</span></label>`;
    }).join('');
    const rides = t.rides.map(([name, sub, seats], i) => {
      const id = state.team + i, mine = !!state.seats[id], left = seats - (mine ? 1 : 0);
      return `<div class="ride"><div class="ride-main"><div class="ride-name">${esc(name)}</div><div class="ride-sub">${esc(sub)} · ${left > 0 ? `${left} seat${left > 1 ? 's' : ''} open` : 'full'}</div></div>
        ${mine ? `<button class="btn done" data-action="seat" data-id="${id}" aria-pressed="true">✓ Yours</button>` : seats > 0 ? `<button class="btn" data-action="seat" data-id="${id}" aria-pressed="false">Claim</button>` : ''}</div>`;
    }).join('');
    $('#rightbar').innerHTML = `
      <div><div class="rb-title">${until(e.date)}: ${esc(e.title)}</div><div class="rb-sub">${fmtDate(e.date)} · ${e.time}</div></div>
      <div class="box">
        <div class="row-title">${esc(e.where)}</div>
        ${e.changed ? `<div class="changed">${esc(e.changed)}</div>` : ''}
        <div class="rb-sub">${e.going + (state.rsvp[e.id] === 'yes' ? 1 : 0)} of ${t.families} families going</div>
        ${rsvpHTML(e)}
      </div>
      <div><div class="rb-label">Bring &amp; remember</div>${todos}</div>
      <div><div class="rb-label">Forecast · sample data</div>
        <div class="box">
          <div class="wx"><span class="wx-temp">${t.wx.temp}°</span><span class="wx-meta">${t.wx.sky}<br>${t.wx.rain}% rain · ${t.wx.wind} mph wind</span></div>
          <div class="wx-status${t.wx.warn ? ' warn' : ''}">${esc(t.wx.status)}</div>
        </div>
      </div>
      <div><div class="rb-label">Carpool</div>${rides}</div>`;
  }

  function statusHTML() {
    const t = team(), latest = teamMsgs().find(m => !m.mine);
    return `<span class="ok">All updates delivered</span><span class="opt">${me().label}</span><span class="grow"></span>
      ${latest ? `<span class="opt">Latest read by ${latest.seen} of ${t.families} families</span>` : ''}<span>Team plan · $399/yr</span>`;
  }

  // phone header: team switcher, this-week panel, role avatar
  function renderHead() {
    const t = team();
    const crest = id => `<span class="crest" style="background:${TEAMS[id].color}">${TEAMS[id].short}</span>`;
    const menu = ui.menu ? `<div class="team-menu" role="menu">${Object.keys(TEAMS).map(id => {
      const n = teamMsgs(id).filter(m => !isRead(m)).length;
      return `<button role="menuitem" data-action="team" data-id="${id}">${crest(id)}<span><span class="team-name">${esc(TEAMS[id].name)}</span><br><span class="team-sub">${TEAMS[id].sport} · ${TEAMS[id].families} families</span></span>${n ? `<span class="count" style="margin-left:auto">${n}</span>` : ''}</button>`;
    }).join('')}</div>` : '';
    $('#mhead').innerHTML = `
      <div class="team-switch">
        <button class="mhead-team" data-action="menu" aria-haspopup="menu" aria-expanded="${ui.menu}">
          ${crest(state.team)}<span class="team-name">${esc(t.name)}</span><span class="chev" aria-hidden="true">⌄</span>
        </button>${menu}
      </div>
      <button class="link mhead-week" data-action="panel">This week</button>
      <button class="avatar" data-action="role" aria-label="${me().label}. Switch between coach and parent view">${me().init}</button>`;
  }

  // phone channel row: the sidebar's channels as one swipeable line
  function renderChips() {
    const el = $('#chips'), msgs = teamMsgs();
    el.hidden = !(state.view === 'home' && state.tab === 'updates');
    el.innerHTML = CHANNELS.map(([id, name]) => {
      const unread = (id === 'all' ? msgs : msgs.filter(m => m.ch === id)).filter(m => !isRead(m));
      const on = state.channel === id;
      return `<button class="pill${on ? ' on' : ''}" data-action="channel" data-id="${id}" aria-pressed="${on}">${name}${unread.length ? `<span class="count${unread.some(m => m.prio === 'urgent') ? ' hot' : ''}" aria-label="${unread.length} unread">${unread.length}</span>` : ''}</button>`;
    }).join('');
  }

  function renderChrome() {
    const t = team(), latest = teamMsgs().find(m => !m.mine);
    const alerts = allMsgs().filter(needsMe).length;
    const badge = $('#railBadge'); badge.hidden = !alerts; badge.textContent = alerts;
    document.querySelectorAll('.rail-btn[data-v]').forEach(b => {
      const on = b.dataset.v === state.view; b.classList.toggle('on', on);
      on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    });
    const av = $('#railAvatar'); av.textContent = me().init; av.title = `${me().label} · click to switch`;
    $('#bottombar').innerHTML = statusHTML();
    $('#fab').hidden = !(state.role === 'coach' && state.view === 'home' && state.tab === 'updates');
    const app = $('#app'); app.classList.toggle('show-panel', ui.panel); app.classList.toggle('show-compose', ui.compose);
  }

  function render() { renderSidebar(); renderHead(); renderChips(); renderMain(); renderRight(); renderChrome(); save(); }

  /* ---------- events ---------- */
  function go(patch) { Object.assign(state, patch); ui.menu = ui.compose = false; render(); $('#content').scrollTop = 0; }

  const actions = {
    view: el => go({ view: el.dataset.v }),
    search: () => { ui.search = true; go({ view: 'home', tab: 'updates' }); $(isPhone() ? '#msearch' : '#search').focus(); },
    role: () => { state.role = state.role === 'coach' ? 'parent' : 'coach'; render(); toast(`Switched to ${me().label.toLowerCase()}`); },
    'set-role': el => { state.role = el.dataset.id; render(); },
    menu: () => { ui.menu = !ui.menu; renderSidebar(); renderHead(); },
    team: el => go({ team: el.dataset.id, channel: 'all', prio: 'all', q: '' }),
    channel: el => go({ view: 'home', tab: 'updates', channel: el.dataset.id }),
    tab: el => go({ view: 'home', tab: el.dataset.id }),
    prio: el => { state.prio = el.dataset.id; render(); },
    needs: () => go({ view: 'alerts' }),
    panel: () => { ui.panel = !ui.panel; renderChrome(); },
    compose: () => { ui.compose = true; renderChrome(); $('#dTitle').focus(); },
    'close-drawers': () => { ui.panel = ui.compose = false; renderChrome(); },
    read: el => { if (!state.read[el.dataset.id]) { state.read[el.dataset.id] = true; render(); } },
    'read-all': () => { teamMsgs().forEach(m => { state.read[m.id] = true; }); render(); toast('All caught up'); },
    ack: el => { const id = el.dataset.id; state.ack[id] = !state.ack[id]; state.read[id] = true; render(); },
    pay: el => { state.paid[el.dataset.id] = true; state.read[el.dataset.id] = true; render(); toast('Marked as paid. Demo only, no card was charged.'); },
    nudge: el => { const m = allMsgs().find(x => x.id === el.dataset.id); toast(`Reminder queued for ${TEAMS[m.team].families - (m.mine ? 0 : m.seen)} families (demo)`); },
    'nudge-one': el => toast(`Reminder queued for ${el.dataset.id} (demo)`),
    rsvp: el => { const { id, v } = el.dataset; state.rsvp[id] = state.rsvp[id] === v ? null : v; render(); },
    seat: el => { const id = el.dataset.id; state.seats[id] = !state.seats[id]; render(); toast(state.seats[id] ? 'Seat claimed. The driver will see it.' : 'Seat released'); },
    sign: el => { state.signed[el.dataset.id] = !state.signed[el.dataset.id]; render(); },
    reset: () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } location.reload(); },
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (ui.menu && !e.target.closest('.team-switch')) { ui.menu = false; renderSidebar(); renderHead(); }
    if (!el) return;
    // a click on a control inside a message shouldn't also count as the message click
    actions[el.dataset.action]?.(el, e);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (ui.menu || ui.panel || ui.compose)) { ui.menu = ui.panel = ui.compose = false; renderSidebar(); renderHead(); renderChrome(); }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'search' || t.id === 'msearch') {
      state.q = t.value; save();
      if (state.view === 'home' && state.tab === 'updates') {
        // update the list in place so the field keeps focus and the phone keyboard stays up
        const f = feedList(); $('#feedWrap').innerHTML = f.html; $('#feedTitle').textContent = f.title;
      } else { state.view = 'home'; state.tab = 'updates'; renderChips(); renderMain(); renderChrome(); }
    }
    else if (t.id === 'dTitle') { state.draft.title = t.value; save(); }
    else if (t.id === 'dBody') { state.draft.body = t.value; save(); }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'dCh') state.draft.ch = t.value;
    else if (t.id === 'dPrio') state.draft.prio = t.value;
    else if (t.dataset.pref) state.prefs[t.dataset.pref] = t.checked;
    else if (t.dataset.todo) { state.todos[t.dataset.todo] = t.checked; renderRight(); }
    else return;
    save();
  });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'composer') return;
    e.preventDefault();
    const d = state.draft, title = d.title.trim();
    if (!title) { toast('Add a headline so families know what changed'); $('#dTitle').focus(); return; }
    state.posts.unshift({ id: 'p' + Date.now(), team: state.team, ch: d.ch, prio: d.prio, ts: Date.now(), seen: 0, title, body: d.body.trim(), by: team().coach, mine: true });
    state.draft = { ...d, title: '', body: '' };
    ui.search = false;
    go({ channel: 'all', prio: 'all', q: '' });
    toast(`Sent to ${team().families} families${d.prio === 'urgent' ? ' with an urgent push' : ''}`);
  });

  render();
})();
