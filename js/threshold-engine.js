/* threshold-engine.js – KPI threshold rules and Cost per Qualified Lead logic */
const ThresholdEngine = {

  /* ── Default rules (seeded into storage on first load) ── */
  defaultRules: [
    {
      id: 'threshold_cpl_small',
      name: 'Cost per Qualified Lead — Small Event',
      kpiKey: 'costPerQualifiedLead',
      formula: 'plannedBudget / targetQualifiedLeads',
      applicablePresenceTypes: [],
      applicableTargetAudiences: [],
      budgetBandMin: 0,
      budgetBandMax: 25000,
      currency: 'EUR',
      thresholdValue: 500,
      thresholdDirection: 'lessThanOrEqual',
      severity: 'warning',
      active: true,
      messageTemplate: 'Your target of {targetQualifiedLeads} qualified leads results in a planned Cost per Qualified Lead of €{plannedCostPerQualifiedLead}. For this budget band (up to €25,000), the recommended maximum is €{thresholdValue}. Increase the qualified lead target to at least {requiredQualifiedLeads}.',
    },
    {
      id: 'threshold_cpl_medium',
      name: 'Cost per Qualified Lead — Medium Event',
      kpiKey: 'costPerQualifiedLead',
      formula: 'plannedBudget / targetQualifiedLeads',
      applicablePresenceTypes: [],
      applicableTargetAudiences: [],
      budgetBandMin: 25001,
      budgetBandMax: 75000,
      currency: 'EUR',
      thresholdValue: 1000,
      thresholdDirection: 'lessThanOrEqual',
      severity: 'warning',
      active: true,
      messageTemplate: 'Your target of {targetQualifiedLeads} qualified leads results in a planned Cost per Qualified Lead of €{plannedCostPerQualifiedLead}. For this budget band (€25,001–€75,000), the recommended maximum is €{thresholdValue}. Increase the qualified lead target to at least {requiredQualifiedLeads}.',
    },
    {
      id: 'threshold_cpl_large',
      name: 'Cost per Qualified Lead — Large Event',
      kpiKey: 'costPerQualifiedLead',
      formula: 'plannedBudget / targetQualifiedLeads',
      applicablePresenceTypes: [],
      applicableTargetAudiences: [],
      budgetBandMin: 75001,
      budgetBandMax: 999999999,
      currency: 'EUR',
      thresholdValue: 2000,
      thresholdDirection: 'lessThanOrEqual',
      severity: 'warning',
      active: true,
      messageTemplate: 'Your target of {targetQualifiedLeads} qualified leads results in a planned Cost per Qualified Lead of €{plannedCostPerQualifiedLead}. For this budget band (above €75,000), the recommended maximum is €{thresholdValue}. Increase the qualified lead target to at least {requiredQualifiedLeads}.',
    },
  ],

  /* ── Helpers ──────────────────────────────────────── */
  _fmt(n) {
    return (n !== null && n !== undefined)
      ? Number(n).toLocaleString('en-EU', { maximumFractionDigits: 0 })
      : '0';
  },

  fmtMoney(n) {
    return (n !== null && n !== undefined) ? '€' + this._fmt(n) : '—';
  },

  /* ── Find the matching rule for an event ─────────── */
  findRule(ev, rules) {
    const budget = Number(ev.plannedBudget) || 0;
    return (rules || []).find(r =>
      r.active &&
      budget >= r.budgetBandMin &&
      budget <= r.budgetBandMax &&
      (r.applicablePresenceTypes.length === 0 || r.applicablePresenceTypes.includes(ev.presenceType)) &&
      (r.applicableTargetAudiences.length === 0 || r.applicableTargetAudiences.includes(ev.targetAudience))
    ) || null;
  },

  /* ── Extract qualified leads from KPI targets ─────── */
  getTargetQL(ev) {
    const k = (ev.selectedKpis || []).find(x => x.name === 'Number of Qualified Leads');
    return k ? (Number(k.plannedTarget) || 0) : 0;
  },

  getActualQL(ev) {
    const k = (ev.selectedKpis || []).find(x => x.name === 'Number of Qualified Leads');
    return k ? (Number(k.actualResult) || 0) : 0;
  },

  /* ── Main check function ─────────────────────────── */
  check(ev) {
    const rules    = (typeof Storage !== 'undefined') ? Storage.getThresholds() : this.defaultRules;
    const rule     = this.findRule(ev, rules);
    const budget   = Number(ev.plannedBudget) || 0;
    const targetQL = this.getTargetQL(ev);
    const actualBudget = Number(ev.actualBudget) || 0;
    const actualQL     = this.getActualQL(ev);

    const plannedCPL = (budget > 0 && targetQL > 0) ? Math.round(budget / targetQL) : null;
    const actualCPL  = (actualQL > 0) ? Math.round((actualBudget || budget) / actualQL) : null;

    // Neutral: missing inputs
    if (!budget || !targetQL) {
      return {
        status: 'neutral', hasRule: !!rule, rule: rule || null,
        plannedCPL, actualCPL, targetQL, actualQL, budget,
        message: !budget
          ? 'Enter a planned budget to enable the efficiency check.'
          : 'Set a target for "Number of Qualified Leads" to enable the efficiency check.',
      };
    }

    // Neutral: no matching rule
    if (!rule) {
      return {
        status: 'neutral', hasRule: false, rule: null,
        plannedCPL, actualCPL, targetQL, actualQL, budget,
        message: `Planned Cost per Qualified Lead: ${this.fmtMoney(plannedCPL)}. No threshold rule is configured for this budget band.`,
      };
    }

    const threshold  = rule.thresholdValue;
    const requiredQL = Math.ceil(budget / threshold);
    const gap        = requiredQL - targetQL;
    const passes     = plannedCPL <= threshold;

    let status = 'warning';
    if (passes) {
      status = 'success';
    } else if (plannedCPL > threshold * 2) {
      status = 'critical';
    } else {
      status = rule.severity || 'warning';
    }

    const fillTemplate = t => t
      .replace('{targetQualifiedLeads}',          targetQL)
      .replace('{plannedCostPerQualifiedLead}',   this._fmt(plannedCPL))
      .replace('{thresholdValue}',                this._fmt(threshold))
      .replace('{requiredQualifiedLeads}',        requiredQL);

    const message = passes
      ? `Your qualified lead target is aligned with the selected budget. Planned Cost per Qualified Lead: ${this.fmtMoney(plannedCPL)}. Recommended maximum: ${this.fmtMoney(threshold)}.`
      : fillTemplate(rule.messageTemplate);

    return {
      status, hasRule: true, rule,
      plannedCPL, actualCPL,
      targetQL, actualQL,
      budget, threshold,
      requiredQL, gap,
      message,
    };
  },
};
