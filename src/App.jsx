import { useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import './i18n';
import useStore from './store/useStore';
import Header from './components/Layout/Header';
import Legend from './components/Layout/Legend';
import GraphCanvas from './components/Graph/GraphCanvas';
import ArcDiagramView from './components/Graph/ArcDiagramView';
import MatrixView from './components/Graph/MatrixView';
import DetailPanel from './components/InfoPanel/DetailPanel';
import Timeline from './components/StoryReader/Timeline';
import StoryBeats from './components/StoryReader/StoryBeats';
import CharacterList from './components/StoryReader/CharacterList';
import './App.css';

/**
 * Main App component
 * Loads story data and renders the active view
 */
export default function App() {
  const { t, i18n } = useTranslation();
  const stories = useStore((s) => s.stories);
  const setStories = useStore((s) => s.setStories);
  const currentStoryId = useStore((s) => s.currentStoryId);
  const setCurrentStoryId = useStore((s) => s.setCurrentStoryId);
  const storyData = useStore((s) => s.storyData);
  const setStoryData = useStore((s) => s.setStoryData);
  const activeTab = useStore((s) => s.activeTab);
  const graphMode = useStore((s) => s.graphMode);
  const theme = useStore((s) => s.theme);
  const fontSize = useStore((s) => s.fontSize);

  // Sync data-theme and data-fontsize attributes on mount so CSS vars are initialized
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-fontsize', fontSize);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load story manifest on mount
  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'data/stories.json')
      .then((r) => r.json())
      .then((list) => {
        setStories(list);
        if (list.length > 0 && !list.some((s) => s.id === currentStoryId)) {
          setCurrentStoryId(list[0].id);
        }
      })
      .catch((err) => console.error('Failed to load stories manifest:', err));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load active story data — parallel fetch from split files, then merge into one object
  useEffect(() => {
    if (!currentStoryId || stories.length === 0) return;
    const storyMeta = stories.find((s) => s.id === currentStoryId);
    if (!storyMeta) return;

    let cancelled = false;
    const base = `${import.meta.env.BASE_URL}data/${currentStoryId}/`;
    const files = ['meta', 'eras', 'characters', 'relationships', 'events', 'locations'];

    const requests = files.map((f) => fetch(base + f + '.json').then((r) => r.json()));
    if (storyMeta.hasEntitiesFile) {
      requests.push(
        fetch(base + 'entities.json')
          .then((r) => (r.ok ? r.json() : []))
          .catch(() => [])
      );
    }

    Promise.all(requests)
      .then(([meta, eras, characters, relationships, events, locations, entities = []]) => {
        if (cancelled) return;
        setStoryData({ ...meta, eras, characters, relationships, events, locations, entities });
      })
      .catch((err) => console.error(`Failed to load story data for ${currentStoryId}:`, err));

    return () => {
      cancelled = true;
    };
  }, [currentStoryId, stories, setStoryData]);

  // Update document title when active story or language changes
  useEffect(() => {
    if (storyData?.title) {
      const title = storyData.title[i18n.language] || storyData.title.en;
      document.title = `${title} — ${t('app.title')}`;
    }
  }, [storyData, i18n.language, t]);

  if (!storyData) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>{t('app.loading')}</p>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <div className="app-container">
        <Header />

        <main className="app-main">
          {/* Graph view */}
          {activeTab === 'graph' && (
            <div className="graph-view">
              <Legend />
              {graphMode === 'arc' ? (
                <ArcDiagramView />
              ) : graphMode === 'matrix' ? (
                <MatrixView />
              ) : (
                <GraphCanvas />
              )}
              <DetailPanel />
            </div>
          )}

          {/* Timeline view */}
          {activeTab === 'timeline' && <Timeline />}

          {/* Story beats view */}
          {activeTab === 'story' && <StoryBeats />}

          {/* Character list view */}
          {activeTab === 'characters' && <CharacterList />}
        </main>
      </div>
    </ReactFlowProvider>
  );
}
