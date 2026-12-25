#!/usr/bin/env node
// Makes a voice-over, a piece of music or a sound effect.
//   node tools/ai_sound.mjs voice --text-file content/2027-03-01/voice.txt --out content/2027-03-01/voice
//   node tools/ai_sound.mjs music --text "Calm acoustic guitar" --out content/2027-03-01/music [--long]
//   node tools/ai_sound.mjs effect --text "A door bell" --seconds 2 --out content/2027-03-01/bell
import { main, needEnv, say, stopped } from './lib/base.mjs';
import { gemini, readOptions, save } from './lib/ai.mjs';
import { config } from './lib/config.mjs';
import { request } from './lib/http.mjs';
import { correct, reserve } from './lib/spend.mjs';

// Read on 25 December 2026: https://ai.google.dev/gemini-api/docs/pricing. The voice price counts from 1 January 2027.
const LYRIA = { short: ['lyria-3-clip-preview', 0.04], long: ['lyria-3.5', 0.08] };
const SPEECH = { model: 'gemini-3.8-flash-tts', usdForSecond: (18 / 1e6) * 25, usdForLetter: 1 / 1e6 };

async function elevenLabs(path, json, what) {
  // A fixed plan pays for this, so it costs nothing extra here. The line keeps the list complete.
  reserve(`${what} (inside the ElevenLabs plan)`, 0);
  const a = await request(`https://api.elevenlabs.io/v1/${path}`, { method: 'POST', headers: { 'xi-api-key': needEnv('ELEVENLABS_API_KEY') }, json, timeout: 10 * 60_000, maxBytes: 200_000_000 });
  if (!a.ok) { const d = a.json?.detail; throw new Error(`ElevenLabs refused it (${a.status}): ${String(d?.message ?? (typeof d === 'string' ? d : '')).slice(0, 300)}`); }
  if (!/^audio\//.test(a.headers.get('content-type') ?? '')) throw new Error('ElevenLabs gave no sound file');
  return { data: a.data, ending: 'mp3' };
}
const sound = (part) => ({ data: Buffer.from(part.data ?? '', 'base64') });

await main(async () => {
  if (stopped()) { say('STOP.txt is there. No sound was made.'); return 0; }
  const kind = process.argv.splice(2, 1)[0]; const c = config();
  if (!['voice', 'music', 'effect'].includes(kind)) throw new Error('Use: node tools/ai_sound.mjs voice | music | effect  --text "..." --out content/...');
  const o = readOptions({ long: { type: 'boolean', default: false }, seconds: { type: 'string', default: '5' } });
  const what = `${kind} ${o.out}`; const base = o.target.replace(/\.(mp3|wav)$/i, ''); let made;
  if (kind === 'voice') {
    const via = c.get('VOICE_VIA');
    if (via === 'elevenlabs') {
      const voice = c.get('ELEVENLABS_VOICE_ID');
      if (!/^[A-Za-z0-9]{10,40}$/.test(voice)) throw new Error('ELEVENLABS_VOICE_ID in config.md is missing. Choose one of the ready-made voices on their website');
      made = await elevenLabs(`text-to-speech/${voice}?output_format=mp3_44100_128`, { text: o.text, model_id: 'eleven_multilingual_v2' }, what);
    } else if (via === 'gemini') {
      needEnv('GEMINI_API_KEY');
      const most = o.text.length * SPEECH.usdForLetter + Math.max(10, o.text.length / 6) * SPEECH.usdForSecond; // a slow reader says 6 letters a second
      reserve(what, most);
      made = { ...sound(await gemini({ model: SPEECH.model, input: [{ type: 'user_input', content: [{ type: 'text', text: o.text }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: c.get('GEMINI_VOICE') || 'Kore' }] } }, 'audio')), ending: 'wav' };
      correct(what, most, o.text.length * SPEECH.usdForLetter + (made.data.length / 48_000) * SPEECH.usdForSecond);
    } else throw new Error('VOICE_VIA in config.md is not elevenlabs or gemini, so no voice is made');
  } else if (kind === 'music') {
    const via = c.get('MUSIC_VIA');
    if (via === 'lyria') { needEnv('GEMINI_API_KEY'); const [model, usd] = o.long ? LYRIA.long : LYRIA.short; reserve(what, usd); made = { ...sound(await gemini({ model, input: `${o.text}. Instrumental only, no vocals.` }, 'audio')), ending: 'mp3' }; } else if (via === 'elevenlabs') made = await elevenLabs('music', { prompt: o.text, music_length_ms: o.long ? 120_000 : 30_000, force_instrumental: true, model_id: 'music_v2' }, what);
    else if (via === 'free') { say('MUSIC_VIA is free. Choose a CC0 or CC BY track by hand, save it in content/, and write its source in the caption if it is CC BY.'); return 1; } else throw new Error('MUSIC_VIA in config.md is not lyria or elevenlabs, so no music is made');
  } else {
    if (c.get('SFX_VIA') !== 'elevenlabs') throw new Error('SFX_VIA in config.md is not elevenlabs, so no sound effect is made');
    const seconds = Number(o.seconds); if (!(seconds >= 0.5 && seconds <= 30)) throw new Error('--seconds must be 0.5 to 30');
    made = await elevenLabs('sound-generation', { text: o.text, duration_seconds: seconds, model_id: 'eleven_text_to_sound_v3' }, what);
  }
  if (!(made.data.length > 500)) throw new Error('The sound file is empty');
  say(`Saved ${save(`${base}.${made.ending}`, made.data)}. ${kind === 'voice' ? 'A person who speaks the language must listen to it before approval.' : ''}`.trim());
  return 0;
});
