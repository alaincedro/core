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

export function hasPublishablePageContent(content: PageContent): boolean {
  return content.sections.some(section => {
    switch (section.type) {
      case "hero": return Boolean(section.title || section.subtitle);
      case "text": return Boolean(section.heading || section.body);
      case "services": return Boolean(section.heading || section.items.some(item => item.title || item.description));
      case "contact": return Boolean(section.heading || section.email || section.phone || section.location);
      case "faq": return Boolean(section.heading || section.items.some(item => item.question || item.answer));
      case "cta": return Boolean(section.heading || section.body);
    }
  });
}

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
const isRecord = (value:unknown):value is Record<string,unknown> =>
  Boolean(value) && typeof value==="object" && !Array.isArray(value);
const hasOnlyKeys = (value:Record<string,unknown>,allowed:readonly string[]) =>
  Object.keys(value).every(key=>allowed.includes(key));

export function parsePageContent(input:unknown):PageContent|null {
  let source=input;
  if(typeof source==="string") {
    try { source=JSON.parse(source); } catch { return null; }
  }
  if(!isRecord(source)||!hasOnlyKeys(source,["schemaVersion","sections"])||
    source.schemaVersion!==1||!Array.isArray(source.sections)||source.sections.length>20)return null;
  const sections:PageSection[]=[];
  const ids=new Set<string>();
  for(const raw of source.sections) {
    if(!isRecord(raw)||!validId(raw.id)||ids.has(raw.id)||typeof raw.type!=="string")return null;
    ids.add(raw.id);
    if(raw.type==="hero") {
      if(!hasOnlyKeys(raw,["id","type","title","subtitle","buttonLabel","buttonUrl"]))return null;
      sections.push({id:raw.id,type:"hero",title:text(raw.title,120),subtitle:text(raw.subtitle,600),buttonLabel:text(raw.buttonLabel,60),buttonUrl:safeUrl(raw.buttonUrl)});
    } else if(raw.type==="text") {
      if(!hasOnlyKeys(raw,["id","type","heading","body"]))return null;
      sections.push({id:raw.id,type:"text",heading:text(raw.heading,120),body:text(raw.body,4000)});
    } else if(raw.type==="services") {
      if(!hasOnlyKeys(raw,["id","type","heading","items"])||!Array.isArray(raw.items)||raw.items.length>12)return null;
      const entries:{title:string;description:string}[]=[];
      for(const value of raw.items) {
        if(!isRecord(value)||!hasOnlyKeys(value,["title","description"]))return null;
        entries.push({title:text(value.title,120),description:text(value.description,600)});
      }
      sections.push({id:raw.id,type:"services",heading:text(raw.heading,120),items:entries});
    } else if(raw.type==="contact") {
      if(!hasOnlyKeys(raw,["id","type","heading","email","phone","location"]))return null;
      sections.push({id:raw.id,type:"contact",heading:text(raw.heading,120),email:text(raw.email,254),phone:text(raw.phone,40),location:text(raw.location,200)});
    } else if(raw.type==="faq") {
      if(!hasOnlyKeys(raw,["id","type","heading","items"])||!Array.isArray(raw.items)||raw.items.length>12)return null;
      const entries:{question:string;answer:string}[]=[];
      for(const value of raw.items) {
        if(!isRecord(value)||!hasOnlyKeys(value,["question","answer"]))return null;
        entries.push({question:text(value.question,240),answer:text(value.answer,1200)});
      }
      sections.push({id:raw.id,type:"faq",heading:text(raw.heading,120),items:entries});
    } else if(raw.type==="cta") {
      if(!hasOnlyKeys(raw,["id","type","heading","body","buttonLabel","buttonUrl"]))return null;
      sections.push({id:raw.id,type:"cta",heading:text(raw.heading,120),body:text(raw.body,600),buttonLabel:text(raw.buttonLabel,60),buttonUrl:safeUrl(raw.buttonUrl)});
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
