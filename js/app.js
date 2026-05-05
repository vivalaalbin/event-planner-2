/* app.js – Viva Event Planner main application */

/* ══════════════════════════════════════════════════════
   CONSTANTS
══════════════════════════════════════════════════════ */
const PRESENCE_TYPES = [
  { id:'own_booth',        icon:'🏢', name:'Own Booth',           desc:'Full control: branding, demos, lead capture, meetings.' },
  { id:'isv_booth',        icon:'🤝', name:'ISV Booth',           desc:'Participation through an ISV partner booth.' },
  { id:'ihv_booth',        icon:'⚙️',  name:'IHV Booth',           desc:'Participation through a hardware/vendor partner booth.' },
  { id:'reseller_booth',   icon:'🛍️', name:'Reseller Booth',      desc:'Participation through a reseller partner booth.' },
  { id:'distributor_booth',icon:'📦', name:'Distributor Booth',   desc:'Participation through a distributor partner booth.' },
  { id:'attending',        icon:'👣', name:'Attending Event',     desc:'No booth — floor walking, meetings, side events.' },
  { id:'self_organised',   icon:'🎯', name:'Self-Organised Event', desc:'Viva runs the event: seminar, roundtable, workshop.' },
];

const AUDIENCES = [
  { id:'sme_merchants',        label:'SME Merchants' },
  { id:'enterprise_merchants', label:'Enterprise Merchants' },
  { id:'isvs',                 label:'ISVs' },
  { id:'ihvs',                 label:'IHVs' },
  { id:'resellers',            label:'Resellers' },
  { id:'distributors',         label:'Distributors' },
  { id:'mixed',                label:'Mixed' },
];

const FOCUSES = [
  { id:'retail',        label:'Retail' },
  { id:'horeca',        label:'Horeca' },
  { id:'ecommerce',     label:'eCommerce' },
  { id:'fintech',       label:'Fintech' },
  { id:'fiscalisation', label:'Fiscalisation' },
  { id:'enterprise',    label:'Enterprise' },
  { id:'payments_cp',   label:'Payments / Card Present' },
  { id:'payments_cnp',  label:'Payments / Card Not Present' },
  { id:'financing',     label:'Financial Services / Financing' },
  { id:'mixed',         label:'Mixed' },
];

const INPUT_METHODS = [
  { id:'utm_link',    icon:'🔗', name:'UTM Onboarding Link',        desc:'For SME merchant events with direct onboarding.' },
  { id:'mass_upload', icon:'📤', name:'Mass Upload',                desc:'Excel, CSV, Scan2Lead, badge exports, partner lists.' },
  { id:'partner_log', icon:'📋', name:'Partner Interaction Log',    desc:'For partner-heavy events: ISVs, IHVs, Resellers.' },
  { id:'manual',      icon:'✍️', name:'Manual Entry',              desc:'Summary numbers for small events.' },
  { id:'future_app',  icon:'📱', name:'Future Lead Capture App',   desc:'Placeholder for future integration (not yet active).' },
];

const COUNTRIES = [
  'Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Denmark',
  'Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy',
  'Latvia','Lithuania','Luxembourg','Malta','Netherlands','Norway','Poland',
  'Portugal','Romania','Slovakia','Slovenia','Spain','Sweden','Switzerland',
  'United Kingdom','Other',
];

const STATUS_META = {
  Draft:        { cls:'badge-draft',     label:'Draft' },
  Planned:      { cls:'badge-planned',   label:'Planned' },
  Completed:    { cls:'badge-completed', label:'Completed' },
  'Report Ready':{ cls:'badge-report',  label:'Report Ready' },
};

const FOLLOWUP_STATUSES = ['Open','In Progress','Completed','Blocked','Cancelled'];

/* ══════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════ */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt = {
  date: s => s ? new Date(s+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '—',
  money: n => n ? '€' + Number(n).toLocaleString() : '—',
  label: (list, id) => (list.find(x=>x.id===id)||{}).name || (list.find(x=>x.id===id)||{}).label || id || '—',
  labels: (list, ids=[]) => ids.map(id=>(list.find(x=>x.id===id)||{}).label||id).filter(Boolean),
};
const badge = status => {
  const m = STATUS_META[status] || STATUS_META.Draft;
  return `<span class="badge ${m.cls}">${esc(m.label)}</span>`;
};

/* ══════════════════════════════════════════════════════
   STATE
══════════════════════════════════════════════════════ */
const State = {
  page: 'home',          // home | create | event | kpis | summary | results | export | admin | admin-edit
  eventId: null,
  step: 1,               // 1-4 for create flow
  draft: null,           // event being created/edited
  kpiDraft: [],          // kpis being edited on KPI page

  getDraft() { return this.draft || Storage.createBlank(); },
  getEvent()  { return Storage.getEvent(this.eventId); },
};

/* ══════════════════════════════════════════════════════
   ROUTER
══════════════════════════════════════════════════════ */
const Router = {
  go(page, eventId = null, opts = {}) {
    State.page = page;
    State.eventId = eventId;
    if (opts.step !== undefined) State.step = opts.step;
    window.scrollTo(0, 0);
    App.render();
    // Update hash for back-button support
    const hash = eventId ? `#${page}/${eventId}` : `#${page}`;
    history.pushState({page, eventId}, '', hash);
  },

  init() {
    window.addEventListener('popstate', e => {
      if (e.state) { State.page = e.state.page; State.eventId = e.state.eventId; App.render(); }
      else { State.page = 'home'; State.eventId = null; App.render(); }
    });
    const hash = location.hash.replace('#','');
    if (hash) {
      const [page, id] = hash.split('/');
      State.page = page || 'home';
      State.eventId = id || null;
    }
    App.render();
  }
};

/* ══════════════════════════════════════════════════════
   VIEWS
══════════════════════════════════════════════════════ */
const Views = {

  /* ─── HOME ──────────────────────────────────────── */
  home() {
    const events = Storage.getEvents();
    const rows = events.map(ev => `
      <tr>
        <td><span class="event-name" data-id="${esc(ev.id)}">${esc(ev.eventName||'Untitled event')}</span></td>
        <td>${esc(ev.country||'—')}</td>
        <td>${fmt.date(ev.startDate)}${ev.endDate && ev.endDate !== ev.startDate ? ' – ' + fmt.date(ev.endDate) : ''}</td>
        <td>${fmt.label(PRESENCE_TYPES, ev.presenceType)}</td>
        <td>${badge(ev.status)}</td>
        <td class="text-right">
          <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${esc(ev.id)}">Edit</button>
          <button class="btn btn-ghost btn-sm" data-action="delete" data-id="${esc(ev.id)}">Delete</button>
        </td>
      </tr>`).join('');

    return `
      <div class="flex-between mb-4">
        <div class="page-header" style="margin:0">
          <h1>Event Planner</h1>
          <p>Plan, track and report on Viva event participation.</p>
        </div>
        <button class="btn btn-primary btn-lg" id="btn-new-event">+ New Event</button>
      </div>
      <div class="card" style="padding:0;overflow:hidden">
        ${events.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">📅</div>
            <h3>No events yet</h3>
            <p>Create your first event to get started.</p>
            <button class="btn btn-primary" id="btn-new-event-empty">+ Create Event</button>
          </div>` : `
          <table class="events-table">
            <thead><tr>
              <th>Event Name</th><th>Country</th><th>Date</th>
              <th>Presence Type</th><th>Status</th><th></th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>`}
      </div>`;
  },

  /* ─── CREATE / EDIT (steps 1–4) ─────────────────── */
  create() {
    const d = State.draft || Storage.createBlank();
    const steps = ['Event Details','Presence Type','Audience & Focus','Budget & Method'];
    const stepIndicator = `
      <div class="step-indicator">
        ${steps.map((s,i) => {
          const n = i + 1;
          const cls = n < State.step ? 'done' : n === State.step ? 'active' : '';
          const icon = n < State.step ? '✓' : n;
          return `${i > 0 ? '<div class="step-line"></div>' : ''}
            <div class="step-item ${cls}">
              <div class="step-num">${icon}</div>
              <span>${s}</span>
            </div>`;
        }).join('')}
      </div>`;

    let body = '';
    if (State.step === 1) body = this._step1(d);
    if (State.step === 2) body = this._step2(d);
    if (State.step === 3) body = this._step3(d);
    if (State.step === 4) body = this._step4(d);

    const isEdit = !!d.eventName;
    return `
      <div class="page-header">
        <h1>${isEdit ? 'Edit Event' : 'New Event'}</h1>
        <p>Step ${State.step} of 4 — ${steps[State.step-1]}</p>
      </div>
      ${stepIndicator}
      <div class="card" id="step-card">${body}</div>
      <div class="actions-bar">
        ${State.step > 1 ? '<button class="btn btn-ghost" id="btn-prev">← Back</button>' : '<button class="btn btn-ghost" id="btn-cancel">Cancel</button>'}
        <div class="spacer"></div>
        ${State.step < 4
          ? '<button class="btn btn-primary" id="btn-next">Continue →</button>'
          : '<button class="btn btn-primary" id="btn-get-kpis">Get KPI Recommendations →</button>'}
      </div>`;
  },

  _step1(d) {
    const countryOpts = COUNTRIES.map(c => `<option ${d.country===c?'selected':''}>${esc(c)}</option>`).join('');
    return `
      <div class="card-title">Event Details</div>
      <div class="form-group">
        <label>Event Name <span class="req">*</span></label>
        <input class="form-control" id="f-eventName" value="${esc(d.eventName)}" placeholder="e.g. EuroShop 2026">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Country <span class="req">*</span></label>
          <select class="form-control" id="f-country"><option value="">Select country…</option>${countryOpts}</select>
        </div>
        <div class="form-group">
          <label>City</label>
          <input class="form-control" id="f-city" value="${esc(d.city)}" placeholder="e.g. Düsseldorf">
        </div>
      </div>
      <div class="form-group">
        <label>Venue</label>
        <input class="form-control" id="f-venue" value="${esc(d.venue)}" placeholder="e.g. Messe Düsseldorf">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Start Date <span class="req">*</span></label>
          <input class="form-control" type="date" id="f-startDate" value="${esc(d.startDate)}">
        </div>
        <div class="form-group">
          <label>End Date</label>
          <input class="form-control" type="date" id="f-endDate" value="${esc(d.endDate)}">
        </div>
      </div>
      <div class="form-group">
        <label>Event Owner</label>
        <input class="form-control" id="f-eventOwner" value="${esc(d.eventOwner)}" placeholder="Name of responsible person">
      </div>
      <div class="form-group">
        <label>Event Description / Notes</label>
        <textarea class="form-control" id="f-objectives" placeholder="Purpose, context, background…">${esc(d.objectives)}</textarea>
      </div>`;
  },

  _step2(d) {
    return `
      <div class="card-title">How is Viva participating?</div>
      <div class="presence-grid" id="presence-grid">
        ${PRESENCE_TYPES.map(pt => `
          <div class="presence-card ${d.presenceType===pt.id?'selected':''}" data-pt="${esc(pt.id)}">
            <div class="pc-icon">${pt.icon}</div>
            <div class="pc-name">${esc(pt.name)}</div>
            <div class="pc-desc">${esc(pt.desc)}</div>
          </div>`).join('')}
      </div>`;
  },

  _step3(d) {
    const secIds = d.secondaryAudiences || [];
    return `
      <div class="card-title">Who is the main target audience?</div>
      <div class="audience-grid" id="audience-grid" style="margin-bottom:28px">
        ${AUDIENCES.map(a => `
          <div class="audience-card ${d.targetAudience===a.id?'selected':''}" data-aud="${esc(a.id)}">${esc(a.label)}</div>`).join('')}
      </div>
      <div class="card-title">Secondary audiences (optional)</div>
      <div class="audience-grid" id="secondary-grid" style="margin-bottom:28px">
        ${AUDIENCES.map(a => `
          <div class="audience-card ${secIds.includes(a.id)?'selected':''}" data-sec="${esc(a.id)}">${esc(a.label)}</div>`).join('')}
      </div>
      <div class="card-title">Event focus areas</div>
      <div class="focus-grid" id="focus-grid">
        ${FOCUSES.map(f => `
          <div class="focus-chip ${(d.eventFocus||[]).includes(f.id)?'selected':''}" data-focus="${esc(f.id)}">${esc(f.label)}</div>`).join('')}
      </div>`;
  },

  _step4(d) {
    return `
      <div class="card-title">Budget & Result Capture</div>
      <div class="form-row">
        <div class="form-group">
          <label>Planned Budget (€) <span class="req">*</span></label>
          <input class="form-control" type="number" id="f-plannedBudget" value="${esc(d.plannedBudget)}" placeholder="0">
        </div>
        <div class="form-group">
          <label>Planned Activities</label>
          <input class="form-control" id="f-plannedActivities" value="${esc(d.plannedActivities)}" placeholder="e.g. Demo days, partner meetings">
        </div>
      </div>
      <div class="card-title" style="margin-top:8px">How will results be captured?</div>
      <div class="presence-grid" id="method-grid">
        ${INPUT_METHODS.map(m => `
          <div class="presence-card ${d.resultInputMethod===m.id?'selected':''}" data-method="${esc(m.id)}">
            <div class="pc-icon">${m.icon}</div>
            <div class="pc-name">${esc(m.name)}</div>
            <div class="pc-desc">${esc(m.desc)}</div>
          </div>`).join('')}
      </div>`;
  },

  /* ─── EFFICIENCY CHECK ─────────────────────────── */
  _efficiencyCheck(ev) {
    const check = ThresholdEngine.check(ev);
    const meta = {
      success:  { icon: '✓', label: 'On Target',                  cls: 'eff-success'  },
      warning:  { icon: '⚠', label: 'Below Target',               cls: 'eff-warning'  },
      critical: { icon: '✕', label: 'Significantly Below Target',  cls: 'eff-critical' },
      neutral:  { icon: 'ℹ', label: 'Awaiting Data',              cls: 'eff-neutral'  },
    };
    const s = meta[check.status] || meta.neutral;

    const metrics = [];
    if (check.plannedCPL !== null) metrics.push({ val: ThresholdEngine.fmtMoney(check.plannedCPL), label: 'Planned Cost / QL' });
    if (check.threshold)           metrics.push({ val: ThresholdEngine.fmtMoney(check.threshold),  label: 'Recommended Max' });
    if (check.targetQL)            metrics.push({ val: String(check.targetQL),                     label: 'Target QL' });
    if (check.gap > 0)             metrics.push({ val: '+' + check.gap,                            label: 'Leads Needed', hi: true });

    return `
      <div class="eff-check ${s.cls}" id="eff-check-panel">
        <div class="eff-header">
          <div class="eff-icon">${s.icon}</div>
          <div class="eff-heading">
            <div class="eff-title">Event Efficiency Check</div>
            <div class="eff-subtitle">Cost per Qualified Lead analysis</div>
          </div>
          <span class="eff-status-badge">${s.label}</span>
        </div>
        ${metrics.length ? `<div class="eff-metrics">
          ${metrics.map(m => `<div class="eff-metric${m.hi ? ' eff-highlight' : ''}">
            <div class="eff-metric-val">${esc(m.val)}</div>
            <div class="eff-metric-label">${esc(m.label)}</div>
          </div>`).join('')}
        </div>` : ''}
        <div class="eff-message">${esc(check.message)}</div>
      </div>`;
  },

  /* ─── KPI PAGE ──────────────────────────────────── */
  kpis() {
    const ev = State.getEvent();
    const kpis = State.kpiDraft.length ? State.kpiDraft : (ev.selectedKpis||[]);
    // Build a temp ev with current draft targets for the efficiency check
    const evForCheck = { ...ev, selectedKpis: kpis };
    const cats = [...new Set(kpis.map(k=>k.category))];

    const cards = cats.map(cat => {
      const ks = kpis.filter(k=>k.category===cat);
      return `<div class="mb-4">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--slate-500);margin-bottom:8px">${esc(cat)}</div>
        <div class="kpi-list">
          ${ks.map(k => `
            <div class="kpi-card ${!k.editable?'non-editable':''}">
              <div class="kpi-info">
                <div class="kpi-name">${esc(k.name)} <span class="badge badge-cat">${esc(k.category)}</span></div>
                <div class="kpi-desc">${esc(k.description)}</div>
              </div>
              <div class="kpi-target">
                <label>Planned Target (${esc(k.unit)})</label>
                <input type="text" value="${esc(k.plannedTarget)}" data-kpi-id="${esc(k.id)}"
                  data-kpi-name="${esc(k.name)}" class="kpi-target-input"
                  ${!k.editable?'readonly style="background:var(--slate-50)"':''}>
              </div>
              <div class="kpi-actions">
                ${k.editable ? `<button class="btn btn-danger btn-sm" data-remove-kpi="${esc(k.id)}" title="Remove">✕</button>` : ''}
              </div>
            </div>`).join('')}
        </div>
      </div>`;
    }).join('');

    // Only show efficiency check if event has qualified leads KPI
    const hasQLKpi = kpis.some(k => k.name === 'Number of Qualified Leads');

    return `
      <div class="page-header">
        <h1>KPI Recommendations</h1>
        <p>${esc(ev.eventName)} · Based on your event setup, we recommend the KPIs below.</p>
      </div>
      <div class="insight-box">
        <div class="insight-title">Why these KPIs?</div>
        <p>Recommendations are based on <strong>${fmt.label(PRESENCE_TYPES,ev.presenceType)}</strong> presence
        with a primary audience of <strong>${fmt.label(AUDIENCES,ev.targetAudience)}</strong>.
        Edit targets, remove irrelevant KPIs, or add your own below.</p>
      </div>
      ${hasQLKpi ? this._efficiencyCheck(evForCheck) : ''}
      <div class="card">
        ${cards}
        <div class="divider"></div>
        <button class="btn btn-outline btn-sm" id="btn-add-kpi">+ Add Custom KPI</button>
      </div>
      <div class="actions-bar">
        <button class="btn btn-ghost" id="btn-back-to-create">← Edit Event Setup</button>
        <div class="spacer"></div>
        <button class="btn btn-primary btn-lg" id="btn-confirm-kpis">Confirm KPIs & Save Plan →</button>
      </div>`;
  },

  /* ─── ADMIN – Threshold rules list ─────────────── */
  admin() {
    const rules = Storage.getThresholds();
    const dirLabel = d => d === 'lessThanOrEqual' ? '≤ (max)' : '≥ (min)';
    const fmtBand = r => {
      if (r.budgetBandMax >= 999999999) return `€${Number(r.budgetBandMin).toLocaleString()}+`;
      return `€${Number(r.budgetBandMin).toLocaleString()} – €${Number(r.budgetBandMax).toLocaleString()}`;
    };

    return `
      <div class="flex-between mb-4">
        <div class="page-header" style="margin:0">
          <h1>Admin Settings</h1>
          <p>Configure KPI threshold rules for event efficiency checking.</p>
        </div>
        <button class="btn btn-primary" id="btn-new-threshold">+ New Rule</button>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">KPI Threshold Rules</div>
        <p style="font-size:13px;color:var(--slate-500);margin-bottom:16px">
          Rules define the maximum acceptable Cost per Qualified Lead per budget band.
          When a user's planned KPI target falls below the threshold, a warning is shown on the KPI planning screen.
        </p>
        ${rules.length === 0 ? `<div class="empty-state" style="padding:30px 20px">
          <div class="empty-icon">⚙</div>
          <p>No threshold rules configured. Click "New Rule" to add one.</p>
        </div>` : `
        <table class="admin-table">
          <thead><tr>
            <th>Rule Name</th><th>Budget Band</th><th>Max Cost / QL</th>
            <th>Direction</th><th>Severity</th><th>Status</th><th></th>
          </tr></thead>
          <tbody>
            ${rules.map(r => `<tr>
              <td><strong>${esc(r.name)}</strong></td>
              <td>${esc(fmtBand(r))}</td>
              <td><strong>€${Number(r.thresholdValue).toLocaleString()}</strong></td>
              <td>${esc(dirLabel(r.thresholdDirection))}</td>
              <td>${esc(r.severity)}</td>
              <td><span class="${r.active ? 'toggle-active' : 'toggle-inactive'}">${r.active ? 'Active' : 'Inactive'}</span></td>
              <td style="text-align:right;white-space:nowrap">
                <button class="btn btn-ghost btn-sm" data-edit-threshold="${esc(r.id)}">Edit</button>
                <button class="btn btn-danger btn-sm" data-delete-threshold="${esc(r.id)}">Delete</button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>`}
      </div>

      <div class="card" style="background:var(--blue-100);border-color:var(--blue-800)">
        <div class="card-title">About Efficiency Thresholds</div>
        <p style="font-size:13px;color:var(--slate-700);line-height:1.6">
          The <strong>Cost per Qualified Lead</strong> threshold helps country managers set commercially realistic
          KPI targets relative to their event budget. When a user's planned target would result in a cost per lead
          above the configured maximum, the app shows a warning and recommends the minimum lead target needed.
          <br><br>
          <strong>Formula:</strong> Planned Budget ÷ Target Qualified Leads = Planned Cost per Qualified Lead
        </p>
      </div>`;
  },

  /* ─── ADMIN – Create / Edit threshold rule ──────── */
  adminEditThreshold() {
    const ruleId = State.eventId;  // reusing eventId slot for rule id
    const existing = ruleId ? Storage.getThresholds().find(r => r.id === ruleId) : null;
    const r = existing || {
      id: '', name: '', kpiKey: 'costPerQualifiedLead',
      formula: 'plannedBudget / targetQualifiedLeads',
      applicablePresenceTypes: [], applicableTargetAudiences: [],
      budgetBandMin: 0, budgetBandMax: 999999999,
      currency: 'EUR', thresholdValue: 1000,
      thresholdDirection: 'lessThanOrEqual', severity: 'warning',
      active: true,
      messageTemplate: 'Your target of {targetQualifiedLeads} qualified leads results in a planned Cost per Qualified Lead of €{plannedCostPerQualifiedLead}. For this budget band, the recommended maximum is €{thresholdValue}. Increase the qualified lead target to at least {requiredQualifiedLeads}.',
    };

    const checkboxGroup = (name, items, selected) => items.map(item => `
      <label class="form-check-item">
        <input type="checkbox" name="${name}" value="${esc(item.id)}" ${(selected||[]).includes(item.id)?'checked':''}>
        ${esc(item.name || item.label)}
      </label>`).join('');

    return `
      <div class="page-header">
        <h1>${existing ? 'Edit Threshold Rule' : 'New Threshold Rule'}</h1>
        <p>Define when a warning should appear on the KPI planning screen.</p>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Rule Definition</div>
        <div class="form-row">
          <div class="form-group">
            <label>Rule Name <span class="req">*</span></label>
            <input class="form-control" id="tr-name" value="${esc(r.name)}" placeholder="e.g. Cost per Qualified Lead — Medium Event">
          </div>
          <div class="form-group">
            <label>KPI</label>
            <select class="form-control" id="tr-kpiKey">
              <option value="costPerQualifiedLead" ${r.kpiKey==='costPerQualifiedLead'?'selected':''}>Cost per Qualified Lead</option>
            </select>
          </div>
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label>Budget Band Min (€) <span class="req">*</span></label>
            <input class="form-control" type="number" id="tr-bandMin" value="${esc(r.budgetBandMin)}" placeholder="0">
          </div>
          <div class="form-group">
            <label>Budget Band Max (€) <span class="req">*</span></label>
            <input class="form-control" type="number" id="tr-bandMax" value="${esc(r.budgetBandMax === 999999999 ? '' : r.budgetBandMax)}" placeholder="Leave blank for no upper limit">
          </div>
          <div class="form-group">
            <label>Currency</label>
            <input class="form-control" id="tr-currency" value="${esc(r.currency)}" placeholder="EUR">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Threshold Value (max acceptable €/QL) <span class="req">*</span></label>
            <input class="form-control" type="number" id="tr-threshold" value="${esc(r.thresholdValue)}" placeholder="e.g. 1000">
          </div>
          <div class="form-group">
            <label>Direction</label>
            <select class="form-control" id="tr-direction">
              <option value="lessThanOrEqual" ${r.thresholdDirection==='lessThanOrEqual'?'selected':''}>≤ Max (cost must not exceed threshold)</option>
              <option value="greaterThanOrEqual" ${r.thresholdDirection==='greaterThanOrEqual'?'selected':''}>≥ Min (value must reach threshold)</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Warning Severity</label>
            <select class="form-control" id="tr-severity">
              <option value="warning"  ${r.severity==='warning' ?'selected':''}>Warning (amber)</option>
              <option value="critical" ${r.severity==='critical'?'selected':''}>Critical (red)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Active</label>
            <select class="form-control" id="tr-active">
              <option value="true"  ${r.active?'selected':''}>Active</option>
              <option value="false" ${!r.active?'selected':''}>Inactive</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Applicability (leave all unchecked to apply to all)</div>
        <div class="form-group">
          <label>Presence Types</label>
          <div class="form-check-group" id="tr-presence">
            ${checkboxGroup('tr-presence', PRESENCE_TYPES, r.applicablePresenceTypes)}
          </div>
        </div>
        <div class="form-group">
          <label>Target Audiences</label>
          <div class="form-check-group" id="tr-audience">
            ${checkboxGroup('tr-audience', AUDIENCES.map(a=>({...a,name:a.label})), r.applicableTargetAudiences)}
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Warning Message Template</div>
        <p style="font-size:12px;color:var(--slate-500);margin-bottom:10px">
          Use placeholders: <code>{targetQualifiedLeads}</code>, <code>{plannedCostPerQualifiedLead}</code>,
          <code>{thresholdValue}</code>, <code>{requiredQualifiedLeads}</code>
        </p>
        <div class="form-group" style="margin:0">
          <textarea class="form-control" id="tr-messageTemplate" rows="4">${esc(r.messageTemplate)}</textarea>
        </div>
      </div>

      <div class="actions-bar">
        <button class="btn btn-ghost" id="btn-cancel-threshold">← Back to Admin</button>
        <div class="spacer"></div>
        <button class="btn btn-primary" id="btn-save-threshold">Save Rule</button>
      </div>`;
  },

  /* ─── SUMMARY ───────────────────────────────────── */
  summary() {
    const ev = State.getEvent();
    const kpis = ev.selectedKpis || [];
    const focusLabels = fmt.labels(FOCUSES, ev.eventFocus);
    const secLabels   = fmt.labels(AUDIENCES, ev.secondaryAudiences);
    const budgetVar = (ev.actualBudget && ev.plannedBudget)
      ? (Number(ev.actualBudget) - Number(ev.plannedBudget))
      : null;

    return `
      <div class="page-header">
        <h1>${esc(ev.eventName)}</h1>
        <p>${esc(ev.country)} · ${fmt.date(ev.startDate)} – ${fmt.date(ev.endDate)} · ${badge(ev.status)}</p>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Event Overview</div>
        <div class="detail-grid">
          <div class="detail-item"><div class="detail-label">Venue</div><div class="detail-value">${esc(ev.venue||'—')}</div></div>
          <div class="detail-item"><div class="detail-label">Event Owner</div><div class="detail-value">${esc(ev.eventOwner||'—')}</div></div>
          <div class="detail-item"><div class="detail-label">Presence Type</div><div class="detail-value">${fmt.label(PRESENCE_TYPES,ev.presenceType)}</div></div>
          <div class="detail-item"><div class="detail-label">Result Input Method</div><div class="detail-value">${fmt.label(INPUT_METHODS,ev.resultInputMethod)}</div></div>
          <div class="detail-item">
            <div class="detail-label">Target Audience</div>
            <div class="detail-value">${fmt.label(AUDIENCES,ev.targetAudience)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Event Focus</div>
            <div class="detail-tags">${focusLabels.map(l=>`<span class="detail-tag">${esc(l)}</span>`).join('') || '<span class="detail-value empty">—</span>'}</div>
          </div>
          ${secLabels.length ? `<div class="detail-item"><div class="detail-label">Secondary Audiences</div><div class="detail-tags">${secLabels.map(l=>`<span class="detail-tag">${esc(l)}</span>`).join('')}</div></div>` : ''}
          <div class="detail-item">
            <div class="detail-label">Objectives</div>
            <div class="detail-value" style="font-size:13px">${esc(ev.objectives||'—')}</div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Budget</div>
        <div class="stat-grid">
          <div class="stat-box">
            <div class="stat-val">${fmt.money(ev.plannedBudget)}</div>
            <div class="stat-label">Planned Budget</div>
          </div>
          ${ev.actualBudget ? `<div class="stat-box">
            <div class="stat-val">${fmt.money(ev.actualBudget)}</div>
            <div class="stat-label">Actual Budget</div>
          </div>` : ''}
          ${budgetVar !== null ? `<div class="stat-box" style="background:${budgetVar>0?'#fef2f2':'#f0fdf4'}">
            <div class="stat-val" style="color:${budgetVar>0?'var(--red)':'var(--green)'}">
              ${budgetVar > 0 ? '+' : ''}${fmt.money(budgetVar)}
            </div>
            <div class="stat-label">Variance</div>
          </div>` : ''}
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Selected KPIs (${kpis.length})</div>
        ${kpis.length === 0 ? '<p class="text-muted">No KPIs configured yet.</p>' :
          `<table class="results-table" style="font-size:12px">
            <thead><tr><th>KPI</th><th>Category</th><th>Target</th>${ev.status==='Completed'||ev.actualBudget?'<th>Actual</th>':''}</tr></thead>
            <tbody>
              ${kpis.map(k=>`<tr>
                <td><strong>${esc(k.name)}</strong><br><span style="color:var(--slate-400);font-size:11px">${esc(k.description)}</span></td>
                <td><span class="badge badge-cat">${esc(k.category)}</span></td>
                <td>${esc(k.plannedTarget||'—')} ${esc(k.unit)}</td>
                ${ev.status==='Completed'||ev.actualBudget?`<td class="result-actual">${esc(k.actualResult||'—')}</td>`:''}
              </tr>`).join('')}
            </tbody>
          </table>`}
      </div>

      ${ev.followUpActions && ev.followUpActions.length ? `
      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Follow-up Actions</div>
        <table class="followup-table">
          <thead><tr><th>Action</th><th>Owner</th><th>Due Date</th><th>Status</th></tr></thead>
          <tbody>
            ${ev.followUpActions.map(f=>`<tr>
              <td>${esc(f.action)}</td><td>${esc(f.owner)}</td>
              <td>${fmt.date(f.dueDate)}</td>
              <td><span class="badge ${f.status==='Completed'?'badge-completed':f.status==='In Progress'?'badge-planned':'badge-draft'}">${esc(f.status)}</span></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>` : ''}

      ${ev.keyTakeaways ? `
      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Key Takeaways</div>
        <p style="font-size:13px;line-height:1.6">${esc(ev.keyTakeaways)}</p>
        ${ev.improvementActions?`<div class="divider"></div><div class="card-title" style="margin-bottom:8px">Improvements for Next Event</div><p style="font-size:13px;line-height:1.6">${esc(ev.improvementActions)}</p>`:''}
      </div>` : ''}

      <div class="actions-bar">
        <button class="btn btn-ghost" id="btn-home">← All Events</button>
        <div class="spacer"></div>
        <button class="btn btn-outline" id="btn-edit-event">Edit Setup</button>
        <button class="btn btn-outline" id="btn-edit-kpis">Edit KPIs</button>
        ${ev.status !== 'Completed' ? `<button class="btn btn-primary" id="btn-go-results">Enter Results →</button>` : ''}
        <button class="btn btn-primary" id="btn-go-export">Export Report →</button>
      </div>`;
  },

  /* ─── RESULTS ───────────────────────────────────── */
  results() {
    const ev = State.getEvent();
    const kpis = ev.selectedKpis || [];
    const fas  = ev.followUpActions || [];

    const faRows = fas.map((f, i) => `
      <tr>
        <td><input class="fa-action" data-i="${i}" value="${esc(f.action)}" placeholder="Describe action…"></td>
        <td><input class="fa-owner" data-i="${i}" value="${esc(f.owner)}" placeholder="Owner name"></td>
        <td><input type="date" class="fa-due" data-i="${i}" value="${esc(f.dueDate)}"></td>
        <td><select class="fa-status" data-i="${i}">${FOLLOWUP_STATUSES.map(s=>`<option ${f.status===s?'selected':''}>${s}</option>`).join('')}</select></td>
        <td><input class="fa-notes" data-i="${i}" value="${esc(f.notes)}" placeholder="Notes…"></td>
        <td><button class="btn btn-danger btn-sm" data-remove-fa="${i}">✕</button></td>
      </tr>`).join('');

    return `
      <div class="page-header">
        <h1>Post-Event Results</h1>
        <p>${esc(ev.eventName)} · ${esc(ev.country)} · ${fmt.date(ev.startDate)}</p>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Budget</div>
        <div class="form-row">
          <div class="form-group">
            <label>Actual Budget (€)</label>
            <input class="form-control" type="number" id="f-actualBudget" value="${esc(ev.actualBudget)}" placeholder="Total actual spend">
            ${ev.plannedBudget?`<div class="form-hint">Planned: ${fmt.money(ev.plannedBudget)}</div>`:''}
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">KPI Results</div>
        <table class="results-table">
          <thead><tr><th>KPI</th><th>Category</th><th>Planned Target</th><th>Actual Result</th></tr></thead>
          <tbody>
            ${kpis.map(k=>`<tr>
              <td>
                <strong>${esc(k.name)}</strong>
                <div style="font-size:11px;color:var(--slate-400)">${esc(k.description)}</div>
              </td>
              <td><span class="badge badge-cat">${esc(k.category)}</span></td>
              <td class="result-planned">${esc(k.plannedTarget||'—')} ${esc(k.unit)}</td>
              <td>
                ${k.name === 'Planned Budget' ? `<span class="result-actual">${fmt.money(ev.plannedBudget)}</span>` :
                  `<input class="result-input" data-kpi-id="${esc(k.id)}" value="${esc(k.actualResult)}" placeholder="Enter result…">`}
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Follow-up Actions</div>
        <table class="followup-table" id="fa-table">
          <thead><tr><th>Action</th><th>Owner</th><th>Due Date</th><th>Status</th><th>Notes</th><th></th></tr></thead>
          <tbody id="fa-body">${faRows}</tbody>
        </table>
        <div style="margin-top:10px">
          <button class="btn btn-outline btn-sm" id="btn-add-fa">+ Add Follow-up Action</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Event Debrief</div>
        <div class="form-group">
          <label>Key Takeaways</label>
          <textarea class="form-control" id="f-keyTakeaways" rows="4" placeholder="What went well? What surprised you? Key observations…">${esc(ev.keyTakeaways)}</textarea>
        </div>
        <div class="form-group">
          <label>Improvements for Next Event</label>
          <textarea class="form-control" id="f-improvementActions" rows="3" placeholder="What would you do differently next time?">${esc(ev.improvementActions)}</textarea>
        </div>
      </div>

      <div class="actions-bar">
        <button class="btn btn-ghost" id="btn-back-summary">← Back to Summary</button>
        <div class="spacer"></div>
        <button class="btn btn-outline" id="btn-save-results">Save Progress</button>
        <button class="btn btn-success" id="btn-mark-completed">✓ Mark as Completed</button>
        <button class="btn btn-primary" id="btn-results-export">Export Report →</button>
      </div>`;
  },

  /* ─── EXPORT ────────────────────────────────────── */
  export() {
    const ev = State.getEvent();
    const reportType = ev.reportType || 'Short Report';

    const shortSections = [
      'Event Overview','Objectives & Target Audience','Viva Presence Type',
      'Budget (Planned vs Actual)','KPIs & Planned Targets','Actual Results',
      'Leads / Opportunities Captured','Follow-up Owners & Next Actions',
      'Key Takeaways','Improvements for Next Event',
    ];
    const fullSections = [
      'Cover Page','Executive Summary','Budget Overview',
      'Lead Analysis','Visitor Mix','Product / Topic Interest',
      'Demos Shown','Partner / Merchant Segmentation',
      'Sales Funnel & Pipeline Analysis','Marketing Performance',
      'Follow-up Status','Key Strategic Insights',
      'What to Improve','Methodology Appendix',
    ];
    const sections = reportType === 'Short Report' ? shortSections : fullSections;

    return `
      <div class="page-header">
        <h1>Export Report</h1>
        <p>${esc(ev.eventName)} · ${esc(ev.country)}</p>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Select Report Type</div>
        <div class="report-toggle">
          <button class="rt-btn ${reportType==='Short Report'?'active':''}" data-rt="Short Report">Short Report</button>
          <button class="rt-btn ${reportType==='Full Report'?'active':''}" data-rt="Full Report">Full Report</button>
        </div>
        <div style="font-size:13px;color:var(--slate-500)">
          ${reportType === 'Short Report'
            ? 'A concise post-event summary for internal sharing. Suitable for most events.'
            : 'A comprehensive strategic report modelled on large events with your own booth.'}
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-title">Report Sections</div>
        <ul class="section-list">
          ${sections.map((s,i)=>`<li><div class="section-num">${i+1}</div>${esc(s)}</li>`).join('')}
        </ul>
      </div>

      <div class="insight-box">
        <div class="insight-title">Word Document Style</div>
        <p>The exported .docx uses Viva brand colours matching the EuroShop 2026 report — Calibri font,
        blue section headings, stat boxes for key metrics, and formatted tables for KPIs and budget.</p>
      </div>

      <div class="actions-bar">
        <button class="btn btn-ghost" id="btn-back-from-export">← Back to Summary</button>
        <div class="spacer"></div>
        <button class="btn btn-primary btn-lg" id="btn-generate-report">⬇ Generate Word Report</button>
      </div>`;
  },
};

/* ══════════════════════════════════════════════════════
   HANDLERS
══════════════════════════════════════════════════════ */
const Handlers = {

  saveStep1() {
    const d = State.draft;
    d.eventName = $('#f-eventName').value.trim();
    d.country   = $('#f-country').value;
    d.city      = $('#f-city').value.trim();
    d.venue     = $('#f-venue').value.trim();
    d.startDate = $('#f-startDate').value;
    d.endDate   = $('#f-endDate').value;
    d.eventOwner= $('#f-eventOwner').value.trim();
    d.objectives= $('#f-objectives').value.trim();
    if (!d.eventName) { alert('Please enter an event name.'); return false; }
    if (!d.country)   { alert('Please select a country.');    return false; }
    if (!d.startDate) { alert('Please enter a start date.');  return false; }
    return true;
  },

  saveStep2() {
    if (!State.draft.presenceType) { alert('Please select a presence type.'); return false; }
    return true;
  },

  saveStep3() {
    if (!State.draft.targetAudience) { alert('Please select a primary audience.'); return false; }
    return true;
  },

  saveStep4() {
    const d = State.draft;
    d.plannedBudget     = $('#f-plannedBudget').value;
    d.plannedActivities = $('#f-plannedActivities').value.trim();
    if (!d.plannedBudget)     { alert('Please enter a planned budget.');         return false; }
    if (!d.resultInputMethod) { alert('Please select a result input method.');   return false; }
    return true;
  },

  collectKpiDraft() {
    const kpis = [...State.kpiDraft];
    $$('.kpi-target-input').forEach(inp => {
      const k = kpis.find(x => x.id === inp.dataset.kpiId);
      if (k) k.plannedTarget = inp.value;
    });
    State.kpiDraft = kpis;
  },

  collectFollowUpActions(ev) {
    const rows = $$('#fa-body tr');
    ev.followUpActions = rows.map((_, i) => ({
      id: ev.followUpActions[i]?.id || 'fa_' + Date.now() + '_' + i,
      action:  $(`.fa-action[data-i="${i}"]`)?.value || '',
      owner:   $(`.fa-owner[data-i="${i}"]`)?.value  || '',
      dueDate: $(`.fa-due[data-i="${i}"]`)?.value    || '',
      status:  $(`.fa-status[data-i="${i}"]`)?.value || 'Open',
      notes:   $(`.fa-notes[data-i="${i}"]`)?.value  || '',
    })).filter(f => f.action.trim());
    return ev;
  },

  addFollowUpRow(ev) {
    const newFa = { id:'fa_'+Date.now(), action:'', owner:'', dueDate:'', status:'Open', notes:'' };
    ev.followUpActions.push(newFa);
    Storage.saveEvent(ev);
    Router.go('results', ev.id);
  },
};

/* ══════════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════════ */
const App = {
  render() {
    const nav = document.getElementById('nav-content');
    const app = document.getElementById('app');
    const ev  = State.eventId ? Storage.getEvent(State.eventId) : null;

    // Nav
    if (State.page === 'home') {
      nav.innerHTML = `<button class="nav-admin-btn" id="btn-nav-admin">⚙ Admin</button>`;
    } else if (State.page === 'admin' || State.page === 'admin-edit') {
      nav.innerHTML = `<button class="nav-back" id="nav-back-btn">← All Events</button>
        <span style="color:rgba(255,255,255,.5);margin:0 8px">|</span>
        <span style="color:rgba(255,255,255,.8);font-size:13px">Admin Settings</span>`;
    } else {
      nav.innerHTML = `<button class="nav-back" id="nav-back-btn">← All Events</button>
        <span style="color:rgba(255,255,255,.5);margin:0 8px">|</span>
        <span style="color:rgba(255,255,255,.8);font-size:13px">${esc(ev?.eventName || 'New Event')}</span>`;
    }

    // Page
    switch (State.page) {
      case 'home':       app.innerHTML = Views.home();           break;
      case 'create':     app.innerHTML = Views.create();         break;
      case 'kpis':       app.innerHTML = Views.kpis();           break;
      case 'summary':    app.innerHTML = Views.summary();        break;
      case 'results':    app.innerHTML = Views.results();        break;
      case 'export':     app.innerHTML = Views.export();         break;
      case 'admin':      app.innerHTML = Views.admin();          break;
      case 'admin-edit': app.innerHTML = Views.adminEditThreshold(); break;
      default:           app.innerHTML = Views.home();
    }

    this.bind();
  },

  bind() {
    const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

    // NAV
    on('#nav-back-btn',   'click', () => Router.go('home'));
    on('#btn-nav-admin',  'click', () => Router.go('admin'));

    // HOME
    on('#btn-new-event',       'click', () => this.startCreate());
    on('#btn-new-event-empty', 'click', () => this.startCreate());

    $$('.event-name').forEach(el => el.addEventListener('click', () => {
      Router.go('summary', el.dataset.id);
    }));
    $$('[data-action]').forEach(el => el.addEventListener('click', () => {
      const { action, id } = el.dataset;
      if (action === 'edit') this.editEvent(id);
      if (action === 'delete') { if (confirm('Delete this event?')) { Storage.deleteEvent(id); App.render(); } }
    }));

    // CREATE STEPS
    on('#btn-cancel', 'click', () => { State.draft = null; State.step = 1; Router.go('home'); });
    on('#btn-prev',   'click', () => { this.prevStep(); });
    on('#btn-next',   'click', () => { this.nextStep(); });
    on('#btn-get-kpis','click',() => { this.finishCreate(); });

    // Step 2 - presence cards
    $$('[data-pt]').forEach(el => el.addEventListener('click', () => {
      $$('[data-pt]').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
      State.draft.presenceType = el.dataset.pt;
    }));

    // Step 3 - audience, secondary, focus
    $$('[data-aud]').forEach(el => el.addEventListener('click', () => {
      $$('[data-aud]').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
      State.draft.targetAudience = el.dataset.aud;
    }));
    $$('[data-sec]').forEach(el => el.addEventListener('click', () => {
      el.classList.toggle('selected');
      const id = el.dataset.sec;
      const arr = State.draft.secondaryAudiences;
      const idx = arr.indexOf(id);
      if (idx >= 0) arr.splice(idx, 1); else arr.push(id);
    }));
    $$('[data-focus]').forEach(el => el.addEventListener('click', () => {
      el.classList.toggle('selected');
      const id = el.dataset.focus;
      const arr = State.draft.eventFocus;
      const idx = arr.indexOf(id);
      if (idx >= 0) arr.splice(idx, 1); else arr.push(id);
    }));

    // Step 4 - method cards
    $$('[data-method]').forEach(el => el.addEventListener('click', () => {
      $$('[data-method]').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
      State.draft.resultInputMethod = el.dataset.method;
    }));

    // KPI PAGE
    on('#btn-back-to-create', 'click', () => { State.step = 4; Router.go('create'); });
    on('#btn-add-kpi', 'click', () => this.addCustomKPI());
    on('#btn-confirm-kpis', 'click', () => this.confirmKPIs());
    $$('[data-remove-kpi]').forEach(el => el.addEventListener('click', () => {
      Handlers.collectKpiDraft();
      State.kpiDraft = State.kpiDraft.filter(k => k.id !== el.dataset.removeKpi);
      App.render();
    }));

    // KPI PAGE – live efficiency check update when QL target changes
    $$('.kpi-target-input').forEach(inp => {
      if (inp.dataset.kpiName === 'Number of Qualified Leads') {
        inp.addEventListener('input', () => {
          const panel = document.getElementById('eff-check-panel');
          if (!panel) return;
          // Build a temp ev with the updated target
          const ev = State.getEvent();
          const kpis = State.kpiDraft.length ? [...State.kpiDraft] : [...(ev.selectedKpis||[])];
          const k = kpis.find(x => x.name === 'Number of Qualified Leads');
          if (k) k.plannedTarget = inp.value;
          const evForCheck = { ...ev, selectedKpis: kpis };
          const html = Views._efficiencyCheck(evForCheck);
          // Replace just the panel
          const tmp = document.createElement('div');
          tmp.innerHTML = html;
          panel.replaceWith(tmp.firstElementChild);
        });
      }
    });

    // SUMMARY
    on('#btn-home', 'click', () => Router.go('home'));
    on('#btn-edit-event', 'click', () => {
      const ev = State.getEvent();
      State.draft = { ...ev };
      State.step = 1;
      Router.go('create');
    });
    on('#btn-edit-kpis', 'click', () => {
      const ev = State.getEvent();
      State.kpiDraft = JSON.parse(JSON.stringify(ev.selectedKpis || []));
      Router.go('kpis', ev.id);
    });
    on('#btn-go-results', 'click', () => Router.go('results', State.eventId));
    on('#btn-go-export',  'click', () => Router.go('export',  State.eventId));

    // RESULTS
    on('#btn-back-summary', 'click', () => Router.go('summary', State.eventId));
    on('#btn-add-fa', 'click', () => {
      const ev = this.collectResultsDraft();
      Handlers.addFollowUpRow(ev);
    });
    $$('[data-remove-fa]').forEach(el => el.addEventListener('click', () => {
      const ev = this.collectResultsDraft();
      ev.followUpActions.splice(Number(el.dataset.removeFa), 1);
      Storage.saveEvent(ev);
      Router.go('results', ev.id);
    }));
    on('#btn-save-results', 'click', () => {
      const ev = this.collectResultsDraft();
      Storage.saveEvent(ev);
      this.flash('Results saved!');
    });
    on('#btn-mark-completed', 'click', () => {
      const ev = this.collectResultsDraft();
      ev.status = 'Completed';
      Storage.saveEvent(ev);
      Router.go('summary', ev.id);
    });
    on('#btn-results-export', 'click', () => {
      const ev = this.collectResultsDraft();
      Storage.saveEvent(ev);
      Router.go('export', ev.id);
    });

    // ADMIN – threshold list
    on('#btn-new-threshold', 'click', () => { State.eventId = null; Router.go('admin-edit'); });
    $$('[data-edit-threshold]').forEach(el => el.addEventListener('click', () => {
      State.eventId = el.dataset.editThreshold;
      Router.go('admin-edit');
    }));
    $$('[data-delete-threshold]').forEach(el => el.addEventListener('click', () => {
      if (confirm('Delete this threshold rule?')) {
        Storage.deleteThreshold(el.dataset.deleteThreshold);
        App.render();
      }
    }));

    // ADMIN – threshold edit form
    on('#btn-cancel-threshold', 'click', () => Router.go('admin'));
    on('#btn-save-threshold',   'click', () => this.saveThresholdRule());

    // EXPORT
    on('#btn-back-from-export', 'click', () => Router.go('summary', State.eventId));
    $$('[data-rt]').forEach(el => el.addEventListener('click', () => {
      const ev = Storage.getEvent(State.eventId);
      ev.reportType = el.dataset.rt;
      Storage.saveEvent(ev);
      Router.go('export', State.eventId);
    }));
    on('#btn-generate-report', 'click', () => {
      const ev = Storage.getEvent(State.eventId);
      WordExport.generate(ev, ev.reportType || 'Short Report');
    });
  },

  startCreate() {
    State.draft = Storage.createBlank();
    State.step  = 1;
    Router.go('create');
  },

  editEvent(id) {
    const ev = Storage.getEvent(id);
    State.draft = { ...ev };
    State.step  = 1;
    Router.go('create');
  },

  prevStep() {
    if (State.step > 1) { State.step--; App.render(); }
  },

  nextStep() {
    let ok = false;
    if (State.step === 1) ok = Handlers.saveStep1();
    if (State.step === 2) ok = Handlers.saveStep2();
    if (State.step === 3) ok = Handlers.saveStep3();
    if (ok) { State.step++; App.render(); }
  },

  finishCreate() {
    if (!Handlers.saveStep4()) return;
    const d = State.draft;
    if (!d.id) d.id = Storage.createBlank().id;
    // Generate KPIs
    const kpis = KPIEngine.recommend(d.presenceType, d.targetAudience);
    // Preserve existing targets if editing
    const existing = d.selectedKpis || [];
    kpis.forEach(k => {
      const prev = existing.find(p => p.name === k.name);
      if (prev) { k.plannedTarget = prev.plannedTarget; k.actualResult = prev.actualResult; }
    });
    d.selectedKpis = kpis;
    // Pre-fill budget KPI
    const budgetKpi = d.selectedKpis.find(k => k.name === 'Planned Budget');
    if (budgetKpi) budgetKpi.plannedTarget = d.plannedBudget;
    Storage.saveEvent(d);
    State.eventId  = d.id;
    State.kpiDraft = JSON.parse(JSON.stringify(d.selectedKpis));
    State.draft    = null;
    Router.go('kpis', d.id);
  },

  confirmKPIs() {
    Handlers.collectKpiDraft();
    const ev = Storage.getEvent(State.eventId);
    ev.selectedKpis = State.kpiDraft;
    ev.status = ev.status === 'Draft' ? 'Planned' : ev.status;
    Storage.saveEvent(ev);
    State.kpiDraft = [];
    Router.go('summary', State.eventId);
  },

  addCustomKPI() {
    const name = prompt('KPI name:');
    if (!name) return;
    const desc = prompt('Description (optional):') || '';
    const unit = prompt('Unit (e.g. #, %, €):') || '#';
    const target = prompt('Planned target:') || '';
    Handlers.collectKpiDraft();
    State.kpiDraft.push({
      id: 'kpi_custom_' + Date.now(),
      name, description: desc, category: 'Custom',
      plannedTarget: target, actualResult: '', unit,
      recommended: false, editable: true
    });
    App.render();
  },

  collectResultsDraft() {
    const ev = Storage.getEvent(State.eventId);
    ev.actualBudget = $('#f-actualBudget')?.value || ev.actualBudget;
    ev.keyTakeaways = $('#f-keyTakeaways')?.value || ev.keyTakeaways;
    ev.improvementActions = $('#f-improvementActions')?.value || ev.improvementActions;
    // KPI actuals
    $$('.result-input').forEach(inp => {
      const k = ev.selectedKpis.find(x => x.id === inp.dataset.kpiId);
      if (k) k.actualResult = inp.value;
    });
    // Follow-ups
    ev.followUpActions = [...(ev.followUpActions || [])];
    Handlers.collectFollowUpActions(ev);
    return ev;
  },

  saveThresholdRule() {
    const name = $('#tr-name')?.value.trim();
    if (!name) { alert('Please enter a rule name.'); return; }
    const bandMin = Number($('#tr-bandMin')?.value) || 0;
    const bandMaxRaw = $('#tr-bandMax')?.value.trim();
    const bandMax = bandMaxRaw ? Number(bandMaxRaw) : 999999999;
    const threshold = Number($('#tr-threshold')?.value);
    if (!threshold) { alert('Please enter a threshold value.'); return; }

    const presTypes  = $$('#tr-presence input[type=checkbox]:checked').map(cb => cb.value);
    const audiences  = $$('#tr-audience input[type=checkbox]:checked').map(cb => cb.value);

    const ruleId = State.eventId;
    const rule = {
      id:                     ruleId || 'threshold_' + Date.now(),
      name,
      kpiKey:                 $('#tr-kpiKey')?.value || 'costPerQualifiedLead',
      formula:                'plannedBudget / targetQualifiedLeads',
      applicablePresenceTypes: presTypes,
      applicableTargetAudiences: audiences,
      budgetBandMin:          bandMin,
      budgetBandMax:          bandMax,
      currency:               $('#tr-currency')?.value || 'EUR',
      thresholdValue:         threshold,
      thresholdDirection:     $('#tr-direction')?.value || 'lessThanOrEqual',
      severity:               $('#tr-severity')?.value || 'warning',
      active:                 $('#tr-active')?.value === 'true',
      messageTemplate:        $('#tr-messageTemplate')?.value.trim() ||
        'Your target of {targetQualifiedLeads} qualified leads results in a planned Cost per Qualified Lead of €{plannedCostPerQualifiedLead}. The recommended maximum is €{thresholdValue}. Increase the qualified lead target to at least {requiredQualifiedLeads}.',
    };

    Storage.saveThreshold(rule);
    State.eventId = null;
    Router.go('admin');
    this.flash('Threshold rule saved.');
  },

  flash(msg) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;bottom:24px;right:24px;background:var(--blue-800);color:#fff;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;z-index:999;box-shadow:0 4px 12px rgba(0,0,0,.2)';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }
};

/* ══════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  Storage.seed();
  Storage.seedThresholds(ThresholdEngine.defaultRules);
  Router.init();
});
