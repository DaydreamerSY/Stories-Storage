import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { t as tl } from '../../utils/textHelpers';
import RichText from '../RichText/RichText';

/**
 * Timeline view showing story events chronologically, grouped by era.
 * Each era displays: overview, collapsible themes/narrative techniques, then events.
 */
export default function Timeline() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const storyData = useStore((s) => s.storyData);

  // Track which eras have their analysis section expanded
  const [expandedEras, setExpandedEras] = useState({});

  if (!storyData) return null;

  const eras = storyData.eras || [];
  const events = storyData.events || [];

  // Group events by era
  const eventsByEra = {};
  eras.forEach((era) => {
    eventsByEra[era.id] = events.filter((e) => e.era === era.id);
  });

  const toggleEra = (eraId) => {
    setExpandedEras((prev) => ({ ...prev, [eraId]: !prev[eraId] }));
  };

  return (
    <div className="timeline-container">
      {eras.map((era) => (
        <div key={era.id} className="timeline-era">
          {/* Era header */}
          <div className="era-header" style={{ borderLeftColor: era.color }}>
            <div className="era-header-top">
              <h2 style={{ color: era.color }}>
                {era.name[lang] || era.name.en}
              </h2>
              <span className="era-range">{era.timeRange}</span>
            </div>

            {/* Era games badge list */}
            {era.games && era.games.length > 0 && (
              <div className="era-games">
                {era.games.map((g) => (
                  <span key={g} className="era-game-badge" style={{ borderColor: era.color, color: era.color }}>
                    {g}
                  </span>
                ))}
              </div>
            )}

            {/* Era overview — always visible */}
            {era.overview && (
              <p className="era-overview">
                <RichText text={tl(era.overview, lang)} lang={lang} storyData={storyData} />
              </p>
            )}

            {/* Expand/collapse button for themes + narrative */}
            {(era.themes || era.narrativeTechniques || era.antagonistStructure) && (
              <button
                className="era-expand-btn"
                style={{ color: era.color, borderColor: era.color }}
                onClick={() => toggleEra(era.id)}
              >
                {expandedEras[era.id]
                  ? (lang === 'vi' ? '▲ Thu gọn phân tích' : '▲ Hide narrative analysis')
                  : (lang === 'vi' ? '▼ Xem phân tích narrative' : '▼ View narrative analysis')}
              </button>
            )}
          </div>

          {/* Collapsible analysis section */}
          {expandedEras[era.id] && (
            <div className="era-analysis" style={{ borderLeftColor: era.color }}>
              {era.themes && (
                <div className="era-analysis-block">
                  <h4 className="era-analysis-label">🎭 Themes</h4>
                  <p><RichText text={tl(era.themes, lang)} lang={lang} storyData={storyData} /></p>
                </div>
              )}
              {era.narrativeTechniques && (
                <div className="era-analysis-block">
                  <h4 className="era-analysis-label">📖 Narrative Techniques</h4>
                  <p><RichText text={tl(era.narrativeTechniques, lang)} lang={lang} storyData={storyData} /></p>
                </div>
              )}
              {era.antagonistStructure && (
                <div className="era-analysis-block">
                  <h4 className="era-analysis-label">👁 Antagonist Structure</h4>
                  <p><RichText text={tl(era.antagonistStructure, lang)} lang={lang} storyData={storyData} /></p>
                </div>
              )}
              {era.transition && (
                <div className="era-analysis-block">
                  <h4 className="era-analysis-label">→ Transition</h4>
                  <p><RichText text={tl(era.transition, lang)} lang={lang} storyData={storyData} /></p>
                </div>
              )}
            </div>
          )}

          {/* Events in this era */}
          <div className="era-events">
            {(eventsByEra[era.id] || []).length === 0 && (
              <p className="era-no-events">— Chưa có events nào được thêm cho era này —</p>
            )}
            {(eventsByEra[era.id] || []).map((event) => (
              <div key={event.id} className="timeline-event">
                <div
                  className="event-dot"
                  style={{ backgroundColor: era.color }}
                />
                <div className="event-connector" style={{ backgroundColor: era.color }} />
                <div className="event-card">
                  <div className="event-date">{event.date}</div>
                  <h3 className="event-name">
                    {tl(event.name, lang)}
                  </h3>
                  <span className="event-game">{event.game}</span>
                  <p className="event-desc">
                    <RichText text={tl(event.description, lang)} lang={lang} storyData={storyData} />
                  </p>
                  <div className="event-characters">
                    {(event.characters || []).map((cId) => {
                      const char = storyData.characters.find(
                        (c) => c.id === cId
                      );
                      return char ? (
                        <span
                          key={cId}
                          className="event-char-tag"
                          style={{ borderColor: char.color, color: char.color }}
                        >
                          {char.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                  {event.location && (
                    <div className="event-location">📍 {event.location}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
