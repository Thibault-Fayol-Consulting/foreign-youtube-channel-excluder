/**
 * --------------------------------------------------------------------------
 * foreign-youtube-channel-excluder - Google Ads Script for SMBs
 * --------------------------------------------------------------------------
 * Author: Thibault Fayol - Consultant SEA PME
 * Website: https://thibaultfayol.com
 * License: MIT
 * --------------------------------------------------------------------------
 */
var CONFIG = { TEST_MODE: true, EXCLUDE_WORD: ".ru" };
function main() {
    Logger.log("Scanning Video campaigns for foreign channels...");
    var report = AdsApp.report("SELECT campaign.name, detail_placement_view.placement FROM detail_placement_view WHERE detail_placement_view.placement LIKE '%" + CONFIG.EXCLUDE_WORD + "%'");
    var rows = report.rows();
    while(rows.hasNext()) { Logger.log("Found foreign TLD placement: " + rows.next()["detail_placement_view.placement"]); }
}
