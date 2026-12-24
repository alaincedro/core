import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { getLeadFollowUpState, getLeadInteractionLabel } from "../src/lib/lead-pipeline.ts";

test("classifies overdue, due-today, scheduled and unscheduled follow-ups",()=>{
  assert.equal(getLeadFollowUpState("2026-12-13","2026-12-14"),"overdue");
  assert.equal(getLeadFollowUpState("2026-12-14","2026-12-14"),"today");
  assert.equal(getLeadFollowUpState("2026-12-18","2026-12-14"),"scheduled");
  assert.equal(getLeadFollowUpState("","2026-12-14"),"unscheduled");
});

test("reports the last real contact or lead creation date without inventing missing history",()=>{
  const now=Date.parse("2026-12-14T12:00:00.000Z");
  assert.equal(getLeadInteractionLabel("2026-12-13T12:00:00.000Z",undefined,now),"Last contacted yesterday");
  assert.equal(getLeadInteractionLabel(undefined,"2026-12-14T08:00:00.000Z",now),"Added today · contact not recorded");
  assert.equal(getLeadInteractionLabel(undefined,undefined,now),"Contact history not recorded");
  assert.equal(getLeadInteractionLabel("not-a-date",undefined,now),"Last contact date not recorded");
});

const board = readFileSync(new URL("../src/components/lead-pipeline-board.tsx", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");

test("Lead pipeline board exposes five stages and actionable follow-up controls",()=>{
  for (const stage of ["New","Qualified","Proposal","Won","Lost"]) assert.ok(board.includes('"'+stage+'"'));
  assert.match(board,/Next action/);
  assert.match(board,/Next follow-up/);
  assert.match(board,/Owner/);
  assert.match(board,/Mark as contacted/);
  assert.match(workspace,/leadView === "table" \?/);
  assert.match(workspace,/LeadPipelineBoard/);
});

test("management overview exposes an actionable overdue lead follow-up metric",()=>{
  assert.ok(workspace.includes("countOverdueLeadFollowUps(leads, today)"));
  assert.ok(workspace.includes("Overdue lead follow-ups"));
  assert.ok(workspace.includes('setSection("Leads")'));
});
