import { db, sha256 } from "@/lib/accounts.server";

export type SharedProposalRow = {
  token_hash: string;
  organization_id: string;
  proposal_id: number;
  snapshot_json: string;
  expires_at: number;
  response_status: "accepted" | "declined" | null;
  revoked_at: string | null;
};

type PublicProposalLookup =
  | { state: "invalid" }
  | { state: "missing" }
  | { state: "expired"; share: SharedProposalRow; tokenHash: string }
  | { state: "available"; share: SharedProposalRow; tokenHash: string };

export async function lookupPublicProposal(token: string): Promise<PublicProposalLookup> {
  if (token.length < 32 || token.length > 128) return { state: "invalid" };

  const tokenHash = await sha256(token);
  const share = await db().prepare(
    "SELECT token_hash,organization_id,proposal_id,snapshot_json,expires_at,response_status,revoked_at FROM shared_proposals WHERE token_hash=?",
  ).bind(tokenHash).first<SharedProposalRow>();

  if (!share || share.revoked_at) return { state: "missing" };
  if (share.expires_at <= Math.floor(Date.now() / 1000)) {
    return { state: "expired", share, tokenHash };
  }
  return { state: "available", share, tokenHash };
}
