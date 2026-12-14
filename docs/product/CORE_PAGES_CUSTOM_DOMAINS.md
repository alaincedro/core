# CORE Pages — Custom Domains

**Task:** CORE-PAGES-DOM-001  
**Status:** Application integration implemented behind an explicit platform-readiness gate. Production activation still requires Cloudflare for SaaS zone configuration and runtime secrets.

## Product behavior

- Every published CORE Page keeps its existing https://core.crt.rw/{username} address.
- A Page owner or workspace admin can connect one custom hostname to a published Page.
- Store Pages use the existing Commerce storefront renderer on the custom hostname; other Page types use the published Page snapshot.
- The custom hostname becomes canonical only when Cloudflare reports hostname and certificate activation and CORE independently verifies the customer's CNAME target.
- The CORE username remains functional as a secondary address.
- The first custom-domain release serves the Page at the hostname root (https://www.example.com/). Nested custom-domain paths return 404 until multi-route Pages are implemented.
- Only a published, current Page snapshot can resolve on a custom hostname. Draft, archived, suspended, removed and failed domains do not serve Page content.

## Cloudflare architecture

Use **Cloudflare for SaaS / Custom Hostnames**. Do not create one Worker custom domain per customer and do not ask customers to transfer their DNS zones to CORE.

Cloudflare must be configured before the application integration is enabled:

1. Add the SaaS zone to the CORE Cloudflare account and enable Cloudflare for SaaS.
2. Create a proxied fallback-origin DNS record and set it as the SaaS fallback origin. Wait until Cloudflare reports the fallback origin as active.
3. Create a dedicated CNAME target under crt.rw for customer DNS instructions. It must resolve through the configured fallback origin and be proxied in the CORE zone.
4. Route custom-hostname traffic to the CORE Worker with the all-traffic wildcard Worker route. Audit existing zone hostnames first and add more-specific exclusions for any non-CORE services that must bypass this Worker.
5. Test the route with a non-production hostname before enabling customer connections.

Cloudflare for SaaS requires both hostname validation and certificate validation. The application requests TXT-based hostname ownership verification and TXT-based DV certificate validation. CORE also checks public DNS and requires the customer hostname's CNAME to resolve directly to the configured target before the domain is marked active.

## Runtime configuration

Configure these as Worker environment values/secrets. Never commit the API token.

| Variable | Purpose |
|---|---|
| CLOUDFLARE_API_TOKEN | Cloudflare API token with Custom Hostnames / SSL and Certificates Read + Write permissions |
| CLOUDFLARE_ZONE_ID | ID of the CORE Cloudflare for SaaS zone |
| PAGES_CNAME_TARGET | Customer-facing CNAME target under crt.rw, e.g. customers.crt.rw |
| PAGES_SAAS_READY | Set to the literal string true only after the fallback origin and Worker routing configuration have been verified |

Without all four values, the Pages workspace shows that custom-domain hosting is not enabled and the API refuses hostname creation. This prevents a partially configured Cloudflare account from accepting customer domains.

## Customer connection flow

1. Publish the Page.
2. Enter a hostname such as www.example.com.
3. CORE creates a Cloudflare Custom Hostname and stores its provider ID against the Page and workspace.
4. CORE displays:
   - a TXT record for hostname ownership verification;
   - TXT record(s) for certificate validation;
   - a CNAME target for traffic routing.
5. The owner adds the TXT records and a DNS-only (not proxied) CNAME record at their DNS provider. CORE verifies that the CNAME resolves directly to the configured target.
6. The owner refreshes status. CORE retrieves the latest Cloudflare state and updates its local status and audit event.
7. The domain routes to the Page only after Cloudflare hostname and SSL statuses are active and the public CNAME check passes.

The first release requires a DNS-only CNAME hostname, such as www.example.com. Connect the www hostname and configure the apex/root domain to redirect to it at the DNS provider. Apex ALIAS/ANAME and proxied customer CNAME records are not part of this first release.

## Security and operational controls

- Domain writes require same-origin authentication and workspace owner/admin membership.
- Every Page lookup is scoped by both page_id and organization_id.
- Hostnames are normalized and reject IP literals, URL syntax, localhost/internal suffixes, and CORE-owned crt.rw hostnames.
- Cloudflare API calls use a fixed API origin. No user-provided URL is fetched.
- Cloudflare API credentials remain server-side environment secrets.
- Customer DNS validation tokens are visible only to authorized workspace owners/admins. The custom hostname is not activated until its DNS-only CNAME target is independently verified.
- A Page can have one active custom-domain connection; hostnames are globally unique across workspaces.
- Removing a domain first removes the Cloudflare Custom Hostname and its certificates, then marks the local mapping removed and records an audit event.
- Custom-domain requests resolve by the request hostname against an active domain record and a current published Page snapshot. They do not trust client-supplied Page IDs.
- The sitemap on a custom hostname lists only that hostname's canonical Page root. The CORE sitemap continues to list CORE-hosted URLs.

## Activation checklist — not yet confirmed

- [ ] Confirm the Cloudflare for SaaS feature is enabled on the intended zone.
- [ ] Confirm the fallback origin is active and the CORE-side CNAME target is proxied.
- [ ] Confirm the wildcard Worker route points to the production CORE Worker.
- [ ] Confirm more-specific route exclusions for any unrelated zone services.
- [ ] Add the runtime values and set PAGES_SAAS_READY=true only after route testing.
- [ ] Connect a test hostname, validate ownership and certificate, and verify the custom hostname root, canonical URL, sitemap and Store Page behavior.
