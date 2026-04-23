import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { t as tl, getStatusColor } from '../../utils/textHelpers';

/**
 * Character gallery/list view
 * Shows all characters as cards with bio and stats
 */
export default function CharacterList() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const storyData = useStore((s) => s.storyData);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const setPanelOpen = useStore((s) => s.setPanelOpen);
  const setActiveTab = useStore((s) => s.setActiveTab);

  if (!storyData) return null;

  const characters = storyData.characters || [];

  // Group by group
  const groups = {
    heroes: characters.filter((c) => c.group === 'heroes'),
    villains: characters.filter((c) => c.group === 'villains'),
    neutral: characters.filter((c) => c.group === 'neutral'),
  };

  const groupLabels = {
    heroes: lang === 'vi' ? 'Anh Hùng' : 'Heroes',
    villains: lang === 'vi' ? 'Phản Diện' : 'Villains',
    neutral: lang === 'vi' ? 'Trung Lập' : 'Neutral',
  };

  const handleCardClick = (char) => {
    setSelectedNode(char);
    setPanelOpen(true);
    setActiveTab('graph');
  };

  return (
    <div className="character-list-container">
      {Object.entries(groups).map(
        ([groupKey, chars]) =>
          chars.length > 0 && (
            <div key={groupKey} className="char-group">
              <h2 className="char-group-title">{groupLabels[groupKey]}</h2>
              <div className="char-grid">
                {chars.map((char) => {
                  const statusColor = getStatusColor(char.stats?.status);
                  return (
                    <div
                      key={char.id}
                      className="char-card"
                      style={{ borderTopColor: char.color }}
                      onClick={() => handleCardClick(char)}
                    >
                      <div className="char-card-header">
                        <div
                          className="char-card-avatar"
                          style={{ backgroundColor: char.color }}
                        >
                          {char.name.charAt(0)}
                        </div>
                        <div>
                          <h3>{char.name}</h3>
                          <span className="char-card-role">{char.role}</span>
                        </div>
                        <div
                          className="char-card-status"
                          style={{ color: statusColor }}
                        >
                          ● {tl(char.stats?.status, lang)}
                        </div>
                      </div>
                      <p className="char-card-bio">
                        {tl(char.bio, lang)?.split('. ').slice(0, 2).join('. ')}.
                      </p>
                      <div className="char-card-footer">
                        <span>🎮 {tl(char.stats?.firstAppearance, lang)}</span>
                        <span>🏢 {tl(char.stats?.affiliation, lang)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
      )}
    </div>
  );
}
