/* kpi-engine.js – KPI recommendation logic */
const KPIEngine = {

  baseKPIs: [
    { name:'Planned Budget', description:'Total planned budget for the event.', category:'Budget', plannedTarget:'', unit:'€', recommended:true, editable:false },
    { name:'Actual Budget', description:'Total actual spend for the event — entered after the event.', category:'Budget', plannedTarget:'', unit:'€', recommended:true, editable:true },
    { name:'Total Leads / Contacts Captured', description:'Total number of leads or contacts captured across all interactions.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Follow-up Actions Created', description:'Number of defined follow-up actions created from event leads — tracked in the Follow-up Actions section.', category:'Follow-up', plannedTarget:'', unit:'#', recommended:true, editable:true },
  ],

  ownBoothKPIs: [
    { name:'Booth Walk-ins', description:'Visitors who approached the booth without a prior arrangement.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Pre-arranged Meetings', description:'Meetings scheduled with contacts before the event.', category:'Meetings', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Demos Shown', description:'Total number of product demos conducted at the booth.', category:'Engagement', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Number of Qualified Leads', description:'Leads assessed as having genuine commercial potential.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Product Interest: Card Present', description:'Share of leads with interest in Card Present / in-store payments.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Product Interest: Card Not Present', description:'Share of leads with interest in Card Not Present / eCommerce payments.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Product Interest: Financial Services / Financing', description:'Share of leads with interest in merchant financing or financial services.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Product Interest: Fiscalisation', description:'Share of leads with interest in Fiscalisation solutions.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Follow-up Completed Within 2 Weeks', description:'Percentage of leads followed up within 14 days after the event.', category:'Follow-up', plannedTarget:'80', unit:'%', recommended:true, editable:true },
    { name:'Pipeline Created', description:'Estimated commercial pipeline value created from event leads.', category:'Pipeline', plannedTarget:'', unit:'€', recommended:true, editable:true },
    { name:'Budget vs. Outcome', description:'Assessment of ROI relative to event spend.', category:'Budget', plannedTarget:'', unit:'qualitative', recommended:true, editable:true },
  ],

  partnerBoothKPIs: [
    { name:'Joint KPIs Agreed with Partner', description:'Whether joint event KPIs were defined with the host partner before the event.', category:'Partner', plannedTarget:'Yes', unit:'yes/no', recommended:true, editable:true },
    { name:'Aligned Leads Captured', description:'Leads aligned with the partner\'s audience and our joint objectives.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Meetings Held with Prospects', description:'Total meetings with prospects at or around the partner booth.', category:'Meetings', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Partner-introduced Leads', description:'Leads introduced by the partner that Viva would not have reached independently.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Co-branded Sessions or Demos', description:'Joint demos or sessions delivered with the partner.', category:'Engagement', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Post-event Follow-up Plan Agreed', description:'Whether a structured post-event follow-up plan was agreed with the partner.', category:'Partner', plannedTarget:'Yes', unit:'yes/no', recommended:true, editable:true },
    { name:'Partner Owner Assigned', description:'Whether a Viva partner owner has been assigned for follow-up.', category:'Partner', plannedTarget:'Yes', unit:'yes/no', recommended:true, editable:true },
    { name:'Partner Activation Actions', description:'Concrete activation actions agreed with the partner post-event.', category:'Partner', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Funnel Progression After Event', description:'Leads that progressed to the next funnel stage post-event.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
  ],

  attendingKPIs: [
    { name:'Meetings Attended', description:'Total meetings attended during the event.', category:'Meetings', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'New Contacts Captured', description:'New contacts not previously in our database.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Strategic Conversations Held', description:'High-value conversations with strategic accounts or decision-makers.', category:'Engagement', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Partner Booths Visited', description:'Number of partner booths visited during the event.', category:'Engagement', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Side Events Attended', description:'Number of side events, dinners, or sessions attended.', category:'Engagement', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Follow-up Meetings Scheduled', description:'Meetings booked as a direct result of event conversations.', category:'Follow-up', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'High-value Opportunities Identified', description:'Prospects or partners flagged as high-value for immediate follow-up.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Market Intelligence Captured', description:'Key competitive or market insights documented from the event.', category:'Intelligence', plannedTarget:'', unit:'qualitative', recommended:true, editable:true },
  ],

  selfOrganisedKPIs: [
    { name:'Registered Attendees', description:'Number of people who registered for the event.', category:'Attendance', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Actual Attendees', description:'Number of people who actually attended.', category:'Attendance', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Attendance Rate', description:'Percentage of registered attendees who showed up.', category:'Attendance', plannedTarget:'80', unit:'%', recommended:true, editable:true },
    { name:'Target Account Attendance', description:'Number of named target accounts or prospects who attended.', category:'Attendance', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Meetings Booked After Event', description:'Follow-up meetings scheduled as a direct result of the event.', category:'Follow-up', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Partner / Customer Satisfaction', description:'Satisfaction score from attendee feedback.', category:'Satisfaction', plannedTarget:'4', unit:'/5', recommended:true, editable:true },
    { name:'Qualified Opportunities Created', description:'Opportunities entered into the pipeline from event attendees.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Cost per Attendee', description:'Total event cost divided by number of actual attendees.', category:'Budget', plannedTarget:'', unit:'€', recommended:true, editable:true },
    { name:'Cost per Qualified Opportunity', description:'Total event cost divided by qualified opportunities created.', category:'Budget', plannedTarget:'', unit:'€', recommended:true, editable:true },
  ],

  smeMerchantKPIs: [
    { name:'Onboarding Links Shared', description:'Number of UTM-based onboarding links distributed to prospects.', category:'Onboarding', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Link Clicks', description:'Number of clicks on the onboarding link.', category:'Onboarding', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Registrations', description:'Prospects who began the registration process.', category:'Onboarding', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Merchants Onboarded', description:'Merchants who completed the full onboarding process.', category:'Onboarding', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Conversion Rate (Contact to Onboarding)', description:'Percentage of contacts who completed onboarding.', category:'Onboarding', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Cost per Onboarded Merchant', description:'Total event cost divided by merchants successfully onboarded.', category:'Budget', plannedTarget:'', unit:'€', recommended:true, editable:true },
    { name:'Follow-up for Incomplete Onboarding', description:'Contacts who started but did not complete onboarding.', category:'Follow-up', plannedTarget:'', unit:'#', recommended:true, editable:true },
  ],

  enterpriseMerchantKPIs: [
    { name:'Enterprise Leads Captured', description:'Enterprise-level merchant contacts captured at the event.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Follow-up Meetings Scheduled', description:'Formal follow-up meetings booked with enterprise prospects.', category:'Meetings', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Opportunities Created', description:'Qualified opportunities entered into the sales pipeline.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Estimated Acquiring Volume', description:'Estimated annual card payment volume from enterprise leads.', category:'Pipeline', plannedTarget:'', unit:'€', recommended:true, editable:true },
    { name:'Decision-maker Contacts Captured', description:'Contacts identified as economic buyers or decision-makers.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Technical Evaluator Contacts', description:'Contacts identified as technical evaluators or champions.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Funnel Progression', description:'Leads that progressed to a defined next stage post-event.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Strategic Account Next Steps Defined', description:'Whether clear next steps were agreed for strategic accounts.', category:'Follow-up', plannedTarget:'Yes', unit:'yes/no', recommended:true, editable:true },
  ],

  partnerAudienceKPIs: [
    { name:'Partner Leads Captured', description:'Total partner contacts (ISV/IHV/Reseller/Distributor) captured.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Qualified Partner Opportunities', description:'Partners with genuine integration or commercial potential.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Integration Potential Identified', description:'Partners where a technical integration opportunity was identified.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Commercial Discussion Potential', description:'Partners where a commercial discussion was initiated.', category:'Engagement', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Follow-up Meetings Booked', description:'Follow-up meetings confirmed with partner contacts.', category:'Follow-up', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Partner Funnel Progression', description:'Partners that progressed to a defined next stage.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Joint Go-to-market Potential', description:'Partners with whom a joint GTM initiative was discussed.', category:'Partner', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Estimated Merchant Reach Through Partner', description:'Estimated merchants reachable via the partner\'s network.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Partner Activation Next Steps', description:'Concrete activation actions agreed with partners post-event.', category:'Partner', plannedTarget:'', unit:'#', recommended:true, editable:true },
  ],

  mixedAudienceKPIs: [
    { name:'Merchant Leads Captured', description:'Total merchant contacts captured.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Partner Leads Captured', description:'Total partner contacts (ISV/IHV/Reseller) captured.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Enterprise Leads Captured', description:'Total enterprise-level contacts captured.', category:'Leads', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Product Interest: Card Present', description:'Share of leads with interest in Card Present / in-store payments.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Product Interest: Card Not Present', description:'Share of leads with interest in Card Not Present / eCommerce payments.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Product Interest: Financial Services / Financing', description:'Share of leads with interest in merchant financing or financial services.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Product Interest: Fiscalisation', description:'Share of leads with interest in Fiscalisation solutions.', category:'Engagement', plannedTarget:'', unit:'%', recommended:true, editable:true },
    { name:'Follow-up Meetings Booked', description:'Total follow-up meetings scheduled across all segments.', category:'Follow-up', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Qualified Opportunities', description:'Total qualified opportunities across all audience segments.', category:'Pipeline', plannedTarget:'', unit:'#', recommended:true, editable:true },
    { name:'Pipeline Potential', description:'Estimated total pipeline value from event leads.', category:'Pipeline', plannedTarget:'', unit:'€', recommended:true, editable:true },
    { name:'Key Audience Insights', description:'Key learnings about audience needs captured during the event.', category:'Intelligence', plannedTarget:'', unit:'qualitative', recommended:true, editable:true },
  ],

  recommend(presenceType, targetAudience) {
    const seen = new Set();
    const result = [];
    let idx = 0;
    const add = (list) => {
      list.forEach(kpi => {
        if (!seen.has(kpi.name)) {
          seen.add(kpi.name);
          result.push({ ...kpi, id: 'kpi_' + (idx++), actualResult: '' });
        }
      });
    };
    add(this.baseKPIs);
    if (presenceType === 'own_booth') add(this.ownBoothKPIs);
    else if (['isv_booth','ihv_booth','reseller_booth','distributor_booth'].includes(presenceType)) add(this.partnerBoothKPIs);
    else if (presenceType === 'attending') add(this.attendingKPIs);
    else if (presenceType === 'self_organised') add(this.selfOrganisedKPIs);

    if (targetAudience === 'sme_merchants') add(this.smeMerchantKPIs);
    else if (targetAudience === 'enterprise_merchants') add(this.enterpriseMerchantKPIs);
    else if (['isvs','ihvs','resellers','distributors'].includes(targetAudience)) add(this.partnerAudienceKPIs);
    else if (targetAudience === 'mixed') add(this.mixedAudienceKPIs);

    return result;
  }
};
