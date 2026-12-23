# Mukti community workflows

AI-Driven Community Service and Coordination System · Dev Aryan Jain · VIT Vellore
Organisation context · Mukti Sanstha, Lalitpur, Uttar Pradesh

Keep all examples fictional. Never submit test data to an external form.

## Windows demo

Follow REPRODUCE.md to provision both Python environments, pinned model assets and a local administrator password. Update existing environments from the repository root.

```powershell
.\.venv\Scripts\python -m pip install -r requirements.txt -r requirements-browser.txt
.\Start-Mukti.bat
```

The launcher checks the MiniLM service on 8198, the Qwen adapter on 18081, llama-server health on 18082 and the application on 8000. An old process without the readiness route must be closed by its owner. Read local/launcher.log if startup fails. Stop-Mukti.bat signals the local supervisor, which owns a Windows job containing only its new descendants. A separately launched service remains running. Closing the browser leaves the services running.

## Storage

Before opening an existing installation, stop writes and back up the database with SQLite backup to an ignored local directory. The app uses MUKTI_DB or mukti.db. Startup executes additive IF NOT EXISTS definitions and inserts the default general membership category only once. No previous registration is automatically enrolled. No existing case, assignment or membership-interest row is removed. Reapplying the schema preserves the old registrations. Use a separate database and the original executable revision to inspect a pre-upgrade backup.

The new tables cover publishing, attachments, member accounts, hashed sessions, category fees, reviews, history, renewal requests, contributions, participant preferences and manual import batches. Some initial schema tables are reserved for future use. Published Impact entries are editorial records kept separate from operational counts. No organisation facts were seeded as approved content.

## Demonstration

- At /static/member.html use a fictional 10-digit phone and a 12-character or longer password. Save the MK reference. Sign in again to review the decision, update the display name or request a renewal. Each approved term is 365 days. The renewal prompt appears within 30 days of expiry. Fee settings are illustrative. No actual billing or recurring debit runs.
- Use /admin and follow Community management to /static/manage.html. Administrators can review applications, suspension and renewal, record offline demo contributions, review private proofs and issue decisions. Monthly, annual and once describe the contribution period. Only completed entries offer a downloadable text receipt. Refreshing a card rotates its random token. The locally scoped QR URL returns only a validity flag. Scan on the same machine because loopback URLs on another device refer to that device.
- In Posts save both languages as a draft, inspect both previews and explicitly publish. Editing removes a post from public view until republished. Gallery, Album, Newspaper and other types use bilingual entries with one JPEG or PNG each. Add multiple Gallery entries to an Album. Both the album and each entry must be published for public access. Images are re-encoded without metadata, capped at 1 MB input and 10 megapixels, with a 1600-pixel maximum output dimension. Documents are downloadable bilingual plain text. Only published posts are listed at /static/community.html. Review the public preview before sharing any local demonstration.
- Public chat checks a normalized title match for published FAQ, Service, Introduction, Mission and Vision entries before the existing knowledge pipeline. The model never receives a member table, donor register, private upload or draft. Follow-up context exists only in the open chat. Reopen to start over.
- A new donor receives a private preferences code to pause, resume or withdraw. Repeated submissions cannot take control of the original record. Withdrawal hides the entry from coordination and removes the self-reported date. It retains the original registration for audit and duplicate prevention. Earlier registrations have no self-service code. Suggestions are branch and group matches for human review. Qualified blood bank staff determine eligibility.
- Use the administrator Imports tab for a synthetic UTF-8 CSV or single-sheet XLSX under 1 MB. Map three distinct headers and preview up to 500 nonblank data rows. The entire batch is rejected on an invalid branch, unsupported service or duplicate service/reference pair. Row numbers refer to the parsed nonblank table. Import stores a separate historical register and never dispatches a request. Exports cover all register rows or all contributions. Search and pagination are client-side.

```csv
service,location,external_ref
rath,Lalitpur,DEMO-R1
freezer,Mahroni,DEMO-F1
```

The existing external portals are manual links. sheets_reader.py accepts an injected client for a separately authorized synthetic MuktiDemo range with read-only scope. Only a mock was tested. There are no credentials, automatic synchronization or connected spreadsheets. No live payment provider is configured.

## Verification

Use the normal pytest, evaluate.py, public_checks.py, staff_checks.py, browser_test.py and community_checks.py commands from the project environment. The community check uses Chrome and zxing-cpp to decode a screenshot, verify the URL and check suspension. Screenshots stay in local/phase3. To repeat the width checks in PowerShell, create that directory first.

```powershell
foreach ($width in 320,375,768,1366,1440) {
  $env:MUKTI_TEST_WIDTH = "$width"
  .\.venv\Scripts\python -X utf8 public_checks.py
  .\.venv\Scripts\python -X utf8 staff_checks.py
  .\.venv\Scripts\python -X utf8 community_checks.py
}
Remove-Item Env:MUKTI_TEST_WIDTH
```

Remaining work includes independent bilingual evaluation, field review, an approved retention and withdrawal procedure for legacy records, additional document formats, administrator interface translation, and operational approval before any use beyond local demonstrations.
