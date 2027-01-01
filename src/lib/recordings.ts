import type { Composition, Recording } from '@/data/types';

/** Where a recording plays: the site's own player, or SoundCloud's. */
export type RecordingSource = 'file' | 'soundcloud';

export type SourcedRecording = Recording & { source: RecordingSource };

const SOUNDCLOUD_HOSTS = new Set([
  'soundcloud.com',
  'www.soundcloud.com',
  'm.soundcloud.com',
  'on.soundcloud.com',
]);

/** Matches the exact host, so a file whose name mentions SoundCloud stays a file. */
export function getRecordingSource(url: string): RecordingSource {
  try {
    const { hostname } = new URL(url, 'https://local.invalid');
    return SOUNDCLOUD_HOSTS.has(hostname) ? 'soundcloud' : 'file';
  } catch {
    return 'file';
  }
}

/**
 * A work's recordings in their stored order. Files listed only in the older
 * `audio_urls` field follow, without credits.
 */
export function getRecordings(
  { recordings = [], audio_urls = [] }: Pick<Composition, 'recordings' | 'audio_urls'>,
): SourcedRecording[] {
  const listed = new Set(recordings.map(({ url }) => url));
  const uncredited = [...new Set(audio_urls)]
    .filter((url) => url.trim() && !listed.has(url))
    .map((url): Recording => ({ id: url, url }));

  return [...recordings, ...uncredited].map((recording) => ({
    ...recording,
    source: getRecordingSource(recording.url),
  }));
}
