import { useCallback, useEffect, useState } from 'react';
import { API_URL, MATCH_ID } from './config.js';
import { useMatchSocket } from './hooks/useMatchSocket.js';
import { useMatchReminders } from './hooks/useMatchReminders.js';
import { useNavHistory } from './hooks/useNavHistory.js';
import { Navbar } from './components/Navbar.jsx';
import { MatchCarousel } from './components/MatchCarousel.jsx';
import { HomeDashboard } from './components/HomeDashboard.jsx';
import { LiveScoresHub } from './components/LiveScoresHub.jsx';
import { MatchDetailPage } from './components/match/MatchDetailPage.jsx';
import { UpcomingMatches } from './components/UpcomingMatches.jsx';
import { CompletedMatches } from './components/CompletedMatches.jsx';
import { NewsView } from './components/NewsView.jsx';
import { SeriesView } from './components/SeriesView.jsx';
import { SeriesDetailPage } from './components/SeriesDetailPage.jsx';
import { TeamsView } from './components/TeamsView.jsx';
import { TeamDetailPage } from './components/TeamDetailPage.jsx';
import { VideosView } from './components/VideosView.jsx';
import { RankingsView } from './components/RankingsView.jsx';
import { Footer } from './components/Footer.jsx';
import { PlayerActionMenu } from './components/player/PlayerActionMenu.jsx';
import { PlayerMatchPerformanceModal } from './components/player/PlayerMatchPerformanceModal.jsx';
import { PlayerProfilePage } from './components/player/PlayerProfilePage.jsx';
import { ArticleModal } from './components/ArticleModal.jsx';
import { VideoModal } from './components/VideoModal.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { InfoModal } from './components/InfoModal.jsx';

const FORMAT_FILTER_OPTIONS = ['ALL', 'T20', 'ODI', 'TEST'];

export default function App() {
  const {
    current: navState,
    navigate,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
  } = useNavHistory({
    view: 'home',
    matchId: MATCH_ID,
    matchTab: 'live',
    interactiveMode: 'feed',
    playerId: '',
    seriesId: '',
    seriesTab: 'matches',
    teamSlug: '',
    teamTab: 'home',
    articleId: null,
    teamsGender: 'All',
  });

  const activeSection = navState.view;
  const selectedMatchId = navState.matchId;
  const matchDetailTab = navState.matchTab;
  const selectedProfileId = navState.playerId;
  const selectedSeriesId = navState.seriesId;
  const selectedSeriesTab = navState.seriesTab;
  const selectedTeamSlug = navState.teamSlug;
  const selectedTeamTab = navState.teamTab;
  const teamsGenderFilter = navState.teamsGender;

  const [selectedMatchDetail, setSelectedMatchDetail] = useState(null);
  const [tickerFormat, setTickerFormat] = useState('ALL');
  const [scheduleFormat, setScheduleFormat] = useState('ALL');
  const [resultsFormat, setResultsFormat] = useState('ALL');

  const [matchesList, setMatchesList] = useState([]);
  const [newsData, setNewsData] = useState({ featured: null, articles: [] });
  const [videosList, setVideosList] = useState([]);

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [playerActionTarget, setPlayerActionTarget] = useState(null);
  const [perfModalState, setPerfModalState] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [infoModalTopic, setInfoModalTopic] = useState('');
  const [switchingFormat, setSwitchingFormat] = useState(false);

  function openAuth(mode = 'login') {
    setAuthModalMode(mode === 'signup' ? 'signup' : 'login');
    setAuthModalOpen(true);
  }

  const {
    match,
    balls,
    lastSeq,
    status,
    lastUpdated,
    isLoading,
    isOfflineSnapshot,
    reconnectNow,
    chatMessages,
    hydrateChatMessages,
    leaderboard,
    setLeaderboard,
    lastPredictionEvent,
    wicketAlertsEnabled,
    toggleWicketAlerts,
    wicketToast,
    clearWicketToast,
  } = useMatchSocket(MATCH_ID);

  const { isReminderSet, toggleReminder, toastMessage, clearToast } = useMatchReminders();

  const loadPortalOverview = useCallback(async () => {
    try {
      const [matchesRes, newsRes, videosRes] = await Promise.all([
        fetch(`${API_URL}/api/matches`),
        fetch(`${API_URL}/api/portal/news?limit=10`),
        fetch(`${API_URL}/api/portal/videos?limit=20`),
      ]);
      if (matchesRes.ok) {
        const list = await matchesRes.json();
        if (Array.isArray(list)) {
          const ordered = [
            ...list.filter((m) => m.matchId === 'demo'),
            ...list.filter((m) => m.matchId !== 'demo'),
          ];
          setMatchesList(ordered);
        }
      }
      if (newsRes.ok) {
        const data = await newsRes.json();
        setNewsData({
          featured: data.featured || null,
          articles: Array.isArray(data.articles) ? data.articles : [],
        });
      }
      if (videosRes.ok) {
        const data = await videosRes.json();
        setVideosList(Array.isArray(data.videos) ? data.videos : []);
      }
    } catch {
      // Initial network failure recovers cleanly on retry/tab visit
    }
  }, []);

  useEffect(() => {
    loadPortalOverview();
  }, [loadPortalOverview]);

  async function handleSwitchFormat(format) {
    if (switchingFormat) return;
    setSwitchingFormat(true);
    try {
      await fetch(`${API_URL}/api/matches/demo/format`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format }),
      });
    } finally {
      setSwitchingFormat(false);
    }
  }

  function handleNavigateSection(sec, overrides = {}) {
    navigate((prev) => ({
      ...prev,
      view: sec,
      matchId: sec === 'live' && !overrides.matchId ? 'demo' : overrides.matchId ?? prev.matchId,
      matchTab: sec === 'live' && !overrides.matchTab ? 'live' : overrides.matchTab ?? prev.matchTab,
      interactiveMode: overrides.interactiveMode ?? 'feed',
      playerId: overrides.playerId ?? '',
      seriesId: overrides.seriesId ?? prev.seriesId,
      seriesTab: overrides.seriesTab ?? prev.seriesTab,
      newsCategory:
        overrides.newsCategory ?? (sec === 'news' ? 'all-stories' : prev.newsCategory),
      articleId: null,
      teamsGender:
        overrides.teamsGender ?? (sec === 'teams' ? 'All' : prev.teamsGender),
    }));
  }

  function handleSelectSeries(seriesNameOrSlug, tab = 'matches') {
    if (!seriesNameOrSlug) return;
    const slug = String(seriesNameOrSlug)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    navigate((prev) => ({
      ...prev,
      view: 'series_detail',
      seriesId: slug,
      seriesTab: tab,
      articleId: null,
    }));
  }

  function handleSelectTeam(teamSlugOrCode, tab = 'home') {
    if (!teamSlugOrCode) return;
    const slug = String(teamSlugOrCode)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    navigate((prev) => ({
      ...prev,
      view: 'team_detail',
      teamSlug: slug,
      teamTab: tab,
      articleId: null,
    }));
  }

  function handleSelectMatch(targetMatch, initialTab = 'live', interactiveMode = 'feed') {
    if (!targetMatch) return;
    setSelectedMatchDetail(targetMatch);
    navigate((prev) => ({
      ...prev,
      view: 'live',
      matchId: targetMatch.matchId,
      matchTab: initialTab,
      interactiveMode,
      playerId: '',
      articleId: null,
      teamsGender: teamsGenderFilter,
    }));
  }

  function handleSelectMatchById(matchId, initialTab = 'live', interactiveMode = 'feed') {
    const found = matchesList.find((m) => m.matchId === matchId);
    if (found) {
      setSelectedMatchDetail(found);
    } else if (matchId !== selectedMatchId) {
      setSelectedMatchDetail(null);
    }
    navigate((prev) => ({
      ...prev,
      view: 'live',
      matchId,
      matchTab: initialTab,
      interactiveMode,
      playerId: '',
      articleId: null,
      teamsGender: teamsGenderFilter,
    }));
  }

  useEffect(() => {
    if (activeSection !== 'live' || selectedMatchId === 'demo') {
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/matches/${encodeURIComponent(selectedMatchId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setSelectedMatchDetail(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeSection, selectedMatchId]);

  // Keep selectedArticle synchronized with navigation history articleId
  useEffect(() => {
    if (!navState.articleId) {
      setSelectedArticle(null);
      return;
    }
    if (selectedArticle?.articleId === navState.articleId) {
      return;
    }
    const allKnown = [
      ...(newsData.featured ? [newsData.featured] : []),
      ...(newsData.articles || []),
    ];
    const matchArticle = allKnown.find((a) => a.articleId === navState.articleId);
    if (matchArticle) {
      setSelectedArticle(matchArticle);
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/portal/news/${encodeURIComponent(navState.articleId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.article) {
          setSelectedArticle(data.article);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [navState.articleId, newsData, selectedArticle]);

  function handleSelectArticle(article) {
    if (!article) return;
    setSelectedArticle(article);
    navigate((prev) => ({
      ...prev,
      articleId: article.articleId,
    }));
  }

  function handleCloseArticle() {
    setSelectedArticle(null);
    if (navState.articleId && canGoBack) {
      goBack();
    } else if (navState.articleId) {
      navigate((prev) => ({ ...prev, articleId: null }));
    }
  }

  function handleQuickAction(actionId) {
    if (actionId === 'ind-men') {
      handleNavigateSection('teams', { teamsGender: 'Men' });
    } else if (actionId === 'ind-women') {
      handleNavigateSection('teams', { teamsGender: 'Women' });
    } else if (actionId === 't20-live') {
      handleSelectMatchById('demo', 'live', 'feed');
    } else if (actionId === 'reminders') {
      handleNavigateSection('schedule');
    } else if (actionId === 'leaderboard') {
      handleSelectMatchById('demo', 'live', 'predictions');
    } else if (actionId === 'ask-ai') {
      handleSelectMatchById('demo', 'live', 'ai');
    } else if (actionId === 'news') {
      handleNavigateSection('news');
    } else if (actionId === 'videos') {
      handleNavigateSection('videos');
    }
  }

  const activeMatchObj =
    selectedMatchId === 'demo'
      ? match
      : selectedMatchDetail || matchesList.find((m) => m.matchId === selectedMatchId) || null;

  function handlePlayerClick(playerName, event, role = '') {
    const rect = event?.currentTarget?.getBoundingClientRect?.() || null;
    setPlayerActionTarget({
      name: playerName,
      role,
      matchId: selectedMatchId,
      rect,
    });
  }

  function handleOpenPlayerProfile(playerIdOrName) {
    navigate((prev) => ({
      ...prev,
      view: 'player',
      playerId: playerIdOrName,
      articleId: null,
    }));
  }

  const showCarousel = activeSection === 'home' || activeSection === 'live';

  return (
    <div className="min-h-screen flex flex-col bg-[#E3E6E3] text-gray-900 overflow-x-hidden">
      <Navbar
        activeSection={activeSection}
        onSelectSection={(sec) => handleNavigateSection(sec)}
        onSelectNewsCategory={(slug) =>
          handleNavigateSection('news', { newsCategory: slug || 'all-stories' })
        }
        onSelectTeam={handleSelectTeam}
        wsStatus={status}
        onReconnect={reconnectNow}
        onOpenAuth={openAuth}
        matches={matchesList.map((m) => (m.matchId === 'demo' && match ? match : m))}
        tickerFormat={tickerFormat}
        onTickerFormatChange={setTickerFormat}
        onSelectMatch={(m) => handleSelectMatch(m, 'live')}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        onGoBack={goBack}
        onGoForward={goForward}
      />

      {showCarousel && (
        <MatchCarousel
          matches={matchesList}
          liveMatch={match}
          onSelectMatch={(m) => handleSelectMatch(m, 'live')}
          onFooterPrimary={(m) => {
            if (m.status === 'completed') {
              const sName = String(m.series || m.title || '').toLowerCase();
              const isTournament =
                m.category === 'League' ||
                m.category === 'Domestic' ||
                sName.includes('tri') ||
                sName.includes('trophy') === false && sName.includes('league');
              handleSelectSeries(
                m.series || m.title,
                isTournament || sName.includes('tri') ? 'points_table' : 'stats'
              );
            } else if (m.status === 'upcoming') {
              handleNavigateSection('schedule');
            } else {
              handleSelectMatch(m, 'live');
            }
          }}
          onFooterAction={(m) => {
            if (m.status === 'upcoming') {
              handleSelectMatch(m, 'info');
            } else {
              handleSelectMatch(m, 'forecast');
            }
          }}
        />
      )}

      <main className="flex-1 pb-12">
        {activeSection === 'home' && (
          <HomeDashboard
            newsData={newsData}
            videos={videosList}
            liveMatch={match}
            liveBalls={balls}
            lastSeq={lastSeq}
            isLoadingBalls={isLoading}
            lastUpdated={lastUpdated}
            isOfflineSnapshot={isOfflineSnapshot}
            wicketAlertsEnabled={wicketAlertsEnabled}
            onToggleWicketAlerts={toggleWicketAlerts}
            chatMessages={chatMessages}
            hydrateChatMessages={hydrateChatMessages}
            leaderboard={leaderboard}
            setLeaderboard={setLeaderboard}
            lastPredictionEvent={lastPredictionEvent}
            onOpenAuth={openAuth}
            onSelectArticle={handleSelectArticle}
            onSelectVideo={setSelectedVideo}
            onOpenLiveCentre={() => handleSelectMatchById('demo', 'live')}
            onQuickAction={handleQuickAction}
          />
        )}

        {activeSection === 'live_scores' && (
          <LiveScoresHub
            matches={matchesList}
            liveMatch={match}
            videos={videosList}
            onSelectMatch={(m, tab = 'live') => handleSelectMatch(m, tab)}
            onSelectVideo={setSelectedVideo}
            onNavigateSection={(sec) => handleNavigateSection(sec)}
            onSelectTeam={handleSelectTeam}
            onSelectSeries={handleSelectSeries}
          />
        )}

        {activeSection === 'live' && (
          <MatchDetailPage
            match={activeMatchObj}
            activeTab={matchDetailTab}
            initialInteractiveMode={navState.interactiveMode}
            onTabChange={(tab) =>
              navigate((prev) => ({
                ...prev,
                view: 'live',
                matchTab: tab,
                articleId: null,
              }))
            }
            lastSeq={lastSeq}
            balls={balls}
            isLoadingBalls={isLoading}
            lastUpdated={lastUpdated}
            onSwitchFormat={handleSwitchFormat}
            switchingFormat={switchingFormat}
            chatMessages={chatMessages}
            hydrateChatMessages={hydrateChatMessages}
            leaderboard={leaderboard}
            setLeaderboard={setLeaderboard}
            lastPredictionEvent={lastPredictionEvent}
            onOpenAuth={openAuth}
            videos={videosList}
            onSelectVideo={setSelectedVideo}
            onSelectArticle={handleSelectArticle}
            isReminderSet={isReminderSet}
            onToggleReminder={toggleReminder}
            onNavigateSection={(sec) => handleNavigateSection(sec)}
            onSelectSeries={handleSelectSeries}
            onPlayerClick={handlePlayerClick}
            isOfflineSnapshot={isOfflineSnapshot}
            wicketAlertsEnabled={wicketAlertsEnabled}
            onToggleWicketAlerts={toggleWicketAlerts}
          />
        )}

        {activeSection === 'schedule' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3 space-y-3">
            <div className="rounded-lg bg-white border border-gray-200 p-3 flex flex-wrap items-center justify-between gap-2 shadow-sm">
              <h2 className="text-sm font-extrabold text-gray-900">Upcoming Schedule</h2>
              <div className="flex items-center gap-1.5">
                {FORMAT_FILTER_OPTIONS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setScheduleFormat(fmt)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                      scheduleFormat === fmt
                        ? 'bg-[#009270] text-white border-[#009270]'
                        : 'bg-gray-50 text-gray-600 border-gray-200'
                    }`}
                  >
                    {fmt === 'ALL' ? 'All' : fmt}
                  </button>
                ))}
              </div>
            </div>

            <UpcomingMatches
              formatFilter={scheduleFormat}
              isReminderSet={isReminderSet}
              onToggleReminder={toggleReminder}
              onSelectMatch={(m) => handleSelectMatch(m, 'info')}
            />
          </section>
        )}

        {activeSection === 'archives' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3 space-y-3">
            <div className="rounded-lg bg-white border border-gray-200 p-3 flex flex-wrap items-center justify-between gap-2 shadow-sm">
              <h2 className="text-sm font-extrabold text-gray-900">Recent Results & Archives</h2>
              <div className="flex items-center gap-1.5">
                {FORMAT_FILTER_OPTIONS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setResultsFormat(fmt)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                      resultsFormat === fmt
                        ? 'bg-[#009270] text-white border-[#009270]'
                        : 'bg-gray-50 text-gray-600 border-gray-200'
                    }`}
                  >
                    {fmt === 'ALL' ? 'All' : fmt}
                  </button>
                ))}
              </div>
            </div>

            <CompletedMatches
              formatFilter={resultsFormat}
              onSelectMatch={(m) => handleSelectMatch(m, 'live')}
            />
          </section>
        )}

        {activeSection === 'news' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
            <NewsView
              selectedCategory={navState.newsCategory}
              onCategoryChange={(slug) =>
                navigate((prev) => ({
                  ...prev,
                  view: 'news',
                  newsCategory: slug || 'all-stories',
                }))
              }
              onSelectArticle={handleSelectArticle}
            />
          </section>
        )}

        {activeSection === 'series' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
            <SeriesView
              onSelectMatch={(m, tab = 'live') => handleSelectMatch(m, tab)}
              onSelectSeries={handleSelectSeries}
            />
          </section>
        )}

        {activeSection === 'series_detail' && (
          <SeriesDetailPage
            seriesId={selectedSeriesId}
            activeTab={selectedSeriesTab}
            onTabChange={(tab) =>
              navigate((prev) => ({
                ...prev,
                view: 'series_detail',
                seriesTab: tab,
                articleId: null,
              }))
            }
            liveMatch={match}
            onSelectMatch={(m, tab = 'live') => handleSelectMatch(m, tab)}
            onSelectArticle={handleSelectArticle}
            onSelectVideo={setSelectedVideo}
            onPlayerClick={(name, e, role) => {
              const rect = e?.currentTarget?.getBoundingClientRect?.() || null;
              setPlayerActionTarget({
                name,
                role,
                matchId: selectedMatchId,
                rect,
              });
            }}
            onViewAllNews={() => handleNavigateSection('news')}
          />
        )}

        {activeSection === 'teams' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
            <TeamsView
              initialGender={teamsGenderFilter}
              onSelectTeam={(slug) => handleSelectTeam(slug, 'home')}
              onSelectArticle={handleSelectArticle}
              onNavigateSection={(sec) => handleNavigateSection(sec)}
            />
          </section>
        )}

        {activeSection === 'team_detail' && (
          <TeamDetailPage
            teamSlug={selectedTeamSlug}
            activeTab={selectedTeamTab}
            onTabChange={(tab) =>
              navigate((prev) => ({
                ...prev,
                view: 'team_detail',
                teamTab: tab,
                articleId: null,
              }))
            }
            liveMatch={match}
            onSelectMatch={(m, tab = 'live') => handleSelectMatch(m, tab)}
            onSelectArticle={handleSelectArticle}
            onSelectVideo={setSelectedVideo}
            onSelectPlayer={handleOpenPlayerProfile}
            isReminderSet={isReminderSet}
            onToggleReminder={toggleReminder}
          />
        )}

        {activeSection === 'videos' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
            <VideosView onSelectVideo={setSelectedVideo} />
          </section>
        )}

        {activeSection === 'rankings' && (
          <section className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
            <RankingsView
              onSelectTeam={(slug) => handleSelectTeam(slug, 'home')}
              onSelectPlayer={handleOpenPlayerProfile}
            />
          </section>
        )}

        {activeSection === 'player' && (
          <PlayerProfilePage
            playerId={selectedProfileId}
            onBack={goBack}
            onOpenMatch={(mId) => handleSelectMatchById(mId, 'live')}
          />
        )}
      </main>

      <Footer
        onNavigateHome={() => handleNavigateSection('home')}
        onOpenInfo={(topic) => setInfoModalTopic(topic)}
      />

      {(toastMessage || wicketToast) && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md space-y-2">
          {wicketToast && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-red-700 text-white px-4 py-2.5 text-xs shadow-lg font-semibold">
              <span>{wicketToast}</span>
              <button
                type="button"
                onClick={clearWicketToast}
                aria-label="Dismiss wicket alert"
                className="text-red-100 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
          )}
          {toastMessage && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-xs shadow-lg">
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={clearToast}
                aria-label="Dismiss notification"
                className="text-gray-300 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}

      <ArticleModal
        article={selectedArticle}
        onClose={handleCloseArticle}
        onOpenRelatedMatch={handleSelectMatchById}
      />

      <VideoModal
        video={selectedVideo}
        onClose={() => setSelectedVideo(null)}
        onOpenLive={() => handleSelectMatchById('demo', 'live')}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
      />

      <InfoModal
        topicKey={infoModalTopic}
        onClose={() => setInfoModalTopic('')}
      />

      <PlayerActionMenu
        target={playerActionTarget}
        onClose={() => setPlayerActionTarget(null)}
        onViewMatchPerformance={(name, mId) => setPerfModalState({ name, matchId: mId })}
        onViewProfile={handleOpenPlayerProfile}
      />

      <PlayerMatchPerformanceModal
        playerName={perfModalState?.name}
        matchId={perfModalState?.matchId}
        onClose={() => setPerfModalState(null)}
        onOpenFullProfile={handleOpenPlayerProfile}
      />
    </div>
  );
}
