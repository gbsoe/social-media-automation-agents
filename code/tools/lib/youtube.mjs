// YouTube, through Google's official API. A video is uploaded as private first, and made public at its time.
import { addSecret, needEnv, sleep } from './base.mjs';
import { config } from './config.mjs';
import { PlatformError, googleError } from './errors.mjs';
import { NoAnswer, request } from './http.mjs';

const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3';
let key = null;

export const useKey = (k) => { addSecret(k); key = k; };
async function auth() {
  if (!key) {
    const a = await request('https://oauth2.googleapis.com/token', { method: 'POST', form: { client_id: needEnv('YT_CLIENT_ID'), client_secret: needEnv('YT_CLIENT_SECRET'), refresh_token: needEnv('YT_REFRESH_TOKEN'), grant_type: 'refresh_token' } });
    if (!a.ok || !a.json?.access_token) throw googleError(a);
    useKey(a.json.access_token);
  }
  return { authorization: `Bearer ${key}` };
}

export async function google(address, options = {}) {
  const a = await request(address, { ...options, headers: { ...options.headers, ...(await auth()) } });
  if (!a.ok) throw googleError(a);
  return a.json ?? {};
}

export async function channel() {
  const c = (await google(`${API}/channels?part=snippet,contentDetails&mine=true`)).items?.[0];
  if (!c) throw new PlatformError('youtube', 'This Google account has no YouTube channel. Check which account was used to sign in', 'platform');
  return { id: c.id, name: c.snippet?.title, uploads: c.contentDetails?.relatedPlaylists?.uploads };
}

/** Compares the channel with YOUTUBE_CHANNEL: its id (UC...), or its name. */
export async function youtubeIdentity() {
  return { found: (await channel()).id, wanted: config().get('YOUTUBE_CHANNEL'), setting: 'YOUTUBE_CHANNEL' };
}

const status = (post, privacy) => ({
  privacyStatus: privacy, selfDeclaredMadeForKids: post.meta.made_for_kids, containsSyntheticMedia: post.meta.is_ai_generated,
  license: 'youtube', embeddable: true, publicStatsViewable: true,
});

/** Uploads a video as private. Goes on after a break in the connection, but never starts a second upload. */
export async function upload(post) {
  const { data } = post.media[0]; const total = data.length;
  const begun = await request(`${UPLOAD}/videos?uploadType=resumable&part=snippet,status`, {
    method: 'POST', headers: { ...(await auth()), 'x-upload-content-length': String(total), 'x-upload-content-type': 'video/mp4' },
    json: { snippet: { title: post.meta.title.trim(), description: post.caption, tags: post.meta.tags, categoryId: String(post.meta.category_id ?? '22') }, status: status(post, 'private') },
  });
  const address = begun.headers.get('location');
  if (!begun.ok || !address) throw googleError(begun);
  if (!/(^|\.)googleapis\.com$/.test(new URL(address).hostname)) throw new PlatformError('youtube', 'Google gave an unknown upload address', 'hold');
  const put = async (headers, body, timeout) => { try { return await request(address, { method: 'PUT', body, timeout, headers: { ...(await auth()), ...headers } }); } catch (e) { if (e instanceof NoAnswer) return null; throw e; } };
  let from = 0;
  for (let i = 0; i < 6; i++) {
    let a = await put({ 'content-type': 'video/mp4', ...(from ? { 'content-range': `bytes ${from}-${total - 1}/${total}` } : {}) }, data.subarray(from), 60 * 60_000);
    if (a?.ok && a.json?.id) return a.json.id;
    if (a && a.status < 500 && a.status !== 308) throw googleError(a);
    await sleep(2 ** i * 1000);
    a = await put({ 'content-range': `bytes */${total}` }); // How much has arrived? The answer can also be the finished video.
    if (a?.ok && a.json?.id) return a.json.id;
    if (a?.status === 308) from = Number(/bytes=0-(\d+)/.exec(a.headers.get('range') ?? '')?.[1] ?? -1) + 1;
    else if (a?.status === 404) break;
  }
  throw new PlatformError('youtube', 'The upload was cut off', 'hold');
}

/** Is a video with this title among the newest uploads? Only for the message to the person. */
export async function newestWithTitle(title) {
  const list = (await google(`${API}/playlistItems?part=snippet&maxResults=10&playlistId=${encodeURIComponent((await channel()).uploads)}`)).items ?? [];
  return list.find((v) => v.snippet?.title === title.trim())?.snippet?.resourceId?.videoId;
}

export async function videoState(video) {
  const v = (await google(`${API}/videos?part=status,processingDetails&id=${encodeURIComponent(video)}`)).items?.[0];
  if (!v) return { gone: true };
  return { privacy: v.status?.privacyStatus, upload: v.status?.uploadStatus, why: v.status?.rejectionReason ?? v.status?.failureReason ?? '', processing: v.processingDetails?.processingStatus };
}

export async function setThumbnail(video, thumb) {
  await google(`${UPLOAD}/thumbnails/set?videoId=${encodeURIComponent(video)}`, { method: 'POST', body: thumb.data, headers: { 'content-type': /\.png$/i.test(thumb.name) ? 'image/png' : 'image/jpeg' }, timeout: 5 * 60_000 });
}

/** Makes the video public. All status fields go along, because a field that is left out can fall back to its standard. */
export async function makePublic(post, video) {
  await google(`${API}/videos?part=status`, { method: 'PUT', json: { id: video, status: status(post, 'public') } });
}

export const watchAddress = (post, video) => (post.row.format === 'short' ? `https://www.youtube.com/shorts/${video}` : `https://www.youtube.com/watch?v=${video}`);
