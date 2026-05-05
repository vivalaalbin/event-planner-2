/* storage.js – localStorage CRUD for Viva Event Planner */
const Storage = {
  KEY: 'viva_events',

  getEvents() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || '[]'); }
    catch { return []; }
  },

  saveEvents(events) { localStorage.setItem(this.KEY, JSON.stringify(events)); },

  getEvent(id) { return this.getEvents().find(e => e.id === id) || null; },

  saveEvent(event) {
    const events = this.getEvents();
    const idx = events.findIndex(e => e.id === event.id);
    event.updatedAt = new Date().toISOString();
    if (idx >= 0) events[idx] = event; else events.unshift(event);
    this.saveEvents(events);
    return event;
  },

  deleteEvent(id) { this.saveEvents(this.getEvents().filter(e => e.id !== id)); },

  createBlank(overrides = {}) {
    const now = new Date().toISOString();
    return {
      id: 'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      eventName: '', country: '', city: '', venue: '',
      startDate: '', endDate: '', eventOwner: '',
      presenceType: '', targetAudience: '', secondaryAudiences: [],
      eventFocus: [], plannedBudget: '', actualBudget: '',
      resultInputMethod: '', objectives: '', plannedActivities: '',
      recommendedKpis: [], selectedKpis: [],
      actualResults: {}, keyTakeaways: '', improvementActions: '',
      followUpActions: [], reportType: 'Short Report',
      status: 'Draft', createdAt: now, updatedAt: now,
      ...overrides
    };
  },

  /* ── Threshold rule CRUD ──────────────────────────── */
  THRESHOLDS_KEY: 'viva_thresholds',

  getThresholds() {
    try {
      const stored = JSON.parse(localStorage.getItem(this.THRESHOLDS_KEY) || 'null');
      return stored || [];
    } catch { return []; }
  },

  saveThresholds(rules) { localStorage.setItem(this.THRESHOLDS_KEY, JSON.stringify(rules)); },

  saveThreshold(rule) {
    const rules = this.getThresholds();
    const idx = rules.findIndex(r => r.id === rule.id);
    if (idx >= 0) rules[idx] = rule; else rules.push(rule);
    this.saveThresholds(rules);
    return rule;
  },

  deleteThreshold(id) { this.saveThresholds(this.getThresholds().filter(r => r.id !== id)); },

  seedThresholds(defaults) {
    if (this.getThresholds().length === 0) this.saveThresholds(defaults);
  },

  seed() {
    if (this.getEvents().length > 0) return;
    this.saveEvents([
      this.createBlank({
        id: 'sample_1', eventName: 'EuroShop 2026',
        country: 'Germany', city: 'Düsseldorf', venue: 'Messe Düsseldorf',
        startDate: '2026-02-22', endDate: '2026-02-26', eventOwner: 'Albin Wikander',
        presenceType: 'own_booth', targetAudience: 'mixed',
        secondaryAudiences: ['isvs', 'ihvs', 'resellers'],
        eventFocus: ['retail', 'horeca', 'payments_cp'],
        plannedBudget: '150000', actualBudget: '156991',
        resultInputMethod: 'mass_upload',
        objectives: 'Strengthen partner ecosystem, generate leads across ISV/IHV/Reseller segments, and increase brand visibility in the DACH region.',
        status: 'Completed',
        keyTakeaways: 'Strong interest in financing products. EuroShop confirmed as key partner ecosystem event. High organic booth traffic from walk-ins. Pan-European visitor mix reinforces global reach.',
        improvementActions: 'Increase pre-arranged meetings. Assign dedicated topic experts (integrations, financing, fiscalisation) at the booth.',
        selectedKpis: [
          { id:'k1', name:'Planned Budget', category:'Budget', plannedTarget:'150000', actualResult:'156991', unit:'€', description:'Total event budget', recommended:true, editable:false },
          { id:'k2', name:'Total Leads / Contacts Captured', category:'Leads', plannedTarget:'250', actualResult:'310', unit:'#', description:'Total contacts captured', recommended:true, editable:true },
          { id:'k3', name:'Booth Walk-ins', category:'Leads', plannedTarget:'150', actualResult:'134', unit:'#', description:'Visitors without prior arrangement', recommended:true, editable:true },
          { id:'k4', name:'Pre-arranged Meetings', category:'Meetings', plannedTarget:'50', actualResult:'35', unit:'#', description:'Meetings scheduled before the event', recommended:true, editable:true },
          { id:'k5', name:'Demos Shown', category:'Engagement', plannedTarget:'100', actualResult:'172', unit:'#', description:'Total product demos conducted', recommended:true, editable:true },
          { id:'k6', name:'Number of Qualified Leads', category:'Leads', plannedTarget:'80', actualResult:'57', unit:'#', description:'Leads with genuine commercial potential', recommended:true, editable:true },
          { id:'k7', name:'Follow-up Actions Created', category:'Follow-up', plannedTarget:'200', actualResult:'127', unit:'#', description:'Leads with a defined next action', recommended:true, editable:true },
          { id:'k8', name:'Follow-up Completed Within 2 Weeks', category:'Follow-up', plannedTarget:'80', actualResult:'41', unit:'%', description:'% of leads followed up within 14 days', recommended:true, editable:true },
        ],
        followUpActions: [
          { id:'fa1', action:'Send intro emails to ISV/IHV leads', owner:'Albin Wikander', dueDate:'2026-03-07', status:'Completed', notes:'90 intro calls booked' },
          { id:'fa2', action:'Send pricing proposals to qualified leads', owner:'Sales Team', dueDate:'2026-03-14', status:'In Progress', notes:'19 proposals in progress' },
          { id:'fa3', action:'Technical workshop invites to shortlisted ISVs', owner:'TAM Team', dueDate:'2026-03-21', status:'Open', notes:'18 targets identified' },
        ]
      }),
      this.createBlank({
        id: 'sample_2', eventName: 'Horeca Athens 2026',
        country: 'Greece', city: 'Athens', venue: 'Metropolitan Expo',
        startDate: '2026-06-10', endDate: '2026-06-12', eventOwner: 'Katerina Traka',
        presenceType: 'own_booth', targetAudience: 'sme_merchants',
        eventFocus: ['horeca'], plannedBudget: '25000',
        resultInputMethod: 'utm_link', status: 'Planned',
        objectives: 'Generate merchant leads in the Horeca segment. Drive onboarding of SME merchants via UTM links.',
        selectedKpis: [
          { id:'k1', name:'Planned Budget', category:'Budget', plannedTarget:'25000', actualResult:'', unit:'€', description:'Total event budget', recommended:true, editable:false },
          { id:'k2', name:'Total Leads / Contacts Captured', category:'Leads', plannedTarget:'150', actualResult:'', unit:'#', description:'Total contacts captured', recommended:true, editable:true },
          { id:'k3', name:'Onboarding Links Shared', category:'Onboarding', plannedTarget:'200', actualResult:'', unit:'#', description:'UTM-based onboarding links distributed', recommended:true, editable:true },
          { id:'k4', name:'Merchants Onboarded', category:'Onboarding', plannedTarget:'30', actualResult:'', unit:'#', description:'Merchants who completed onboarding', recommended:true, editable:true },
        ],
        followUpActions: []
      }),
      this.createBlank({
        id: 'sample_3', eventName: 'E-Commerce Berlin 2025',
        country: 'Germany', city: 'Berlin', venue: 'STATION Berlin',
        startDate: '2025-02-06', endDate: '2025-02-07', eventOwner: 'Sebastian Kessler',
        presenceType: 'own_booth', targetAudience: 'sme_merchants',
        eventFocus: ['ecommerce'], plannedBudget: '18000',
        resultInputMethod: 'utm_link', status: 'Draft'
      }),
    ]);
  }
};
