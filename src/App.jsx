import { useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import './i18n';
import useStore from './store/useStore';
import Header from './components/Layout/Header';
import Legend from './components/Layout/Legend';
import GraphCanvas from './components/Graph/GraphCanvas';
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
  const { t } = useTranslation();
  const storyData = useStore((s) => s.storyData);
  const setStoryData = useStore((s) => s.setStoryData);
  const activeTab = useStore((s) => s.activeTab);
  const theme = useStore((s) => s.theme);
  const fontSize = useStore((s) => s.fontSize);

  // Sync data-theme and data-fontsize attributes on mount so CSS vars are initialized
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-fontsize', fontSize);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load story data on mount — parallel fetch from split files, then merge into one object
  useEffect(() => {
    const base = import.meta.env.BASE_URL + 'data/resident-evil/';
    const files = ['meta', 'eras', 'characters', 'relationships', 'events', 'locations'];

    Promise.all(files.map((f) => fetch(base + f + '.json').then((r) => r.json())))
      .then(([meta, eras, characters, relationships, events, locations]) => {
        setStoryData({ ...meta, eras, characters, relationships, events, locations });
      })
      .catch((err) => console.error('Failed to load story data:', err));
  }, [setStoryData]);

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
              <GraphCanvas />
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
