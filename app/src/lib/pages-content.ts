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

export type PageTemplateId = "business" | "service-business" | "personal" | "portfolio" | "booking" | "landing" | "organization";

export const PAGE_TEMPLATES: {
  id:PageTemplateId;
  label:string;
  description:string;
  pageTypes:("business"|"personal"|"portfolio"|"booking"|"landing"|"organization")[];
}[] = [
  {id:"business",label:"Business essentials",description:"A clear introduction, services, contact details and FAQs.",pageTypes:["business","organization"]},
  {id:"service-business",label:"Service business",description:"Lead with your offer and make it easy to enquire.",pageTypes:["business"]},
  {id:"personal",label:"Personal profile",description:"Introduce yourself, your expertise and the best way to reach you.",pageTypes:["personal"]},
  {id:"portfolio",label:"Portfolio showcase",description:"Present selected work and give visitors a next step.",pageTypes:["portfolio"]},
  {id:"booking",label:"Booking introduction",description:"Explain your services, answer questions and invite booking enquiries.",pageTypes:["booking"]},
  {id:"landing",label:"Campaign landing",description:"A focused message, clear benefits and one primary action.",pageTypes:["landing"]},
  {id:"organization",label:"Organization profile",description:"Share your mission, programs, FAQs and contact details.",pageTypes:["organization"]},
];

export function defaultPageTemplateForType(pageType:string):PageTemplateId {
  switch(pageType) {
    case "personal": return "personal";
    case "portfolio": return "portfolio";
    case "booking": return "booking";
    case "landing": return "landing";
    case "organization": return "organization";
    default: return "business";
  }
}

export function isPageTemplateId(value:unknown):value is PageTemplateId {
  return typeof value==="string" && PAGE_TEMPLATES.some(template=>template.id===value);
}

export function createPageTemplate(templateId:PageTemplateId):PageContent {
  const hero=createPageSection("hero") as Extract<PageSection,{type:"hero"}>;
  const textSection=createPageSection("text") as Extract<PageSection,{type:"text"}>;
  const services=createPageSection("services") as Extract<PageSection,{type:"services"}>;
  const contact=createPageSection("contact") as Extract<PageSection,{type:"contact"}>;
  const faq=createPageSection("faq") as Extract<PageSection,{type:"faq"}>;
  const cta=createPageSection("cta") as Extract<PageSection,{type:"cta"}>;
  switch(templateId) {
    case "business":
      hero.title="A better way to work";
      hero.subtitle="Introduce your business, the people you help and the value you bring.";
      hero.buttonLabel="Talk to our team";
      textSection.heading="About our business";
      textSection.body="Share your story, what makes your approach different and who you serve.";
      services.heading="What we offer";
      services.items=[{title:"Core service",description:"Explain the outcome customers can expect."},{title:"Specialist support",description:"Describe another way you help customers."}];
      contact.heading="Let's talk";
      faq.heading="Frequently asked questions";
      cta.heading="Ready to move forward?";
      cta.body="Give visitors a clear next step.";
      return {schemaVersion:1,sections:[hero,textSection,services,contact,faq,cta]};
    case "service-business":
      hero.title="Practical solutions. Clear results.";
      hero.subtitle="Explain the service you provide and the people who benefit from it.";
      hero.buttonLabel="Request an enquiry";
      services.heading="Services";
      services.items=[{title:"Primary service",description:"Describe the main service and its value."},{title:"Additional service",description:"Explain another way customers can work with you."}];
      textSection.heading="Why work with us";
      textSection.body="Describe your process, experience and what customers can expect.";
      contact.heading="Start a conversation";
      cta.heading="Tell us what you need";
      cta.body="Invite visitors to get in touch.";
      return {schemaVersion:1,sections:[hero,services,textSection,contact,cta]};
    case "personal":
      hero.title="Hello, I'm [Your Name]";
      hero.subtitle="Introduce yourself, your work and the people you help.";
      hero.buttonLabel="Get in touch";
      textSection.heading="A little about me";
      textSection.body="Share your background, values and what you are focused on.";
      services.heading="What I can help with";
      services.items=[{title:"My expertise",description:"Describe your skills or professional focus."},{title:"How I work",description:"Explain what working together looks like."}];
      contact.heading="Contact me";
      cta.heading="Let's connect";
      cta.body="Invite people to start a conversation.";
      return {schemaVersion:1,sections:[hero,textSection,services,contact,cta]};
    case "portfolio":
      hero.title="Selected work and ideas";
      hero.subtitle="Introduce your creative practice and the kind of work you do.";
      hero.buttonLabel="Discuss a project";
      textSection.heading="About my work";
      textSection.body="Describe your approach, experience and the problems you enjoy solving.";
      services.heading="Selected projects";
      services.items=[{title:"Project one",description:"Summarize the brief, your contribution and the result."},{title:"Project two",description:"Highlight another piece of work or case study."}];
      contact.heading="Project enquiries";
      cta.heading="Have a project in mind?";
      cta.body="Make it easy for someone to start a conversation.";
      return {schemaVersion:1,sections:[hero,services,textSection,contact,cta]};
    case "booking":
      hero.title="Make time for what matters";
      hero.subtitle="Explain the appointment or service visitors can request.";
      hero.buttonLabel="Request a booking";
      services.heading="Available services";
      services.items=[{title:"First appointment",description:"Explain the first service and its typical duration."},{title:"Follow-up session",description:"Describe ongoing support or another appointment."}];
      faq.heading="Before you book";
      contact.heading="Questions? Get in touch";
      cta.heading="Find a time that works";
      cta.body="Invite visitors to send a booking request.";
      return {schemaVersion:1,sections:[hero,services,faq,contact,cta]};
    case "landing":
      hero.title="A clearer path to your next goal";
      hero.subtitle="State the campaign promise and who it is for.";
      hero.buttonLabel="Get started";
      textSection.heading="Why this matters";
      textSection.body="Explain the problem, your approach and the benefit of taking action.";
      services.heading="What you get";
      services.items=[{title:"Benefit one",description:"Describe a concrete benefit."},{title:"Benefit two",description:"Explain another useful outcome."}];
      cta.heading="Take the next step";
      cta.body="Keep the action focused and specific.";
      return {schemaVersion:1,sections:[hero,textSection,services,cta]};
    case "organization":
      hero.title="Working together for a stronger community";
      hero.subtitle="Introduce your organization and the people or cause you serve.";
      hero.buttonLabel="Connect with us";
      textSection.heading="Our mission";
      textSection.body="Explain your purpose, values and the change you want to make.";
      services.heading="Our programs";
      services.items=[{title:"Program one",description:"Describe the people it supports and how."},{title:"Program two",description:"Explain another activity or initiative."}];
      faq.heading="Questions about our work";
      contact.heading="Contact the organization";
      cta.heading="Be part of the work";
      cta.body="Invite visitors to learn more or get involved.";
      return {schemaVersion:1,sections:[hero,textSection,services,faq,contact,cta]};
  }
}
