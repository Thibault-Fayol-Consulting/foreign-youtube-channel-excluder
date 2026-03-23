# Foreign YouTube Channel Excluder

Google Ads Script that automatically detects and excludes YouTube placements from foreign or unwanted TLDs across all Video campaigns.

## What it does

1. Scans all Video campaign placements via GAQL (`detail_placement_view`)
2. Matches placements against a configurable list of patterns (e.g., `.ru`, `.cn`, `.vn`)
3. Excludes matching placements using `newPlacementExclusionBuilder()`
4. Sends an HTML email report with all excluded channels

## Setup

1. Open [Google Ads Scripts](https://ads.google.com/aw/bulk/scripts)
2. Create a new script and paste the contents of `main_en.gs` (or `main_fr.gs`)
3. Edit the `CONFIG` block at the top
4. Run once in test mode, review the logs
5. Set `TEST_MODE: false` and schedule (e.g., daily)

## CONFIG reference

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `TEST_MODE` | boolean | `true` | `true` = log only, `false` = exclude + email |
| `EMAIL` | string | `'contact@domain.com'` | Alert recipient email |
| `EXCLUDE_PATTERNS` | array | `['.ru', '.cn', '.vn', '.th', '.kr', '.in']` | Strings to match against placement URLs |
| `CAMPAIGN_NAME_CONTAINS` | string | `''` | Filter campaigns by name (empty = all Video) |
| `DATE_RANGE` | string | `'LAST_30_DAYS'` | GAQL date range for placement data |

## How it works

- Uses `AdsApp.search()` with GAQL to query `detail_placement_view`
- Matches placement URL + display name against each pattern in `EXCLUDE_PATTERNS`
- Groups detections by campaign for efficient exclusion via `campaign.display().newPlacementExclusionBuilder()`
- Sends an HTML email with campaign name, placement, impressions, cost, and matched pattern

## Requirements

- Google Ads account with Video campaigns
- Google Ads Scripts access
- No external API keys required

## License

MIT - Thibault Fayol Consulting
