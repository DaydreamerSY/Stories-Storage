import { useTranslation } from 'react-i18next';
import { EDGE_STYLES } from '../../utils/graphLayout';

/**
 * Graph legend showing relationship type colors and line styles
 */
export default function Legend() {
  const { t } = useTranslation();

  const items = [
    { type: 'family', label: t('relationship.family') },
    { type: 'ally', label: t('relationship.ally') },
    { type: 'enemy', label: t('relationship.enemy') },
    { type: 'romantic', label: t('relationship.romantic') },
    { type: 'professional', label: t('relationship.professional') },
  ];

  return (
    <div className="graph-legend">
      {items.map((item) => {
        const style = EDGE_STYLES[item.type];
        return (
          <div key={item.type} className="legend-item">
            <svg width="32" height="12">
              <line
                x1="0" y1="6" x2="32" y2="6"
                stroke={style.stroke}
                strokeWidth={style.strokeWidth}
                strokeDasharray={style.dashArray || 'none'}
              />
            </svg>
            <span>{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}
