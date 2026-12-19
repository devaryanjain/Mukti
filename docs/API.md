# API quick reference

GET /health checks the database schema and returns a simple status. It does not probe the models. Host headers must use localhost or 127.0.0.1. Browser POST origins must match the request origin. Send confirmation and consent as JSON boolean true. Database operation failures return a generic 503 response.
Visit /docs locally for exact schemas. Use same-origin JSON POST bodies. Errors return detail. Login sets an HttpOnly SameSite Strict session for eight hours. Logout revokes it.

| Route under /api | Access |
|---|---|
| GET impact | Public branch list and completed count |
| POST intake, chat | Public model suggestions and grounded answers |
| POST requests, track, register | Public confirmed submission, private token lookup and consent-based registration |
| POST login, logout | Session lifecycle |
| GET dashboard | Scoped authenticated snapshot |
| POST status, resource, verify | Coordinator or administrator |
| POST donor, contribution, plot, visit | Coordinator or administrator |
| POST branch, user | Administrator |

Use synthetic data only. Never put tokens or phone numbers into URLs. Tracking excludes notes, names and contact data. CSV reports omit contact and narrative fields.
