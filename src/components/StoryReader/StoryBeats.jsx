import { useRef, useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { t as tl } from '../../utils/textHelpers';
import RichText from '../RichText/RichText';

/**
 * Classify an event by its display kind:
 *   'game'        — has story beats → full article with numbered paragraphs
 *   'connective'  — no beats       → compact timeline entry (date + title + desc)
 */
function getEventKind(event) {
  const hasBeats = (event.storyBeats?.en?.length || 0) > 0;
  return hasBeats ? 'game' : 'connective';
}

/**
 * Story tab — reads narrative story beats chronologically per era.
 * Layout:
 *   • Sticky game nav bar (jump to any game, highlights as you scroll)
 *   • Era headers
 *   • Per era: connective events (compact) then game events (full article)
 */
export default function StoryBeats() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const storyData = useStore((s) => s.storyData);
  const containerRef = useRef(null);
  const [activeGameId, setActiveGameId] = useState(null);

  const eras   = useMemo(() => storyData?.eras   || [], [storyData]);
  const events = useMemo(() => storyData?.events || [], [storyData]);
  const chars  = useMemo(() => storyData?.characters || [], [storyData]);

  // Game nav items = events that have beats, in data order
  const gameNavItems = useMemo(() =>
    events
      .filter((ev) => getEventKind(ev) === 'game')
      .map((ev) => ({ id: ev.id, label: ev.game })),
    [events]
  );

  // Group events by era
  const byEra = useMemo(() => {
    const map = {};
    eras.forEach((e) => { map[e.id] = []; });
    events.forEach((ev) => {
      if (map[ev.era]) map[ev.era].push(ev);
      else {
        if (!map['__other']) map['__other'] = [];
        map['__other'].push(ev);
      }
    });
    return map;
  }, [eras, events]);

  // Scroll to a specific game event
  const scrollToGame = (eventId) => {
    const el = document.getElementById(`event-${eventId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Track active game via IntersectionObserver
  useEffect(() => {
    const gameEls = events
      .filter((ev) => getEventKind(ev) === 'game')
      .map((ev) => document.getElementById(`event-${ev.id}`))
      .filter(Boolean);

    if (!gameEls.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the topmost intersecting entry
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          setActiveGameId(visible[0].target.id.replace('event-', ''));
        }
      },
      { rootMargin: '-10% 0px -50% 0px', threshold: 0 }
    );

    gameEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [events]);

  // Sync active nav button into view when it changes
  const navRef = useRef(null);
  useEffect(() => {
    if (!activeGameId || !navRef.current) return;
    const btn = navRef.current.querySelector(`[data-id="${activeGameId}"]`);
    if (btn) btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeGameId]);

  if (!storyData) return null;

  return (
    <div className="story-beats-container" ref={containerRef}>

      {/* ── Sticky game navigation bar ── */}
      <nav className="story-game-nav" ref={navRef} aria-label="Jump to game">
        {gameNavItems.map((item) => (
          <button
            key={item.id}
            data-id={item.id}
            className={`game-nav-btn ${activeGameId === item.id ? 'active' : ''}`}
            onClick={() => scrollToGame(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* ── Eras ── */}
      {eras.map((era) => {
        const eraEvents = byEra[era.id] || [];
        if (eraEvents.length === 0) return null; // skip empty eras

        // Preserve strict chronological order while grouping adjacent connective entries
        const segments = [];
        eraEvents.forEach((ev) => {
          const kind = getEventKind(ev);
          if (kind === 'connective') {
            const prev = segments[segments.length - 1];
            if (prev && prev.kind === 'connective') {
              prev.items.push(ev);
            } else {
              segments.push({ kind: 'connective', items: [ev] });
            }
          } else {
            segments.push({ kind: 'game', event: ev });
          }
        });

        return (
          <section key={era.id} className="beats-era-section">

            {/* Era header */}
            <div className="beats-era-header" style={{ borderLeftColor: era.color }}>
              <h2 className="beats-era-title" style={{ color: era.color }}>
                {tl(era.name, lang)}
              </h2>
              <div className="beats-era-meta">
                <span>{era.timeRange}</span>
                {era.games && (
                  <div className="beats-era-games">
                    {era.games.map((g) => (
                      <span
                        key={g}
                        className="beats-era-game-pill"
                        style={{ borderColor: era.color, color: era.color }}
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {segments.map((seg, segIdx) => {
              if (seg.kind === 'connective') {
                return (
                  <div
                    key={`conn-${segIdx}`}
                    className="beats-connective-group"
                    style={{ borderLeftColor: era.color + '55' }}
                  >
                    {seg.items.map((event) => (
                      <div key={event.id} className="beats-connective">
                        <span className="connective-date">{event.date}</span>
                        <div className="connective-body">
                          <span className="connective-title">{tl(event.name, lang)}</span>
                          {event.description && (
                            <p className="connective-desc">
                              <RichText
                                text={tl(event.description, lang)}
                                lang={lang}
                                storyData={storyData}
                              />
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }

              const { event } = seg;
              const beats = event.storyBeats?.[lang] || event.storyBeats?.en || [];
              return (
                <article
                  key={event.id}
                  id={`event-${event.id}`}
                  className="beats-event"
                >
                  <header className="beats-event-header">
                    <h3 className="beats-event-title">{tl(event.name, lang)}</h3>
                    <span className="beats-event-date">{event.date}</span>
                    <span className="beats-event-game">{event.game}</span>
                  </header>

                  <ol className="beats-list">
                    {beats.map((beat, idx) => (
                      <li key={idx} className="beat-item">
                        <span className="beat-num">{idx + 1}</span>
                        <p className="beat-text">
                          <RichText text={beat} lang={lang} storyData={storyData} />
                        </p>
                      </li>
                    ))}
                  </ol>

                  {/* Characters involved */}
                  {event.characters && event.characters.length > 0 && (
                    <div className="beats-event-chars">
                      {event.characters.map((cId) => {
                        const c = chars.find((x) => x.id === cId);
                        return c ? (
                          <span
                            key={cId}
                            className="beats-char-tag"
                            style={{ borderColor: c.color, color: c.color }}
                          >
                            {c.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}

                  {event.location && (
                    <p className="beats-event-loc">📍 {event.location}</p>
                  )}
                </article>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
