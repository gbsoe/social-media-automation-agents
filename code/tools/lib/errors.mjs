// What a platform's error means, and what to do about it (section 5 of guide-meta.md and guide-youtube.md).
import { NoAnswer } from './http.mjs';

/**
 * action:
 *  'platform'  nothing more on this platform in this run, a person must fix the connection
 *  'pause'     nothing more on this platform for 24 hours
 *  'wait'      try again on the next run
 *  'hold'      a person must look at this post
 *  'stop'      stop everything (STOP.txt)
 *  'again'     try again on the next run, three times at most
 */
export class PlatformError extends Error {
  constructor(platform, text, action, code = '') { super(text); Object.assign(this, { platform, action, code }); }
}

export function metaError(platform, answer) {
  const e = answer.json?.error ?? {}; const code = Number(e.code); const sub = Number(e.error_subcode);
  const words = String(e.error_user_msg || e.message || `answer ${answer.status}`).slice(0, 400);
  const say = (text, action) => new PlatformError(platform, `${text} (${platform}, error ${code || answer.status}${sub ? `, ${sub}` : ''}: ${words})`, action, String(code || answer.status));
  if (code === 190) {
    return say(platform === 'threads' ? 'Threads has signed out: its key has ended. The account owner makes a new one (guide-meta.md, section 2)'
      : 'Facebook and Instagram have signed out: the Meta key has ended. The account owner makes a new one (guide-meta.md, section 1)', 'platform');
  }
  if (code >= 200 && code <= 299 || code === 10) return say('A permission is missing. The account owner adds it, and then makes a new key', 'platform');
  if (code === 368) return say('Meta sees this as abusive or not allowed', 'stop');
  if ([4, 17, 32, 613].includes(code) || (code >= 80_000 && code <= 80_014) || answer.status === 429) return say('Too many calls. It tries again on the next run', 'wait');
  if (code === 100 && sub === 33) return say('This may be Meta\'s own problem. Do not change the files. Look at Meta\'s status page', 'hold');
  if (JSON.stringify(e).includes('LINK_LIMIT_EXCEEDED')) return say('The text has more than 5 links', 'hold');
  if ([100, 324, 6000].includes(code) || (code >= 1_363_000 && code <= 1_363_999)) return say('Something is wrong with the text, picture or video', 'hold');
  if (answer.status >= 500 || [1, 2].includes(code) || e.is_transient) return say('Meta has a problem at the moment', 'again');
  return say('Meta refused this', 'hold');
}

export function googleError(answer, platform = 'youtube') {
  const e = answer.json?.error; const reason = String(typeof e === 'string' ? e : e?.errors?.[0]?.reason ?? e?.status ?? '');
  const words = String((typeof e === 'string' ? answer.json.error_description : e?.message) ?? `answer ${answer.status}`).slice(0, 300);
  const say = (text, action) => new PlatformError(platform, `${text} (${platform}, ${reason || answer.status}: ${words})`, action, reason);
  if (platform === 'analytics') return say('Google Analytics refused this. Check that the key file is there, and that its address is still a Viewer in Analytics (guide-google.md, section 4)', 'platform');
  if (['invalid_grant', 'invalid_client', 'unauthorized_client', 'authError', 'UNAUTHENTICATED'].includes(reason) || answer.status === 401) return say('YouTube has signed out. The channel\'s owner says "YouTube sign-in" in the chat, and signs in on the page that opens', 'platform');
  if (['quotaExceeded', 'dailyLimitExceeded'].includes(reason)) return say('YouTube\'s limit for today is used up', 'pause');
  if (reason === 'uploadLimitExceeded') return say('The channel has uploaded too much today', 'pause');
  if (reason === 'youtubeSignupRequired') return say('This Google account has no YouTube channel. Check which account was used to sign in', 'platform');
  if (['rateLimitExceeded', 'userRateLimitExceeded'].includes(reason) || answer.status === 429) return say('Too many calls. It tries again on the next run', 'wait');
  if (['insufficientPermissions', 'forbidden', 'accessNotConfigured', 'PERMISSION_DENIED'].includes(reason)) return say('YouTube does not allow this for the account or project', 'platform');
  if (answer.status >= 500) return say('YouTube has a problem at the moment', 'again');
  return say('YouTube refused this', 'hold');
}

/** Any error at all, as { text, action }. */
export function meaning(e) {
  if (e instanceof PlatformError) return { text: e.message, action: e.action };
  return { text: e?.message ?? String(e), action: 'again', noAnswer: e instanceof NoAnswer };
}

/** Thrown when a platform is still working on a file. The next run goes on from here. */
export class StillBusy extends Error { constructor(saved) { super('The platform is still working on the file'); this.saved = saved; } }
