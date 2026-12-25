export enum EntityType {
  Song = 'song',
  Album = 'album',
  Artist = 'artist',
}

/** IDs of the exact catalogue record a search result came from. */
export interface CatalogRef {
  itunesId?: number;
  deezerId?: number;
}

export interface SearchResult {
  id: string;
  type: EntityType;
  title: string;
  subtitle: string; // Artist name or descriptor
  context?: string; // e.g. "Album · 2023"
  imageUrl?: string;
  themeColor?: string;
  catalog?: CatalogRef;
}

export interface ListenLinks {
  spotify: string;
  appleMusic: string;
  youtubeMusic: string;
  deezer: string;
  /** True when the link points at the exact catalogue item, not a search page. */
  exactApple: boolean;
  exactDeezer: boolean;
}

/** Facts read from Apple/Deezer catalogues — treated as ground truth. */
export interface CatalogFacts {
  matched: boolean;
  title: string;
  artist: string;
  imageUrl?: string;
  artistImageUrl?: string;
  previewUrl?: string;
  releaseDate?: string;
  year?: string;
  length?: string;
  album?: string;
  label?: string;
  genre?: string;
  bpm?: number;
  isrc?: string;
  trackNumber?: number;
  trackCount?: number;
  tracklist?: Array<{ title: string; length: string }>;
  fans?: number;
  albumCount?: number;
  topTracks?: Array<{ title: string; album: string; imageUrl?: string }>;
  links: ListenLinks;
}

export interface LyricsSegment {
  section: string; // e.g. "Verse 1", "Chorus"
  text: string;    // A short excerpt (one or two lines) from this section
  analysis: string; // Detailed interpretation
}

export interface Source {
  title: string;
  url: string;
}

/** Common metadata attached to every generated story. */
export interface StoryMeta {
  themeColor?: string;
  imageUrl?: string;
  previewUrl?: string;
  links?: ListenLinks;
  sources?: Source[];
  generatedBy?: string; // e.g. "OpenAI · gpt-6.2-sol"
  verified?: boolean;   // matched against a real catalogue record
}

export interface SongData extends StoryMeta {
  title: string;
  artist: string;
  year: string;
  genre: string;
  quickFacts?: {
    releaseDate: string;
    writers: string;
    producers: string;
    length: string;
    album: string;
    label: string;
    bpm?: string;
  };
  hook: string;
  backstory: string;
  meaningAndThemes: string;
  lyricsMoments?: Array<{ line: string; explanation: string }>;
  recordingNotes: string;
  artistCommentary: string;
  artistCommentarySource?: string;
  culturalImpact: string;
  versions?: Array<{ artist: string; year: string; type: string }>;
  trivia?: Array<string>;
  relatedSongs?: Array<{ title: string; artist: string }>;
  mood: string;
  fullLyricsBreakdown?: Array<LyricsSegment>;
}

export interface AlbumData extends StoryMeta {
  title: string;
  artist: string;
  year: string;
  genre: string;
  snapshot?: {
    releaseDate: string;
    label: string;
    producer: string;
    length: string;
    trackCount?: string;
  };
  artistIntent: string;
  tracklist?: Array<{ track: string; description: string; length?: string }>;
  coverArtStory: string;
  recordingTimeline: string;
  themesAndConcepts: string;
  reception?: {
    then: string;
    now: string;
  };
  tourEra: string;
  collaborators: string;
  culturalImpact: string;
  hiddenDetails: string;
}

export interface ArtistData extends StoryMeta {
  name: string;
  yearsActive: string;
  origin: string;
  genre: string;
  bio: string; // One sentence bio
  earlyLife: string;
  careerJourney?: Array<{ era: string; years?: string; description: string }>;
  musicalStyle: string;
  discographyHighlights?: Array<{ title: string; year: string; type: 'album' | 'song' }>;
  awards: string;
  collaborations: string;
  liveMoments: string;
  quotes?: Array<string>;
  trivia?: Array<string>;
  relatedArtists?: Array<string>;
  socials?: {
    instagram?: string;
    twitter?: string;
    youtube?: string;
    tiktok?: string;
    website?: string;
  };
  visualStyle: string;
  fans?: number;
  topTracks?: Array<{ title: string; album: string; imageUrl?: string }>;
}

export type ViewState = 'search' | 'loading' | 'song' | 'album' | 'artist';
