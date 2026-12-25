// The names of the numbers in reports/results.tsv and reports/numbers-by-hand.tsv.
export const RESULTS = ['reach', 'views', 'likes', 'comments', 'shares', 'reposts', 'saves', 'link_clicks', 'profile_visits', 'watched_percent'];
export const RESULTS_HEAD = ['post', 'platform', 'read_at', ...RESULTS].join('\t');
export const BY_HAND_HEAD = ['post', 'number', 'value', 'said_by'].join('\t');
