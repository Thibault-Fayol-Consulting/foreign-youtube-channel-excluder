/**
 * ==========================================================================
 * Foreign YouTube Channel Excluder — Google Ads Script
 * ==========================================================================
 * Detects and excludes YouTube placements from foreign/unwanted TLDs or
 * channel name patterns across all Video campaigns.
 *
 * Author:  Thibault Fayol — Consultant SEA
 * Website: https://thibaultfayol.com
 * License: MIT — Thibault Fayol Consulting
 * ==========================================================================
 */

var CONFIG = {
  // --- General -----------------------------------------------------------
  TEST_MODE: true,              // true = log only, false = exclude + email
  EMAIL: 'contact@domain.com',  // Alert recipient

  // --- Exclusion patterns ------------------------------------------------
  // Placements matching ANY of these strings will be excluded
  EXCLUDE_PATTERNS: [
    '.ru',
    '.cn',
    '.vn',
    '.th',
    '.kr',
    '.in'
  ],

  // --- Filters -----------------------------------------------------------
  CAMPAIGN_NAME_CONTAINS: '',   // Leave empty to scan all Video campaigns
  DATE_RANGE: 'LAST_30_DAYS'
};

// =========================================================================
function main() {
  try {
    var tz = AdsApp.currentAccount().getTimeZone();
    var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var accountName = AdsApp.currentAccount().getName();

    Logger.log('=== Foreign YouTube Channel Excluder ===');
    Logger.log('Account: ' + accountName);
    Logger.log('Date: ' + today);
    Logger.log('Test mode: ' + CONFIG.TEST_MODE);
    Logger.log('Patterns: ' + CONFIG.EXCLUDE_PATTERNS.join(', '));

    // --- 1. Query placements via GAQL ------------------------------------
    var query =
      'SELECT campaign.id, campaign.name, ' +
      'detail_placement_view.display_name, detail_placement_view.placement, ' +
      'detail_placement_view.placement_type, metrics.impressions, metrics.cost_micros ' +
      'FROM detail_placement_view ' +
      'WHERE campaign.advertising_channel_type = "VIDEO" ' +
      'AND segments.date DURING ' + CONFIG.DATE_RANGE;

    var rows = AdsApp.search(query);
    var detected = [];

    while (rows.hasNext()) {
      var row = rows.next();
      var placement = row.detailPlacementView.placement || '';
      var displayName = row.detailPlacementView.displayName || '';
      var campaignName = row.campaign.name;
      var campaignId = row.campaign.id;
      var impressions = row.metrics.impressions;
      var costMicros = row.metrics.costMicros || 0;

      var matchedPattern = matchesExcludePattern_(placement, displayName);
      if (matchedPattern) {
        detected.push({
          campaignId: campaignId,
          campaignName: campaignName,
          placement: placement,
          displayName: displayName,
          impressions: impressions,
          cost: (costMicros / 1000000).toFixed(2),
          matchedPattern: matchedPattern
        });
      }
    }

    Logger.log('Detected ' + detected.length + ' foreign placement(s).');

    if (detected.length === 0) {
      Logger.log('No foreign placements found. Done.');
      return;
    }

    // --- 2. Exclude placements -------------------------------------------
    var excludedCount = 0;
    var errorCount = 0;

    if (!CONFIG.TEST_MODE) {
      // Group by campaign for efficient exclusion
      var byCampaign = {};
      detected.forEach(function(d) {
        if (!byCampaign[d.campaignId]) byCampaign[d.campaignId] = [];
        byCampaign[d.campaignId].push(d);
      });

      var campaignIds = Object.keys(byCampaign);
      for (var c = 0; c < campaignIds.length; c++) {
        var cId = campaignIds[c];
        var campaignIterator = AdsApp.videoCampaigns()
          .withIds([cId])
          .get();

        if (!campaignIterator.hasNext()) continue;
        var campaign = campaignIterator.next();

        var placements = byCampaign[cId];
        for (var p = 0; p < placements.length; p++) {
          try {
            campaign.display()
              .newPlacementExclusionBuilder()
              .withUrl(placements[p].placement)
              .build();
            excludedCount++;
            Logger.log('EXCLUDED: ' + placements[p].placement +
              ' from campaign "' + placements[p].campaignName + '"');
          } catch (e) {
            errorCount++;
            Logger.log('ERROR excluding ' + placements[p].placement + ': ' + e.message);
          }
        }
      }
    } else {
      Logger.log('[TEST MODE] Would exclude ' + detected.length + ' placement(s).');
    }

    // --- 3. Email report -------------------------------------------------
    if (!CONFIG.TEST_MODE && detected.length > 0) {
      sendReport_(accountName, today, detected, excludedCount, errorCount);
    }

    Logger.log('=== Done. Excluded: ' + excludedCount +
      ', Errors: ' + errorCount + ' ===');

  } catch (e) {
    Logger.log('FATAL ERROR: ' + e.message);
    if (!CONFIG.TEST_MODE) {
      MailApp.sendEmail(
        CONFIG.EMAIL,
        'ERROR — Foreign YouTube Excluder — ' + AdsApp.currentAccount().getName(),
        'Script failed with error:\n' + e.message + '\n\nStack:\n' + e.stack
      );
    }
  }
}

// =========================================================================
// Helpers
// =========================================================================

/**
 * Checks if a placement or display name matches any exclude pattern.
 * Returns the matched pattern string or null.
 */
function matchesExcludePattern_(placement, displayName) {
  var combined = (placement + ' ' + displayName).toLowerCase();
  for (var i = 0; i < CONFIG.EXCLUDE_PATTERNS.length; i++) {
    if (combined.indexOf(CONFIG.EXCLUDE_PATTERNS[i].toLowerCase()) !== -1) {
      return CONFIG.EXCLUDE_PATTERNS[i];
    }
  }
  return null;
}

/**
 * Sends an HTML email report of excluded placements.
 */
function sendReport_(accountName, date, detected, excludedCount, errorCount) {
  var rows = detected.map(function(d) {
    return '<tr>' +
      '<td>' + d.campaignName + '</td>' +
      '<td>' + d.placement + '</td>' +
      '<td>' + d.displayName + '</td>' +
      '<td>' + d.impressions + '</td>' +
      '<td>' + d.cost + '</td>' +
      '<td>' + d.matchedPattern + '</td>' +
      '</tr>';
  }).join('\n');

  var html =
    '<h2>Foreign YouTube Channel Excluder — Report</h2>' +
    '<p><b>Account:</b> ' + accountName + '<br>' +
    '<b>Date:</b> ' + date + '<br>' +
    '<b>Excluded:</b> ' + excludedCount + ' | <b>Errors:</b> ' + errorCount + '</p>' +
    '<table border="1" cellpadding="4" cellspacing="0" style="border-collapse:collapse">' +
    '<tr style="background:#f2f2f2">' +
    '<th>Campaign</th><th>Placement</th><th>Display Name</th>' +
    '<th>Impressions</th><th>Cost</th><th>Matched Pattern</th></tr>' +
    rows + '</table>';

  MailApp.sendEmail({
    to: CONFIG.EMAIL,
    subject: 'Foreign YouTube Excluder — ' + excludedCount + ' excluded — ' + accountName,
    htmlBody: html
  });
}
