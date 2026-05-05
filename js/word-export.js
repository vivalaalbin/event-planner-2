/* word-export.js – Viva Event Planner Word export
   Style: EuroShop 2026 report
   - Calibri font (replaces Averta PE)
   - Primary blue #1B4F8E, dark navy #0E2841, light blue #EBF5FB
   - Stat boxes, data tables, insight boxes matching EuroShop layout
   NOTE: All border objects MUST include space:0 – Word rejects files without it.
*/

/* ── Label helpers ──────────────────────────────── */
const _L = {
  presence: { own_booth:'Own Booth', isv_booth:'ISV Booth', ihv_booth:'IHV Booth',
    reseller_booth:'Reseller Booth', distributor_booth:'Distributor Booth',
    attending:'Attending Event', self_organised:'Self-Organised Event' },
  audience: { sme_merchants:'SME Merchants', enterprise_merchants:'Enterprise Merchants',
    isvs:'ISVs', ihvs:'IHVs', resellers:'Resellers', distributors:'Distributors', mixed:'Mixed' },
  method:   { utm_link:'UTM Onboarding Link', mass_upload:'Mass Upload',
    partner_log:'Partner Interaction Log', manual:'Manual Entry',
    future_app:'Future Lead Capture App (placeholder)' },
  focus:    { retail:'Retail', horeca:'Horeca', ecommerce:'eCommerce', fintech:'Fintech',
    fiscalisation:'Fiscalisation', enterprise:'Enterprise', payments_cp:'Payments / Card Present',
    payments_cnp:'Payments / Card Not Present', financing:'Financial Services / Financing', mixed:'Mixed' },
  get(map, id) { return this[map][id] || id || '—'; },
  list(map, ids) { return (ids||[]).map(id => this.get(map, id)).join(', ') || '—'; },
};
const _date = s => { if (!s) return '—'; try { return new Date(s+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}); } catch { return s; } };
const _money = n => n ? '€ ' + Number(n).toLocaleString('en-EU') : '—';
const _v = v => (v === '' || v === null || v === undefined) ? '—' : String(v);

/* ══════════════════════════════════════════════════
   WORD EXPORT ENGINE
══════════════════════════════════════════════════ */
const WordExport = {

  generate(ev, reportType) {
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
            AlignmentType, BorderStyle, WidthType, ShadingType,
            HeadingLevel, PageBreak, VerticalAlign, Header, Footer, PageNumber } = docx;

    /* ── Colours ─────────────────────────────────── */
    const C = {
      navy:'0E2841', blue:'1B4F8E', blue2:'1D4ED8',
      lblue:'EBF5FB', slate:'334155', lgray:'F8F9FA',
      white:'FFFFFF', green:'16A34A', red:'DC2626',
      muted:'64748B', border:'D1D5DB',
    };
    const FONT = 'Calibri';

    /* ── Border helper – space:0 is REQUIRED by Word ─ */
    const bdr = (color = C.border, size = 1) => ({
      style: BorderStyle.SINGLE, size, color, space: 0,
    });
    const cellBorders = (color = C.border) => ({
      top: bdr(color), bottom: bdr(color), left: bdr(color), right: bdr(color),
    });
    const noBorder = () => ({
      style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0,
    });
    const noCellBorders = () => ({
      top: noBorder(), bottom: noBorder(), left: noBorder(), right: noBorder(),
    });

    /* ── Table-level borders – MUST be explicit with space:0 or Word rejects the file ─ */
    const tblBorders = {
      top:              { style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0 },
      bottom:           { style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0 },
      left:             { style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0 },
      right:            { style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0 },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0 },
      insideVertical:   { style: BorderStyle.NONE, size: 0, color: 'FFFFFF', space: 0 },
    };

    /* ── Run properties ──────────────────────────── */
    const run = (text, opts = {}) => new TextRun({
      text: String(text ?? ''), font: FONT,
      size:   opts.sz    ?? 22,
      color:  opts.color ?? C.slate,
      bold:   !!opts.bold,
      italics:!!opts.italic,
    });

    /* ── Paragraph helpers ───────────────────────── */
    const para = (text, opts = {}) => new Paragraph({
      alignment: opts.align ?? AlignmentType.LEFT,
      spacing: { before: opts.before ?? 0, after: opts.after ?? 120 },
      children: [run(text, opts)],
    });

    const h1 = text => new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 320, after: 140 },
      children: [run(text, { sz: 36, bold: true, color: C.blue })],
    });

    const h2 = text => new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 100 },
      children: [run(text, { sz: 28, bold: true, color: C.blue })],
    });

    const h3 = text => new Paragraph({
      heading: HeadingLevel.HEADING_3,
      spacing: { before: 160, after: 60 },
      children: [run(text, { sz: 24, bold: true, color: C.slate })],
    });

    const blank = () => new Paragraph({ children: [run('')], spacing: { after: 80 } });
    const pb    = () => new Paragraph({ children: [new PageBreak()] });

    /* ── Table cell helpers ──────────────────────── */
    const tc = (text, opts = {}) => new TableCell({
      width:        opts.w ? { size: opts.w, type: WidthType.DXA } : undefined,
      columnSpan:   opts.span,
      borders:      cellBorders(opts.borderColor ?? C.border),
      shading:      opts.fill ? { fill: opts.fill, type: ShadingType.CLEAR } : undefined,
      verticalAlign: VerticalAlign.CENTER,
      margins:      { top: 100, bottom: 100, left: 160, right: 160 },
      children: [new Paragraph({
        alignment: opts.align ?? AlignmentType.LEFT,
        children: [run(text, { sz: opts.sz ?? 22, bold: opts.bold, color: opts.color ?? C.slate })],
      })],
    });

    const hdrTc = (text, w) => tc(text, {
      w, fill: C.blue, color: C.white, bold: true, sz: 20, borderColor: C.blue,
    });

    const emptyTc = (w, fillColor) => new TableCell({
      width: w ? { size: w, type: WidthType.DXA } : undefined,
      borders: cellBorders(C.border),
      shading: fillColor ? { fill: fillColor, type: ShadingType.CLEAR } : undefined,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 100, bottom: 100, left: 160, right: 160 },
      children: [new Paragraph({
        children: [run('', { sz: 22 })],
      })],
    });

    /* ── Standard data table ─────────────────────── */
    const dataTable = (headers, rows, colWidths) => {
      const total = colWidths.reduce((a, b) => a + b, 0);
      return new Table({
        width: { size: total, type: WidthType.DXA },
        columnWidths: colWidths,
        borders: tblBorders,
        rows: [
          ...(headers.length ? [new TableRow({
            children: headers.map((h, i) => hdrTc(h, colWidths[i])),
          })] : []),
          ...rows.map((row, ri) => new TableRow({
            children: row.map((cellVal, ci) => {
              if (cellVal === null) return emptyTc(colWidths[ci], ri % 2 === 0 ? C.lgray : C.white);
              return tc(cellVal, { fill: ri % 2 === 0 ? C.lgray : C.white, w: colWidths[ci] });
            }),
          })),
        ],
      });
    };

    /* ── Stat box row (EuroShop exec summary style) ─ */
    const statRow = (stats) => {
      const w = Math.floor(9360 / stats.length);
      return new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: stats.map(() => w),
        borders: tblBorders,
        rows: [new TableRow({
          children: stats.map(s => new TableCell({
            width: { size: w, type: WidthType.DXA },
            shading: { fill: C.lblue, type: ShadingType.CLEAR },
            borders: noCellBorders(),
            margins: { top: 180, bottom: 180, left: 180, right: 180 },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER,
                children: [run(s.value ?? '—', { sz: 52, bold: true, color: C.blue })],
              }),
              new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 },
                children: [run(s.label ?? '', { sz: 18, bold: true, color: C.slate })],
              }),
              ...(s.sub ? [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 },
                children: [run(s.sub, { sz: 16, color: C.muted, italic: true })],
              })] : []),
            ],
          })),
        })],
      });
    };

    /* ── Insight box (blue left border + light fill) ─ */
    const insightBox = (title, text) => new Paragraph({
      border: {
        left: { style: BorderStyle.SINGLE, size: 14, color: C.blue, space: 0 },
      },
      shading: { fill: C.lblue, type: ShadingType.CLEAR },
      spacing: { before: 140, after: 140 },
      indent:  { left: 220 },
      children: [
        run(title.toUpperCase() + '  ', { sz: 18, bold: true, color: C.blue }),
        run(String(text ?? ''), { sz: 20, color: C.slate }),
      ],
    });

    /* ── KPI table – ALWAYS shows Actual column ──── */
    const kpis = ev.selectedKpis || [];
    const kpiTable = () => {
      if (!kpis.length) return para('No KPIs configured.');
      const cols = [3600, 1500, 1800, 2460];  // name, category, planned, actual
      const hdrRow = new TableRow({
        children: [hdrTc('KPI', cols[0]), hdrTc('Category', cols[1]),
                   hdrTc('Planned Target', cols[2]), hdrTc('Actual Result', cols[3])],
      });
      const dataRows = kpis.map((k, ri) => {
        const hasActual = k.actualResult && k.actualResult !== '—';
        const actualCell = hasActual
          ? tc(`${k.actualResult} ${k.unit}`, {
              fill: ri%2===0 ? C.lgray : C.white, w: cols[3],
              bold: true, color: C.blue,
            })
          : new TableCell({      // empty, ready to fill in Word
              width: { size: cols[3], type: WidthType.DXA },
              borders: cellBorders(C.border),
              shading: { fill: 'FEF9EE', type: ShadingType.CLEAR },  // subtle amber tint = "fill me in"
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 100, bottom: 100, left: 160, right: 160 },
              children: [new Paragraph({
                children: [run('', { sz: 22 })],   // blank – user types here
              })],
            });
        return new TableRow({ children: [
          tc(k.name, { fill: ri%2===0 ? C.lgray : C.white, w: cols[0] }),
          tc(k.category, { fill: ri%2===0 ? C.lgray : C.white, w: cols[1] }),
          tc(`${_v(k.plannedTarget)} ${k.unit}`, { fill: ri%2===0 ? C.lgray : C.white, w: cols[2] }),
          actualCell,
        ]});
      });
      return new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: cols,
        borders: tblBorders,
        rows: [hdrRow, ...dataRows],
      });
    };

    /* ── Threshold / efficiency check ───────────────── */
    const effCheck = (typeof ThresholdEngine !== 'undefined') ? ThresholdEngine.check(ev) : null;
    const effStatusLabels = { success:'On Target', warning:'Below Target', critical:'Significantly Below Target', neutral:'Awaiting Data' };

    /* ── Data values ─────────────────────────────── */
    const planned  = Number(ev.plannedBudget) || 0;
    const actual   = Number(ev.actualBudget)  || 0;
    const variance = actual ? actual - planned : null;
    const varStr   = variance !== null
      ? (variance >= 0 ? '+' : '') + _money(variance)
      : '(to be filled)';

    const getKpi = name => {
      const k = kpis.find(x => x.name.toLowerCase().includes(name.toLowerCase()));
      return k ? (k.actualResult || k.plannedTarget || '—') : '—';
    };

    const focusLabels = _L.list('focus',   ev.eventFocus);
    const secLabels   = _L.list('audience', ev.secondaryAudiences);

    /* ── Section: Event Overview ─────────────────── */
    const overviewSection = [
      h2('Event Overview'),
      dataTable([], [
        ['Event Name',        _v(ev.eventName)],
        ['Date',              `${_date(ev.startDate)}${ev.endDate && ev.endDate!==ev.startDate?' – '+_date(ev.endDate):''}`],
        ['Country / City',    `${_v(ev.country)}${ev.city?' / '+ev.city:''}`],
        ['Venue',             _v(ev.venue)],
        ['Event Owner',       _v(ev.eventOwner)],
        ['Presence Type',     _L.get('presence', ev.presenceType)],
        ['Target Audience',   _L.get('audience', ev.targetAudience)],
        ['Secondary Audiences', secLabels],
        ['Event Focus',       focusLabels],
        ['Result Input Method', _L.get('method', ev.resultInputMethod)],
        ['Planned Budget',    _money(ev.plannedBudget)],
        ['Actual Budget',     ev.actualBudget ? _money(ev.actualBudget) : '(to be filled post-event)'],
        ['Status',            _v(ev.status)],
      ], [2800, 6560]),
      blank(),
      h2('Objectives'),
      para(ev.objectives || '—'),
      blank(),
    ];

    /* ── Section: Budget ─────────────────────────── */
    const budgetSection = [
      h2('Budget Overview'),
      statRow([
        { value: _money(planned), label: 'Planned Budget',  sub: 'Pre-event' },
        { value: actual ? _money(actual) : '(to be filled)', label: 'Actual Budget', sub: 'Post-event' },
        { value: actual ? varStr : '(to be filled)', label: 'Variance', sub: actual ? (variance > 0 ? 'Over budget' : 'Under budget') : '' },
      ]),
      blank(),
    ];

    /* ── Section: KPIs ───────────────────────────── */
    const kpiSection = [
      h2('KPI Results'),
      para('Cells with a yellow background in the Actual Result column are ready to be filled in after the event.',
           { sz: 18, color: C.muted, italic: true, after: 100 }),
      kpiTable(),
      blank(),
    ];

    /* ── Section: Lead stats ─────────────────────── */
    const leadsSection = [
      h2('Leads & Opportunities'),
      statRow([
        { value: getKpi('total leads'), label: 'Total Contacts',    sub: 'All captured leads' },
        { value: getKpi('qualified'),   label: 'Qualified Leads',   sub: 'Commercial potential' },
        { value: getKpi('follow-up actions'), label: 'Follow-up Actions', sub: 'Defined next steps' },
        { value: getKpi('pipeline'),    label: 'Pipeline',          sub: 'Estimated value' },
      ]),
      blank(),
    ];

    /* ── Section: Follow-up ──────────────────────── */
    const fas = ev.followUpActions || [];
    const followUpSection = [
      h2('Follow-up Actions'),
      fas.length === 0
        ? para('No follow-up actions recorded.')
        : dataTable(
            ['Action', 'Owner', 'Due Date', 'Status', 'Notes'],
            fas.map(f => [f.action||'—', f.owner||'—', _date(f.dueDate), f.status||'—', f.notes||'—']),
            [3000, 1500, 1400, 1200, 2260]
          ),
      blank(),
    ];

    /* ── Section: Debrief ────────────────────────── */
    const debriefSection = [
      h2('Key Takeaways'),
      para(ev.keyTakeaways || '(to be filled post-event)'),
      blank(),
      h2('Improvements for Next Event'),
      para(ev.improvementActions || '(to be filled post-event)'),
      blank(),
    ];

    /* ── Section: Efficiency Analysis (Short) ─────── */
    const thresholdShortSection = effCheck ? (() => {
      const statusLabel = effStatusLabels[effCheck.status] || '—';
      const cplPlanned  = effCheck.plannedCPL !== null ? _money(effCheck.plannedCPL) : '(not set)';
      const cplActual   = effCheck.actualCPL  !== null ? _money(effCheck.actualCPL)  : '(not set)';
      return [
        h2('Event Efficiency Check'),
        dataTable([], [
          ['Planned Cost per Qualified Lead', cplPlanned],
          ['Actual Cost per Qualified Lead',  cplActual],
          ['Recommended Maximum (threshold)', effCheck.threshold ? _money(effCheck.threshold) : '—'],
          ['Efficiency Status',               statusLabel],
          ['Required Qualified Leads',        effCheck.requiredQL ? String(effCheck.requiredQL) : '—'],
          ['Gap to Recommended Target',       effCheck.gap > 0 ? `+${effCheck.gap} leads needed` : (effCheck.gap <= 0 && effCheck.threshold ? 'On target' : '—')],
        ], [3500, 5860]),
        insightBox('Efficiency Note', effCheck.message),
        blank(),
      ];
    })() : [];

    /* ── Section: Efficiency Analysis (Full) ──────── */
    const thresholdFullSection = effCheck ? (() => {
      const statusLabel = effStatusLabels[effCheck.status] || '—';
      const cplPlanned  = effCheck.plannedCPL !== null ? _money(effCheck.plannedCPL) : '(not set)';
      const cplActual   = effCheck.actualCPL  !== null ? _money(effCheck.actualCPL)  : '(not set)';
      return [
        pb(),
        h1('Event Efficiency Analysis'),
        statRow([
          { value: cplPlanned,  label: 'Planned Cost / QL',   sub: 'Pre-event estimate' },
          { value: cplActual,   label: 'Actual Cost / QL',    sub: 'Post-event result' },
          { value: effCheck.threshold ? _money(effCheck.threshold) : '—', label: 'Recommended Max', sub: 'Admin threshold' },
          { value: statusLabel, label: 'Status', sub: '' },
        ]),
        blank(),
        dataTable([], [
          ['Planned Budget',                  _money(ev.plannedBudget)],
          ['Actual Budget',                   ev.actualBudget ? _money(ev.actualBudget) : '(to be filled)'],
          ['Target Qualified Leads',          String(effCheck.targetQL || '—')],
          ['Actual Qualified Leads',          String(effCheck.actualQL || '—')],
          ['Planned Cost per Qualified Lead', cplPlanned],
          ['Actual Cost per Qualified Lead',  cplActual],
          ['Recommended Maximum (threshold)', effCheck.threshold ? _money(effCheck.threshold) : '—'],
          ['Efficiency Status',               statusLabel],
          ['Required Qualified Leads',        effCheck.requiredQL ? String(effCheck.requiredQL) : '—'],
          ['Gap to Recommended Target',       effCheck.gap > 0 ? `+${effCheck.gap} leads needed` : (effCheck.gap <= 0 && effCheck.threshold ? 'On target' : '—')],
        ], [3500, 5860]),
        blank(),
        insightBox('Commentary', effCheck.message),
        blank(),
      ];
    })() : [];

    /* ── Cover page ──────────────────────────────── */
    const coverPage = [
      new Paragraph({ spacing:{ before:0, after:0 }, children:[run('')] }),
      new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 1440, after: 200 },
        children: [run('VIVA.COM', { sz: 52, bold: true, color: C.blue })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 0, after: 160 },
        children: [run(String(ev.eventName||'').toUpperCase(), { sz: 64, bold: true, color: C.navy })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 0, after: 100 },
        children: [run('Event Performance Report', { sz: 28, color: C.slate })],
      }),
      blank(),
      dataTable([], [
        ['Country',       _v(ev.country)],
        ['City / Venue',  `${_v(ev.city)}${ev.venue?' · '+ev.venue:''}`],
        ['Event Date',    `${_date(ev.startDate)}${ev.endDate && ev.endDate!==ev.startDate?' – '+_date(ev.endDate):''}`],
        ['Event Owner',   _v(ev.eventOwner)],
        ['Presence Type', _L.get('presence', ev.presenceType)],
        ['Report Date',   _date(new Date().toISOString().split('T')[0])],
        ['Report Type',   reportType],
      ], [2800, 6560]),
      pb(),
    ];

    /* ── Methodology appendix ────────────────────── */
    const methodSection = [
      pb(),
      h1('Appendix: Methodology'),
      para('Data collected using the Viva Event Planner tool. KPIs were defined before the event and results entered post-event by the responsible country manager.', { sz: 20, color: C.muted }),
      blank(),
      h3('KPI Selection Approach'),
      para('KPIs were recommended based on presence type and target audience. The event owner reviewed and adjusted the set before the event.', { sz: 20, color: C.muted }),
    ];

    /* ── Assemble document ───────────────────────── */
    let children;
    if (reportType === 'Short Report') {
      children = [
        ...overviewSection,
        ...budgetSection,
        ...kpiSection,
        ...thresholdShortSection,
        ...followUpSection,
        ...debriefSection,
      ];
    } else {
      const keyInsights = (ev.keyTakeaways || '')
        .split(/[.\n]/).map(s => s.trim()).filter(s => s.length > 10).slice(0, 3);

      children = [
        ...coverPage,
        h1('Executive Summary'),
        statRow([
          { value: getKpi('total leads'),         label: 'Total Leads',         sub: 'All contacts' },
          { value: getKpi('demos'),                label: 'Demos Shown',         sub: 'At the event' },
          { value: _money(ev.actualBudget||ev.plannedBudget), label: 'Total Budget', sub: 'incl. all costs' },
          { value: getKpi('follow-up actions'),   label: 'Follow-up Actions',   sub: 'Defined next steps' },
        ]),
        blank(),
        ...(keyInsights.length
          ? keyInsights.map(i => insightBox('Key Insight', i))
          : [insightBox('Key Insight', ev.objectives || '—')]),
        blank(),
        pb(),
        ...overviewSection,
        pb(),
        ...budgetSection,
        pb(),
        h1('Leads Analysis'),
        ...leadsSection,
        ...kpiSection,
        pb(),
        h1('Visitor Mix & Audience Breakdown'),
        h2('Target Audience'),
        para(`Primary: ${_L.get('audience', ev.targetAudience)}  |  Secondary: ${secLabels}`),
        blank(),
        h2('Event Focus Areas'),
        para(focusLabels),
        blank(),
        pb(),
        h1('Sales Funnel & Pipeline Analysis'),
        insightBox('Funnel Status', 'See KPI Results table for detailed funnel metrics. Fill in Actual Result column after the event.'),
        blank(),
        pb(),
        h1('Follow-up Status'),
        ...followUpSection,
        ...thresholdFullSection,
        pb(),
        h1('Key Strategic Insights'),
        ...debriefSection,
        ...methodSection,
      ];
    }

    /* ── Build document ──────────────────────────── */
    const doc = new Document({
      styles: {
        default: { document: { run: { font: FONT, size: 22, color: C.slate } } },
        paragraphStyles: [
          { id:'Heading1', name:'Heading 1', basedOn:'Normal', next:'Normal', quickFormat:true,
            run:{ size:36, bold:true, font:FONT, color:C.blue },
            paragraph:{ spacing:{ before:320, after:140 }, outlineLevel:0 } },
          { id:'Heading2', name:'Heading 2', basedOn:'Normal', next:'Normal', quickFormat:true,
            run:{ size:28, bold:true, font:FONT, color:C.blue },
            paragraph:{ spacing:{ before:240, after:100 }, outlineLevel:1 } },
          { id:'Heading3', name:'Heading 3', basedOn:'Normal', next:'Normal', quickFormat:true,
            run:{ size:24, bold:true, font:FONT, color:C.slate },
            paragraph:{ spacing:{ before:160, after:60 }, outlineLevel:2 } },
        ],
      },
      sections: [{
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        headers: {
          default: new Header({
            children: [new Paragraph({
              border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.blue, space: 0 } },
              spacing: { after: 80 },
              children: [
                run('Viva Event Planner  ·  ', { sz: 18, bold: true, color: C.blue }),
                run(String(ev.eventName || ''), { sz: 18, color: C.muted }),
              ],
            })],
          }),
        },
        footers: {
          default: new Footer({
            children: [new Paragraph({
              alignment: AlignmentType.RIGHT,
              border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.border, space: 0 } },
              children: [
                run(`${_date(new Date().toISOString().split('T')[0])}  ·  Page `, { sz: 18, color: C.muted }),
                new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: C.muted }),
              ],
            })],
          }),
        },
        children,
      }],
    });

    /* ── Export ──────────────────────────────────── */
    const filename = `${(ev.eventName||'Event').replace(/[^a-zA-Z0-9 ]/g,'').trim().replace(/ +/g,'_')}_${reportType.replace(/ /g,'_')}.docx`;
    Packer.toBlob(doc).then(blob => saveAs(blob, filename))
      .catch(err => { console.error('Export error:', err); alert('Export failed: ' + err.message); });
  },
};
