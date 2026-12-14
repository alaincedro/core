export type PageSectionType = "hero" | "text" | "services" | "contact" | "faq" | "cta";

type SectionBase = { id:string };
export type PageSection =
  | (SectionBase & { type:"hero"; title:string; subtitle:string; buttonLabel:string; buttonUrl:string })
  | (SectionBase & { type:"text"; heading:string; body:string })
  | (SectionBase & { type:"services"; heading:string; items:{title:string;description:string}[] })
  | (SectionBase & { type:"contact"; heading:string; email:string; phone:string; location:string })
  | (SectionBase & { type:"faq"; heading:string; items:{question:string;answer:string}[] })
  | (SectionBase & { type:"cta"; heading:string; body:string; buttonLabel:string; buttonUrl:string });

export type PageContent = { schemaVersion:1; sections:PageSection[] };

const text = (value:unknown,limit:number) =>
  typeof value === "string" ? value.trim().slice(0,limit) : "";
const safeUrl = (value:unknown):string => {
  const candidate=text(value,500);
  if (!candidate) return "";
  if (candidate.startsWith("/") && !candidate.startsWith("//")) return candidate;
  try {
    const parsed=new URL(candidate);
    return parsed.protocol==="https:"||parsed.protocol==="http:" ? parsed.toString() : "";
  } catch { return ""; }
};
const validId = (value:unknown):value is string =>
  typeof value==="string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value);

export function parsePageContent(input:unknown):PageContent|null {
  let source=input;
  if(typeof source==="string") {
    try { source=JSON.parse(source); } catch { return null; }
  }
  if(!source||typeof source!=="object"||Array.isArray(source))return null;
  const record=source as Record<string,unknown>;
  if(record.schemaVersion!==1||!Array.isArray(record.sections)||record.sections.length>20)return null;
  const sections:PageSection[]=[];
  const ids=new Set<string>();
  for(const raw of record.sections) {
    if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
    const item=raw as Record<string,unknown>;
    if(!validId(item.id)||ids.has(item.id)||typeof item.type!=="string")return null;
    ids.add(item.id);
    if(item.type==="hero") {
      sections.push({id:item.id,type:"hero",title:text(item.title,120),subtitle:text(item.subtitle,600),buttonLabel:text(item.buttonLabel,60),buttonUrl:safeUrl(item.buttonUrl)});
    } else if(item.type==="text") {
      sections.push({id:item.id,type:"text",heading:text(item.heading,120),body:text(item.body,4000)});
    } else if(item.type==="services") {
      if(!Array.isArray(item.items)||item.items.length>12)return null;
      const entries=item.items.map(value=>{
        const entry=value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
        return {title:text(entry.title,120),description:text(entry.description,600)};
      });
      sections.push({id:item.id,type:"services",heading:text(item.heading,120),items:entries});
    } else if(item.type==="contact") {
      sections.push({id:item.id,type:"contact",heading:text(item.heading,120),email:text(item.email,254),phone:text(item.phone,40),location:text(item.location,200)});
    } else if(item.type==="faq") {
      if(!Array.isArray(item.items)||item.items.length>12)return null;
      const entries=item.items.map(value=>{
        const entry=value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
        return {question:text(entry.question,240),answer:text(entry.answer,1200)};
      });
      sections.push({id:item.id,type:"faq",heading:text(item.heading,120),items:entries});
    } else if(item.type==="cta") {
      sections.push({id:item.id,type:"cta",heading:text(item.heading,120),body:text(item.body,600),buttonLabel:text(item.buttonLabel,60),buttonUrl:safeUrl(item.buttonUrl)});
    } else return null;
  }
  return {schemaVersion:1,sections};
}

export function createPageSection(type:PageSectionType):PageSection {
  const id="section_"+crypto.randomUUID().replace(/-/g,"");
  switch(type) {
    case "hero": return {id,type,title:"Your headline",subtitle:"Introduce what you do and who you help.",buttonLabel:"Get in touch",buttonUrl:""};
    case "text": return {id,type,heading:"About",body:"Tell visitors about your business, your work or your story."};
    case "services": return {id,type,heading:"What we do",items:[{title:"Service one",description:"Describe the value this service provides."}]};
    case "contact": return {id,type,heading:"Contact",email:"",phone:"",location:""};
    case "faq": return {id,type,heading:"Frequently asked questions",items:[{question:"How can we help?",answer:"Share the details visitors need to know."}]};
    case "cta": return {id,type,heading:"Ready to get started?",body:"Tell visitors what to do next.",buttonLabel:"Contact us",buttonUrl:""};
  }
}
