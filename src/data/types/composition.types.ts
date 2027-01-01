/** One recording of a work, with its own credits. */
export interface Recording {
  id: string;
  /** A hosted audio file or a SoundCloud track; see src/lib/recordings.ts. */
  url: string;
  /** A movement or version, when the work's title is not enough. */
  title?: string | null;
  performers?: string | null;
  location?: string | null;
  date?: string | null;
  /** Recording engineer, broadcaster, or label. */
  credit?: string | null;
  duration_seconds?: number | null;
}

export interface Composition {
  id: string;
  slug: string;
  title: string;
  year: string;
  instruments: string;
  duration?: string | null;
  description?: string | null;
  program_notes?: string | null;
  score_url?: string | null;
  audio_urls?: string[];
  recordings?: Recording[];
  video_url?: string | null;
  tags?: string[];
  featured?: boolean;
  status: 'draft' | 'published';
  premiere?: {
    date?: string;
    location?: string;
    performers?: string;
  } | null;
  related_texts?: string[];
  created_at: string;
  updated_at: string;
}

export interface CompositionMetadata {
  total: number;
  years: number[];
  instruments: string[];
  tags: string[];
}
