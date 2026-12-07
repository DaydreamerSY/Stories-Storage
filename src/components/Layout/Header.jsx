import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';

/**
 * App header — title, nav tabs, graph filters, and a unified Settings panel.
 * Settings panel (⚙): theme toggle, language toggle, font size selector.
 */
export default function Header() {
  const { t, i18n } = useTranslation();
  const activeTab   = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const graphMode   = useStore((s) => s.graphMode);
  const stories     = useStore((s) => s.stories);
  const currentStoryId = useStore((s) => s.currentStoryId);
  const setCurrentStoryId = useStore((s) => s.setCurrentStoryId);
  const storyData   = useStore((s) => s.storyData);
  const eraFilter   = useStore((s) => s.eraFilter);
  const setEraFilter = useStore((s) => s.setEraFilter);
  const groupFilter  = useStore((s) => s.groupFilter);
  const setGroupFilter = useStore((s) => s.setGroupFilter);
  const theme       = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const fontSize    = useStore((s) => s.fontSize);
  const setFontSize = useStore((s) => s.setFontSize);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef(null);

  // Close panel when clicking outside
  useEffect(() => {
    if (!settingsOpen) return;
    const handle = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [settingsOpen]);

  const toggleLang = () => {
    i18n.changeLanguage(i18n.language === 'en' ? 'vi' : 'en');
  };

  const FONT_SIZES = [
    { id: 'sm', label: 'A',  title: 'Small' },
    { id: 'md', label: 'A',  title: 'Default', cls: 'fz-md' },
    { id: 'lg', label: 'A',  title: 'Large',   cls: 'fz-lg' },
    { id: 'xl', label: 'A',  title: 'X-Large', cls: 'fz-xl' },
  ];

  const tabs = [
    { id: 'graph',      label: t('nav.graph') },
    { id: 'timeline',   label: t('nav.timeline') },
    { id: 'story',      label: t('nav.story') },
    { id: 'characters', label: t('nav.characters') },
  ];

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="header-brand">
          <h1 className="header-title">{t('app.title')}</h1>
          {stories.length > 1 ? (
            <select
              className="story-select"
              value={currentStoryId}
              onChange={(e) => setCurrentStoryId(e.target.value)}
              aria-label={t('app.selectStory', 'Select story')}
            >
              {stories.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.title?.[i18n.language] || st.title?.en}
                </option>
              ))}
            </select>
          ) : (
            storyData && (
              <span className="header-story-name">
                {storyData.title?.[i18n.language] || storyData.title?.en}
              </span>
            )
          )}
        </div>

        <nav className="header-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="header-right">
        {/* Era filter — graph Overview mode only */}
        {storyData?.eras && activeTab === 'graph' && graphMode === 'radial' && (
          <select
            className="filter-select"
            value={eraFilter}
            onChange={(e) => setEraFilter(e.target.value)}
          >
            <option value="all">{t('graph.allEras')}</option>
            {storyData.eras.map((era) => (
              <option key={era.id} value={era.id}>
                {era.name[i18n.language] || era.name.en} ({era.timeRange})
              </option>
            ))}
          </select>
        )}

        {/* Group filter — graph Overview mode only */}
        {activeTab === 'graph' && graphMode === 'radial' && (
          <select
            className="filter-select"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="all">{t('filters.all')}</option>
            <option value="heroes">{t('filters.heroes')}</option>
            <option value="villains">{t('filters.villains')}</option>
            <option value="neutral">{t('filters.neutral')}</option>
          </select>
        )}

        {/* ⚙ Settings button + panel */}
        <div className="settings-wrapper" ref={settingsRef}>
          <button
            className={`settings-btn ${settingsOpen ? 'active' : ''}`}
            onClick={() => setSettingsOpen((v) => !v)}
            title="Settings"
            aria-expanded={settingsOpen}
          >
            <span className="settings-icon">⚙</span>
          </button>

          {settingsOpen && (
            <div className="settings-panel" role="dialog" aria-label="Settings">
              {/* ── Theme ── */}
              <div className="settings-row">
                <span className="settings-label">{theme === 'dark' ? 'Theme' : 'Theme'}</span>
                <div className="settings-seg">
                  <button
                    className={`seg-btn ${theme === 'dark' ? 'active' : ''}`}
                    onClick={() => theme !== 'dark' && toggleTheme()}
                  >
                    🌙 Dark
                  </button>
                  <button
                    className={`seg-btn ${theme === 'light' ? 'active' : ''}`}
                    onClick={() => theme !== 'light' && toggleTheme()}
                  >
                    📜 Book
                  </button>
                </div>
              </div>

              {/* ── Language ── */}
              <div className="settings-row">
                <span className="settings-label">Language</span>
                <div className="settings-seg">
                  <button
                    className={`seg-btn ${i18n.language === 'en' ? 'active' : ''}`}
                    onClick={() => i18n.language !== 'en' && toggleLang()}
                  >
                    EN
                  </button>
                  <button
                    className={`seg-btn ${i18n.language === 'vi' ? 'active' : ''}`}
                    onClick={() => i18n.language !== 'vi' && toggleLang()}
                  >
                    VI
                  </button>
                </div>
              </div>

              {/* ── Font size ── */}
              <div className="settings-row">
                <span className="settings-label">Font Size</span>
                <div className="settings-seg settings-seg--fontsize">
                  {FONT_SIZES.map((fz) => (
                    <button
                      key={fz.id}
                      className={`seg-btn seg-btn--fz seg-btn--fz-${fz.id} ${fontSize === fz.id ? 'active' : ''}`}
                      onClick={() => setFontSize(fz.id)}
                      title={fz.title}
                    >
                      {fz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
