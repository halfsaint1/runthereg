# RunTheReg

A UK vehicle checker built with Next.js, React and TypeScript. The project starts without credentials. Enter a current-format plate such as AB62 CDE to see its age identifier and links to the government services. Select **View sample report** to explore fictional MOT tests, mileage, vehicle details and tax status. No search silently returns the sample.

## Local development

Use Node.js 24 or newer and npm. From the project directory, run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). The dev server can also be started with `npm run dev -- --hostname 127.0.0.1 --port 3210`.

## Behaviour and boundaries

- The app validates common current, prefix, suffix, dateless, Northern Irish and diplomatic plate patterns. Special plates may be unsupported. A syntactically valid input does not prove a vehicle exists. Age decoding covers the modern two-letter, two-digit, three-letter format using the [DVLA table](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=6).
- `POST /api/check` accepts a JSON object such as `{"registration":"AB62 CDE"}`. It normalises the registration, requests the available sources concurrently and returns only selected fields. It rejects mismatched plates. A partial report identifies the responding provider. The app never derives current MOT validity from a historical pass.
- Responses are private and uncached. Invalid input, no match, oversized body, unsupported content type, rate limits and unavailable providers have separate responses. No provider credentials, raw errors, VINs or keeper details are returned.
- The client saves only a registration and sample flag for each user-selected entry in localStorage. A live entry is refreshed each time it is opened. The server does not need a vehicle or account database. Storage is local to that browser and shared with anyone using the same profile.
- The independent fuel cost calculator uses imperial gallons. The application has no finance, theft, insurance or write-off data.
- GOV.UK supplies the [MOT history](https://www.gov.uk/check-mot-history) and [tax](https://www.gov.uk/check-vehicle-tax) fallback pages. Users enter their registration there themselves.

## Connect live records

Copy `.env.example` to `.env.local` for local use. In deployment use a secret manager. Never prefix credentials with NEXT_PUBLIC or include them in the client bundle.

| Setting | Purpose |
| --- | --- |
| DVLA_API_KEY | [DVLA Vehicle Enquiry Service](https://developer-portal.driver-vehicle-licensing.api.gov.uk/apis/vehicle-enquiry-service/vehicle-enquiry-service-description.html) access |
| DVSA_API_KEY, DVSA_CLIENT_ID, DVSA_CLIENT_SECRET, DVSA_TENANT_ID | [DVSA MOT history authentication](https://documentation.history.mot.api.gov.uk/mot-history-api/authentication/). Use the tenant identifier from the issued token URL. |
| SITE_URL | Public HTTPS origin. Leave unset on previews to disable indexing. |
| PARTNER_NAME, PARTNER_URL | Optional labelled sponsor link. Only an HTTPS URL with a name enables the placement. No third-party scripts are loaded. |
| UKVD_API_KEY, UKVD_PACKAGE | Optional [UK Vehicle Data v2](https://ukvehicledata.co.uk/dvla-data-api.aspx) key and licensed package name. Setting both alongside an official source enables a potentially billable request per valid lookup, including misses. Confirm display, PDF and redistribution rights, set spend caps and redact provider URL query strings from infrastructure logs before use. Only a registration and make match can enrich an official result. |
| RESEND_API_KEY, REPORT_FROM | [Resend email delivery](https://resend.com/docs/api-reference/emails/send-email) with a verified sender, for example a verified reports mailbox. Leave unset to disable email while keeping PDF downloads. |
| REPORT_SECRET | Random server-only value of at least 32 bytes, identical on all instances. Required for consistent live PDF exports across replicas and restarts. |
| MARKETING_REQUESTS_FILE | Optional absolute path to a private, persistent JSON Lines file outside public web directories. The parent directory must already exist and be writable. Leave unset to hide marketing requests. |

## Free reports and PDF delivery

The Golf example is at [/report/sample](http://localhost:3000/report/sample). A search opens /report with its records held in memory. Refreshing a private report requires a new search. The registration never enters a page URL. Each successful lookup includes a signed snapshot valid for one hour. Treat this as sensitive data. It contains the vehicle details and must be excluded from request and response logs. Without live data, the download contains only a plate check, buyer checklist and official links.

The server generates the PDF for both delivery methods. Downloads require no email. The email form becomes active when sender settings are present. Use a verified sending domain, scope the key for delivery and test with an authorised mailbox before launch. The success state indicates provider acceptance only. Configure shared rate limiting and abuse controls before public rollout. The built-in limits apply per process, with up to 60 exports and 10 email submissions per minute and one email per recipient per minute.

The optional marketing checkbox starts unchecked. After the provider accepts a delivery, an explicit opt-in writes only an email, request time, notice identifier and pending status. These entries are unverified. No marketing mail is sent. Confirm address ownership and set up retention, removal and unsubscribe handling before using the list. Keep the file off public storage and out of source control.

Configure approved credentials only. [DVSA registration availability](https://documentation.history.mot.api.gov.uk/mot-history-api/register) may limit access. The provider integration tests use mocked HTTP responses. Rebuild after environment changes so static marketing copy, metadata, sponsor links and sitemap reflect the deployment. Keep the same credentials available at runtime. The DVSA token is cached in process until shortly before expiry.

## Verification

```sh
npm run format:check
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Browser tests use installed Chrome in headless mode and port 3211. Use PLAYWRIGHT_CHANNEL=msedge for Edge. Test in an isolated environment with no real credentials. Stop an existing credentialed server on that port first. Playwright starts an uncredentialed production preview if the port is free. Screenshots are in test-results. Accessibility scans cover a subset of WCAG rules on the landing page and sample report.

## Production handoff

1. Confirm the approved data uses and attribution terms with each provider. Test with permitted records and compare tax status, test dates, advisories and units with the source. Check expired credentials, a plate with no tests, a private registration and a single-provider outage.
2. Set the canonical origin, build once and run `npm run start` behind an HTTPS proxy. Restrict inbound access to the application port. Never cache check responses. Keep request bodies, registrations, outbound DVSA paths, tokens and API headers out of logs and tracing.
3. Apply request size, per-client and shared provider quota controls at the edge. The in-app limit is two lookups per second per process when a key is present. Multiple replicas need shared enforcement. Monitor response times and error rates by status only. `GET /api/health` checks process availability only.
4. Review privacy information against the real operator, hosting provider, retention policy and contact address. Review sponsorship disclosures before enabling a commercial link. Check keyboard, zoom and screen-reader usability on target browsers. Add consent controls before introducing optional tracking.
5. Keep the previous build and configuration available for rollback. After deployment, check the health route, a sample report, an authorised lookup, canonical URLs and sitemap. For an outage, remove affected credentials and rebuild to return to GOV.UK handoff mode.

The photographic hero and four decorative tool renders are AI-generated assets. The displayed registration and example report are illustrative.
