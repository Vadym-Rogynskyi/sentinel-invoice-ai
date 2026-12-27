# Sentinel AI | Invoice review
Open index.html in Chromium. No install, network services or credentials. Click Run sample analysis. Expect 36 synthetic records and two flags. Expand the evidence, mark a case reviewed and export JSON. Import sample.csv to start over.

## Architecture
engine.js runs a browser-local workflow. Input → schema validation → duplicate lookup → per-vendor nearest-neighbor model → evidence and suggested checks → manual review → JSON. No external model or LLM. ChatGPT assisted implementation, documentation and demo production. Original synthetic data. No third-party runtime libraries. Walkthrough renders actual Node.js engine output using Pillow and FFmpeg.

Use chronological UTF-8 CSV under 500 KB with header vendor,invoice,amount and up to 5000 unquoted rows. Positive USD amounts only, up to nine integer digits and two decimals. Invalid input clears prior results. Duplicate keys ignore case. Repeated IDs go directly to review. Six unique invoices seed each vendor. The mean absolute distance to three closest earlier accepted amounts must exceed the larger of $5 and half the upper median to trigger review. Flagged rows stay out of training. This heuristic can miss early errors and flag legitimate changes. No accuracy claims. Review state lives in memory until reload or another analysis. Export amounts c are cents. Flagged value is not a loss estimate.
