import { getLeadFollowUpState, getLeadInteractionLabel } from "@/lib/lead-pipeline";

export type LeadPipelineStage = "New" | "Qualified" | "Proposal" | "Won" | "Lost";
export type LeadPipelineRecord = {
  id:number;
  name:string;
  email:string;
  company:string;
  source:string;
  value:number;
  status:LeadPipelineStage;
  nextFollowUp:string;
  nextAction?:string;
  createdAt?:string;
  lastContactedAt?:string;
  assigneeEmail?:string;
};
const STAGES:LeadPipelineStage[]=["New","Qualified","Proposal","Won","Lost"];

const FOLLOW_UP_STYLES = {
  overdue:"border-[var(--core-color-danger-border)] bg-[var(--core-color-danger-bg)] text-[var(--core-color-danger-text)]",
  today:"border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] text-[var(--core-color-warning-text)]",
  scheduled:"border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] text-[var(--core-color-text-secondary)]",
  unscheduled:"border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] text-[var(--core-color-text-secondary)]",
};

export function LeadPipelineBoard({leads,members,currency,today,formatMoney,onStageChange,onOwnerChange,onFollowUpChange,onNextActionChange,onMarkContacted}:{
  leads:LeadPipelineRecord[];
  members:{email:string;userId:string}[];
  currency:string;
  today:string;
  formatMoney:(amount:number,currency:string)=>string;
  onStageChange:(id:number,stage:LeadPipelineStage)=>void;
  onOwnerChange:(id:number,email:string)=>void;
  onFollowUpChange:(id:number,date:string)=>void;
  onNextActionChange:(id:number,value:string)=>void;
  onMarkContacted:(id:number)=>void;
}) {
  return <div className="overflow-x-auto pb-3" role="region" aria-label="Lead pipeline board" tabIndex={0}>
    <div className="grid min-w-[1400px] grid-cols-5 items-start gap-3">
      {STAGES.map(stage=>{
        const records=leads.filter(lead=>lead.status===stage);
        const total=records.reduce((sum,lead)=>sum+Math.max(0,lead.value||0),0);
        return <section key={stage} className="min-w-0 rounded-xl bg-[var(--core-color-canvas)] p-3" aria-label={stage+" leads"}>
          <header className="mb-3 flex items-center justify-between gap-2">
            <div><h3 className="text-sm font-semibold text-[var(--core-color-text-primary)]">{stage}</h3><p className="mt-0.5 text-xs text-[var(--core-color-text-muted)]">{records.length} {records.length===1?"opportunity":"opportunities"}</p></div>
            <span className="text-xs font-semibold text-[var(--core-color-accent-hover)]">{formatMoney(total,currency)}</span>
          </header>
          <div className="space-y-3">
            {records.map(lead=>{
              const followUpState=getLeadFollowUpState(lead.nextFollowUp,today);
              const followUpLabel=followUpState==="overdue"?"Follow-up overdue":followUpState==="today"?"Follow-up today":followUpState==="scheduled"?"Follow-up "+lead.nextFollowUp:"No follow-up scheduled";
              return <article key={lead.id} className="rounded-xl border border-[var(--core-color-border-default)] bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2"><h4 className="min-w-0 text-sm font-semibold text-[var(--core-color-text-primary)]">{lead.name}</h4><span className="shrink-0 rounded-full bg-[var(--core-color-canvas)] px-2 py-1 text-[9px] font-medium text-[var(--core-color-text-secondary)]">{lead.source}</span></div>
                <p className="mt-1 truncate text-xs text-[var(--core-color-text-secondary)]">{lead.company||lead.email||"Individual enquiry"}</p>
                <p className="mt-2 text-xs font-semibold text-[var(--core-color-text-primary)]">{lead.value>0?formatMoney(lead.value,currency):"Value not estimated"}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className={"rounded-full border px-2 py-1 text-[9px] font-semibold "+FOLLOW_UP_STYLES[followUpState]}>{followUpLabel}</span>
                  <span className="rounded-full bg-[var(--core-color-canvas)] px-2 py-1 text-[9px] text-[var(--core-color-text-secondary)]">{getLeadInteractionLabel(lead.lastContactedAt,lead.createdAt)}</span>
                </div>
                <label className="mt-3 block text-xs font-medium text-[var(--core-color-text-secondary)]">Next action
                  <input key={lead.id+"-"+(lead.nextAction||"")} defaultValue={lead.nextAction||""} maxLength={500} placeholder="e.g. Arrange a discovery call" onBlur={event=>{const value=event.currentTarget.value.trim();if(value!==(lead.nextAction||""))onNextActionChange(lead.id,value);}} className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-2.5 py-2 text-xs text-[var(--core-color-text-primary)] outline-none focus:border-[var(--core-color-accent)]"/>
                </label>
                <label className="mt-2 block text-xs font-medium text-[var(--core-color-text-secondary)]">Next follow-up
                  <input type="date" value={lead.nextFollowUp||""} onChange={event=>onFollowUpChange(lead.id,event.target.value)} className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-2.5 py-2 text-xs text-[var(--core-color-text-primary)] outline-none focus:border-[var(--core-color-accent)]"/>
                </label>
                <label className="mt-2 block text-xs font-medium text-[var(--core-color-text-secondary)]">Owner
                  <select value={lead.assigneeEmail||""} onChange={event=>onOwnerChange(lead.id,event.target.value)} className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] bg-white px-2.5 py-2 text-xs text-[var(--core-color-text-primary)]">
                    <option value="">Unassigned</option>{members.map(member=><option key={member.userId} value={member.email}>{member.email}</option>)}
                  </select>
                </label>
                <label className="mt-2 block text-xs font-medium text-[var(--core-color-text-secondary)]">Move to stage
                  <select value={lead.status} onChange={event=>onStageChange(lead.id,event.target.value as LeadPipelineStage)} className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] bg-white px-2.5 py-2 text-xs text-[var(--core-color-text-primary)]">
                    {STAGES.map(value=><option key={value}>{value}</option>)}
                  </select>
                </label>
                <button type="button" onClick={()=>onMarkContacted(lead.id)} className="mt-3 w-full rounded-lg bg-[var(--core-color-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] hover:bg-[var(--core-color-success-bg)]">Mark as contacted</button>
              </article>;
            })}
            {!records.length&&<p className="rounded-lg border border-dashed border-[var(--core-color-border-default)] bg-white/70 px-3 py-5 text-center text-xs text-[var(--core-color-text-muted)]">{stage==="New"?"New enquiries will appear here.":"No opportunities in this stage."}</p>}
          </div>
        </section>;
      })}
    </div>
  </div>;
}
