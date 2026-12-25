import React, { useEffect, useState } from "react";
import Layout from "./components/Layout";
import Loading, { type LoadingSubject } from "./components/Loading";
import SongView from "./components/SongView";
import ArtistView from "./components/ArtistView";
import AlbumView from "./components/AlbumView";
import IntroView from "./components/IntroView";
import SearchView from "./components/SearchView";
import { ApiError, getAlbumStory, getArtistStory, getSongStory, searchMusic } from "./services/api";
import { AlbumData, ArtistData, EntityType, SearchResult, SongData, ViewState } from "./types";

const RECENT_KEY = "songstory_recent_searches";

const App = () => {
  const [showIntro, setShowIntro] = useState(true);
  const [query, setQuery] = useState("");
  const [viewState, setViewState] = useState<ViewState>("search");
  const [loadingMode, setLoadingMode] = useState<"search" | "story">("search");
  const [loadingSubject, setLoadingSubject] = useState<LoadingSubject | undefined>();
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [currentData, setCurrentData] = useState<SongData | ArtistData | AlbumData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch (e) {
      console.error("Failed to parse recent searches", e);
    }
  }, []);

  // Each new screen starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [viewState]);

  const addToRecentSearches = (term: string) => {
    const t = term.trim();
    if (!t) return;
    setRecentSearches((prev) => {
      const next = [t, ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  };

  const message = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

  const performSearch = async (term: string) => {
    if (!term.trim()) return;
    setQuery(term);
    addToRecentSearches(term);
    setLoadingMode("search");
    setLoadingSubject({ title: term, type: "Searching" });
    setViewState("loading");
    setError(null);

    try {
      const results = await searchMusic(term);
      setSearchResults(results);
      if (!results.length) setError("We couldn't find any music matching that. Try a different spelling or add the artist's name.");
    } catch (err) {
      console.error(err);
      setError(message(err, "Search failed. Please try again."));
    } finally {
      setViewState("search");
    }
  };

  const handleEnterApp = (term?: string) => {
    setShowIntro(false);
    if (term) performSearch(term);
  };

  const handleSelectResult = async (result: SearchResult) => {
    setLoadingMode("story");
    setLoadingSubject({ title: result.title, subtitle: result.type === EntityType.Artist ? undefined : result.subtitle, imageUrl: result.imageUrl, type: result.type });
    setViewState("loading");
    setError(null);

    try {
      const data =
        result.type === EntityType.Song
          ? await getSongStory(result.title, result.subtitle, result.catalog)
          : result.type === EntityType.Album
            ? await getAlbumStory(result.title, result.subtitle, result.catalog)
            : await getArtistStory(result.title, result.catalog);
      setCurrentData(data);
      setViewState(result.type as ViewState);
    } catch (err) {
      console.error(err);
      setError(message(err, "We couldn't build that story right now. Please try again."));
      setViewState("search");
    }
  };

  const resetSearch = () => {
    setQuery("");
    setSearchResults([]);
    setError(null);
    setViewState("search");
    setCurrentData(null);
  };

  const backToResults = () => {
    setCurrentData(null);
    setViewState("search");
  };

  const handleArtistClick = (artistName: string) => performSearch(artistName);
  const handleSongClick = (title: string, artist: string) => performSearch(`${title} ${artist}`);

  const renderContent = () => {
    if (viewState === "loading") return <Loading subject={loadingSubject} mode={loadingMode} key={loadingSubject?.title} />;

    if (viewState === "song" && currentData)
      return <SongView data={currentData as SongData} onBack={backToResults} onArtistClick={handleArtistClick} onSongClick={handleSongClick} />;

    if (viewState === "artist" && currentData)
      return <ArtistView data={currentData as ArtistData} onBack={backToResults} onSongClick={handleSongClick} />;

    if (viewState === "album" && currentData)
      return <AlbumView data={currentData as AlbumData} onBack={backToResults} onArtistClick={handleArtistClick} onSongClick={handleSongClick} />;

    return (
      <SearchView
        query={query}
        setQuery={setQuery}
        onSearch={performSearch}
        onReset={resetSearch}
        results={searchResults}
        onSelectResult={handleSelectResult}
        recentSearches={recentSearches}
        error={error}
      />
    );
  };

  if (showIntro) return <IntroView onEnter={handleEnterApp} />;

  const artwork = viewState === "loading" ? loadingSubject?.imageUrl : currentData?.imageUrl;
  return <Layout artworkUrl={artwork}>{renderContent()}</Layout>;
};

export default App;
