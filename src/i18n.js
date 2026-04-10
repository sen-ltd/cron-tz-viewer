// UI string resources for Japanese and English.

export const MESSAGES = {
  ja: {
    title: 'Cron TZ Viewer',
    subtitle: 'cron 式の次回実行時刻をタイムゾーン横断で比較',
    cronLabel: 'cron 式',
    sourceTzLabel: 'ソース TZ（cron はこの TZ で評価されます）',
    langLabel: '言語',
    share: '共有リンクをコピー',
    shared: 'コピーしました',
    explanationHeading: 'フィールド解説',
    nextRunsHeading: '次回 10 実行',
    indexCol: '#',
    noMatches: '条件に合致する実行時刻が見つかりません',
    errorPrefix: 'エラー',
    footer: 'SEN 合同会社',
  },
  en: {
    title: 'Cron TZ Viewer',
    subtitle: 'Compare the next cron runs across timezones',
    cronLabel: 'cron expression',
    sourceTzLabel: 'Source TZ (cron is evaluated in this zone)',
    langLabel: 'Language',
    share: 'Copy share link',
    shared: 'Copied',
    explanationHeading: 'Field breakdown',
    nextRunsHeading: 'Next 10 runs',
    indexCol: '#',
    noMatches: 'No matching executions found within the search window',
    errorPrefix: 'Error',
    footer: 'SEN LLC',
  },
};

export const DISPLAY_TZS = [
  { id: 'UTC', label: 'UTC', iana: 'UTC' },
  { id: 'JST', label: 'JST (Tokyo)', iana: 'Asia/Tokyo' },
  { id: 'PST', label: 'PST/PDT (Los Angeles)', iana: 'America/Los_Angeles' },
  { id: 'EST', label: 'EST/EDT (New York)', iana: 'America/New_York' },
  { id: 'CET', label: 'CET/CEST (Berlin)', iana: 'Europe/Berlin' },
];

export function tzById(id) {
  return DISPLAY_TZS.find((z) => z.id === id) ?? DISPLAY_TZS[1];
}
