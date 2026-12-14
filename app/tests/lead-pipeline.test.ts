import assert from "node:assert/strict";
import { test } from "node:test";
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
