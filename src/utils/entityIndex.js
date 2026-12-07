/**
 * entityIndex.js
 * Builds a lookup dictionary of all named entities in the story:
 *   - Characters (from storyData)
 *   - Organizations, teams, viruses, locations (static)
 *
 * Used by RichText.jsx to highlight and show info on hover.
 */

// ─── Static entity definitions ───────────────────────────────────────────────

const STATIC_ENTITIES = [
  // ── Organizations ──
  {
    id: 'umbrella-corp',
    names: ['Umbrella Corporation', 'Umbrella'],
    type: 'org',
    icon: '🏢',
    label: { en: 'Organization', vi: 'Tổ chức' },
    desc: {
      en: 'Pharmaceutical giant secretly operating one of the largest illegal bioweapon programs in history. Founded 1968 by Oswell Spencer. Bankrupt 2004 after Raccoon City.',
      vi: 'Tập đoàn dược phẩm bí mật vận hành chương trình vũ khí sinh học lớn nhất lịch sử. Thành lập 1968 bởi Oswell Spencer. Phá sản 2004 sau Raccoon City.',
    },
  },
  {
    id: 'stars',
    names: ['S.T.A.R.S.'],
    type: 'team',
    icon: '🔰',
    label: { en: 'Police Unit', vi: 'Đơn vị cảnh sát' },
    desc: {
      en: 'Special Tactics and Rescue Service. Elite Raccoon City police unit. Secretly infiltrated and used by Wesker to gather B.O.W. combat data for Umbrella.',
      vi: 'Lực lượng Chiến thuật và Cứu hộ Đặc biệt. Đơn vị cảnh sát tinh nhuệ của Raccoon City. Bị Wesker xâm nhập bí mật để thu thập dữ liệu B.O.W. cho Umbrella.',
    },
  },
  {
    id: 'alpha-team',
    names: ['Alpha Team', 'S.T.A.R.S. Alpha'],
    type: 'team',
    icon: '🔰',
    label: { en: 'S.T.A.R.S. Team', vi: 'Đội S.T.A.R.S.' },
    desc: {
      en: 'S.T.A.R.S. Alpha Team. Captain: Wesker. Members: Barry Burton, Chris Redfield, Jill Valentine, Joseph Frost, Brad Vickers. Sent into Arklay Mountains in July 1998.',
      vi: 'Đội Alpha S.T.A.R.S. Chỉ huy: Wesker. Thành viên: Barry Burton, Chris Redfield, Jill Valentine, Joseph Frost, Brad Vickers. Triển khai vào dãy Arklay tháng 7/1998.',
    },
  },
  {
    id: 'bravo-team',
    names: ['Bravo Team', 'S.T.A.R.S. Bravo'],
    type: 'team',
    icon: '🔰',
    label: { en: 'S.T.A.R.S. Team', vi: 'Đội S.T.A.R.S.' },
    desc: {
      en: 'S.T.A.R.S. Bravo Team. Captain: Enrico Marini. Members: Rebecca Chambers, Kenneth Sullivan, Forest Speyer, Richard Aiken, Brad Vickers. Decimated in Arklay Mountains.',
      vi: 'Đội Bravo S.T.A.R.S. Chỉ huy: Enrico Marini. Thành viên: Rebecca Chambers, Kenneth Sullivan, Forest Speyer, Richard Aiken. Gần như bị xóa sổ tại dãy Arklay.',
    },
  },
  {
    id: 'bsaa',
    names: ['BSAA'],
    type: 'org',
    icon: '🛡️',
    label: { en: 'Organization', vi: 'Tổ chức' },
    desc: {
      en: 'Bioterrorism Security Assessment Alliance. International anti-bioterror organization co-founded by Chris Redfield and Jill Valentine after Raccoon City. Later compromised by bio-BOWs posing as human soldiers.',
      vi: 'Liên minh Đánh giá An ninh Khủng bố Sinh học. Tổ chức chống khủng bố sinh học quốc tế, đồng sáng lập bởi Chris và Jill sau Raccoon City. Sau này bị xâm nhập bởi B.O.W. giả dạng binh lính.',
    },
  },
  {
    id: 'terrasave',
    names: ['TerraSave'],
    type: 'org',
    icon: '🌱',
    label: { en: 'NGO', vi: 'Tổ chức phi lợi nhuận' },
    desc: {
      en: 'Non-governmental humanitarian organization. Supports victims of bioterrorism and environmental weapon contamination. Claire Redfield is a member.',
      vi: 'Tổ chức nhân đạo phi chính phủ. Hỗ trợ nạn nhân của khủng bố sinh học và nhiễm độc vũ khí. Claire Redfield là thành viên.',
    },
  },
  {
    id: 'rpd',
    names: ['RPD', 'Raccoon City Police'],
    type: 'org',
    icon: '🚔',
    label: { en: 'Police Department', vi: 'Sở Cảnh Sát' },
    desc: {
      en: 'Raccoon City Police Department. Largely compromised by Umbrella bribes. Overrun and decimated during the 1998 T-Virus outbreak. The RPD station served as a refuge for Leon and Claire.',
      vi: 'Sở Cảnh sát Raccoon City. Phần lớn bị Umbrella mua chuộc. Bị áp đảo và tiêu diệt trong đợt bùng phát T-Virus 1998. Trụ sở RPD là nơi trú ẩn của Leon và Claire.',
    },
  },
  {
    id: 'dso',
    names: ['DSO'],
    type: 'org',
    icon: '🕵️',
    label: { en: 'U.S. Agency', vi: 'Cơ quan Mỹ' },
    desc: {
      en: "Division of Security Operations. U.S. government's classified anti-bioterrorism intelligence unit. Leon Kennedy and Sherry Birkin are agents.",
      vi: 'Bộ phận Chiến dịch An ninh. Cơ quan tình báo chống khủng bố sinh học tuyệt mật của chính phủ Mỹ. Leon Kennedy và Sherry Birkin là đặc vụ.',
    },
  },
  {
    id: 'los-illuminados',
    names: ['Los Illuminados'],
    type: 'org',
    icon: '⛪',
    label: { en: 'Cult', vi: 'Giáo phái' },
    desc: {
      en: 'Spanish religious cult led by Osmund Saddler. Uses Las Plagas parasites to control members. Planned to infect U.S. president\'s daughter and world leaders.',
      vi: 'Giáo phái tôn giáo Tây Ban Nha do Osmund Saddler lãnh đạo. Dùng ký sinh trùng Las Plagas để kiểm soát thành viên. Âm mưu nhiễm con gái tổng thống Mỹ và các lãnh đạo thế giới.',
    },
  },
  {
    id: 'tricell',
    names: ['Tricell'],
    type: 'org',
    icon: '🏢',
    label: { en: 'Corporation', vi: 'Tập đoàn' },
    desc: {
      en: "Pharmaceutical conglomerate with extensive African operations. Wesker used Tricell's African division to develop Uroboros after departing Umbrella.",
      vi: 'Tập đoàn dược phẩm với hoạt động rộng lớn tại châu Phi. Wesker sử dụng chi nhánh châu Phi của Tricell để phát triển Uroboros sau khi rời Umbrella.',
    },
  },
  {
    id: 'neo-umbrella',
    names: ['Neo-Umbrella'],
    type: 'org',
    icon: '☣️',
    label: { en: 'Organization', vi: 'Tổ chức' },
    desc: {
      en: "Ideological successor to Umbrella Corporation. Uses the C-Virus to continue global bioweapon proliferation. Operating behind the scenes of RE6's global crisis.",
      vi: 'Kẻ thừa kế tư tưởng của Umbrella Corporation. Sử dụng C-Virus để tiếp tục phổ biến B.O.W. toàn cầu. Hoạt động hậu trường trong cuộc khủng hoảng toàn cầu RE6.',
    },
  },

  // ── Viruses / BOWs ──
  {
    id: 'progenitor-virus',
    names: ['Progenitor Virus', 'Progenitor'],
    type: 'virus',
    icon: '🧬',
    label: { en: 'Virus', vi: 'Virus' },
    desc: {
      en: 'Natural retrovirus found in a West African flower. Discovered by Oswell Spencer in 1966. Origin of every bioweapon in the franchise — T-Virus, G-Virus, Uroboros, all derived from this.',
      vi: 'Virus tự nhiên tìm thấy trong hoa ở Tây Phi. Oswell Spencer phát hiện năm 1966. Nguồn gốc của mọi B.O.W. trong franchise — T-Virus, G-Virus, Uroboros đều dẫn xuất từ đây.',
    },
  },
  {
    id: 't-virus',
    names: ['T-Virus', 'T-ε', 'ε strain'],
    type: 'virus',
    icon: '🧬',
    label: { en: 'Bioweapon', vi: 'Vũ khí sinh học' },
    desc: {
      en: "Umbrella's primary product — Progenitor Virus weaponized into a zombie-creating retrovirus. Highly transmissible via contact with infected body fluids. Caused the Raccoon City outbreak.",
      vi: "Sản phẩm chính của Umbrella — Progenitor Virus được vũ khí hóa thành virus tạo zombie. Lây lan qua tiếp xúc với dịch cơ thể nhiễm bệnh. Gây ra đợt bùng phát Raccoon City.",
    },
  },
  {
    id: 'g-virus',
    names: ['G-Virus'],
    type: 'virus',
    icon: '🧬',
    label: { en: 'Bioweapon', vi: 'Vũ khí sinh học' },
    desc: {
      en: "William Birkin's masterwork. Enables extreme mutation cycles and regeneration — host becomes progressively more monstrous. Birkin self-injected after being shot, spreading it throughout Raccoon City.",
      vi: "Kiệt tác của William Birkin. Cho phép đột biến cực độ và tái sinh — vật chủ ngày càng biến dạng hơn. Birkin tự tiêm sau khi bị bắn, lây lan ra khắp Raccoon City.",
    },
  },
  {
    id: 'las-plagas',
    names: ['Las Plagas', 'Plagas'],
    type: 'virus',
    icon: '🪱',
    label: { en: 'Parasite', vi: 'Ký sinh trùng' },
    desc: {
      en: 'Ancient parasitic organism, NOT a virus. Controls host behavior while preserving intelligence — creating coordinated, thinking enemies rather than mindless zombies. Used by Los Illuminados in Spain.',
      vi: 'Sinh vật ký sinh cổ đại, KHÔNG phải virus. Kiểm soát hành vi vật chủ trong khi vẫn giữ trí thông minh — tạo ra kẻ thù phối hợp, có suy nghĩ thay vì zombie vô tri. Dùng bởi Los Illuminados ở Tây Ban Nha.',
    },
  },
  {
    id: 'uroboros',
    names: ['Uroboros'],
    type: 'virus',
    icon: '🧬',
    label: { en: 'Bioweapon', vi: 'Vũ khí sinh học' },
    desc: {
      en: "Wesker's ultimate bioweapon — Progenitor Virus engineered to select 'worthy' hosts. 99.9% of humans die or become monsters. Wesker planned global release to 'evolve' humanity.",
      vi: "Vũ khí sinh học tối thượng của Wesker — Progenitor Virus được thiết kế để chọn lọc vật chủ 'xứng đáng'. 99,9% con người sẽ chết hoặc biến thành quái vật. Wesker định phát tán toàn cầu để 'tiến hóa' nhân loại.",
    },
  },
  {
    id: 'mold',
    names: ['Mold', 'the Mold'],
    type: 'virus',
    icon: '🍄',
    label: { en: 'Organism', vi: 'Sinh vật' },
    desc: {
      en: 'Psychotropic organism produced by the Megamycete. Enables regeneration, mind control, and identity dissolution. Allowed Ethan Winters to survive mortal wounds — rebuilding his body at a cellular level.',
      vi: 'Sinh vật tâm thần do Megamycete sản sinh. Cho phép tái sinh, kiểm soát tâm trí, và tan rã danh tính. Giúp Ethan Winters sống sót qua những vết thương chí mạng — tái tạo cơ thể ở cấp độ tế bào.',
    },
  },
  {
    id: 'megamycete',
    names: ['Megamycete'],
    type: 'virus',
    icon: '🍄',
    label: { en: 'Ancient Organism', vi: 'Sinh vật cổ đại' },
    desc: {
      en: 'Massive sentient fungal network beneath the Romanian village. Source of the Mold. Mother Miranda discovered it in 1919 and spent a century studying it. Destroyed by Ethan Winters in 2021.',
      vi: 'Mạng nấm khổng lồ có ý thức bên dưới ngôi làng Romania. Nguồn gốc của Mold. Mother Miranda phát hiện năm 1919 và dành cả thế kỷ nghiên cứu. Bị Ethan Winters phá hủy năm 2021.',
    },
  },
  {
    id: 'c-virus',
    names: ['C-Virus'],
    type: 'virus',
    icon: '🧬',
    label: { en: 'Bioweapon', vi: 'Vũ khí sinh học' },
    desc: {
      en: 'Combination of T-Veronica Virus and G-Virus. Used by Neo-Umbrella for large-scale civilian weaponization during the 2012-2013 global crisis.',
      vi: 'Kết hợp của T-Veronica Virus và G-Virus. Sử dụng bởi Neo-Umbrella để vũ khí hóa dân thường quy mô lớn trong cuộc khủng hoảng toàn cầu 2012-2013.',
    },
  },
  {
    id: 't-veronica',
    names: ['T-Veronica', 'T-Veronica Virus'],
    type: 'virus',
    icon: '🧬',
    label: { en: 'Bioweapon', vi: 'Vũ khí sinh học' },
    desc: {
      en: "Alexia Ashford's engineered virus combining T-Virus with prehistoric insect DNA. Requires 15 years of host dormancy to integrate without killing the host.",
      vi: "Virus nhân tạo của Alexia Ashford, kết hợp T-Virus với DNA côn trùng tiền sử. Cần 15 năm vật chủ ngủ đông để tích hợp mà không giết vật chủ.",
    },
  },

  // ── Key Locations ──
  {
    id: 'raccoon-city-loc',
    names: ['Raccoon City'],
    type: 'location',
    icon: '📍',
    label: { en: 'Location', vi: 'Địa điểm' },
    desc: {
      en: 'Fictional midwestern U.S. city. Population ~100,000. Site of the September 1998 T-Virus outbreak. Destroyed by U.S. government nuclear strike on October 1, 1998 to contain the infection.',
      vi: 'Thành phố giả định ở miền Trung nước Mỹ. Dân số ~100.000. Nơi xảy ra đợt bùng phát T-Virus tháng 9/1998. Bị chính phủ Mỹ tấn công hạt nhân ngày 1/10/1998 để ngăn chặn lây lan.',
    },
  },
  {
    id: 'spencer-mansion-loc',
    names: ['Spencer Mansion'],
    type: 'location',
    icon: '📍',
    label: { en: 'Location', vi: 'Địa điểm' },
    desc: {
      en: "Oswell Spencer's private estate in the Arklay Mountains. Built above an Umbrella underground research lab. Self-destructed July 24-25, 1998 after the S.T.A.R.S. incident.",
      vi: 'Dinh thự riêng của Oswell Spencer tại dãy núi Arklay. Được xây dựng phía trên phòng lab ngầm Umbrella. Tự hủy ngày 24-25/7/1998 sau sự kiện S.T.A.R.S.',
    },
  },
  {
    id: 'arklay-mountains',
    names: ['Arklay Mountains', 'Arklay'],
    type: 'location',
    icon: '📍',
    label: { en: 'Location', vi: 'Địa điểm' },
    desc: {
      en: 'Mountain range near Raccoon City. Site of the Spencer Mansion, underground Umbrella lab, and the 1998 T-Virus containment breach.',
      vi: 'Dãy núi gần Raccoon City. Nơi tọa lạc của Dinh thự Spencer, phòng lab ngầm Umbrella, và vụ thoát khỏi kiểm soát T-Virus năm 1998.',
    },
  },

  // ── B.O.W. / Enemies ──
  {
    id: 'tyrant',
    names: ['Tyrant', 'T-002'],
    type: 'bow',
    icon: '☣️',
    label: { en: 'B.O.W.', vi: 'B.O.W.' },
    desc: {
      en: "Umbrella's apex B.O.W. — a T-Virus infected human subject selected for superior genetics. The T-002 model was the first successful Tyrant prototype, deployed at Spencer Mansion.",
      vi: "B.O.W. đỉnh cao của Umbrella — người được nhiễm T-Virus, được chọn vì gene vượt trội. Mẫu T-002 là nguyên mẫu Tyrant thành công đầu tiên, triển khai tại Dinh thự Spencer.",
    },
  },
  {
    id: 'nemesis',
    names: ['Nemesis', 'Nemesis-T Type'],
    type: 'bow',
    icon: '☣️',
    label: { en: 'B.O.W.', vi: 'B.O.W.' },
    desc: {
      en: 'Advanced Tyrant with a Nemesis parasite giving it intelligence and the ability to use weapons. Deployed to eliminate all S.T.A.R.S. members. Pursued Jill Valentine throughout Raccoon City.',
      vi: 'Tyrant nâng cấp với ký sinh trùng Nemesis cho nó trí thông minh và khả năng sử dụng vũ khí. Được triển khai để tiêu diệt tất cả thành viên S.T.A.R.S. Truy đuổi Jill Valentine khắp Raccoon City.',
    },
  },
  {
    id: 'hunter',
    names: ['Hunter', 'Hunters'],
    type: 'bow',
    icon: '☣️',
    label: { en: 'B.O.W.', vi: 'B.O.W.' },
    desc: {
      en: 'T-Virus B.O.W. created from human embryos. Agile, capable of decapitating opponents. Encountered in Spencer Mansion.',
      vi: 'B.O.W. T-Virus tạo từ phôi người. Nhanh nhẹn, có khả năng chặt đầu đối thủ. Gặp trong Dinh thự Spencer.',
    },
  },
  {
    id: 'lisa-trevor',
    names: ['Lisa Trevor'],
    type: 'bow',
    icon: '👁️',
    label: { en: 'Human Test Subject', vi: 'Nạn nhân thí nghiệm' },
    desc: {
      en: "Daughter of the Spencer Mansion's architect. Captured and used as a test subject by Umbrella from 1967. Survived decades of experimental viruses — became an immortal mutant. Her existence proves the human cost of every Umbrella experiment.",
      vi: 'Con gái kiến trúc sư Dinh thự Spencer. Bị Umbrella bắt và dùng làm đối tượng thí nghiệm từ năm 1967. Sống sót qua nhiều thập kỷ thí nghiệm virus — trở thành thực thể bất tử biến dạng. Sự tồn tại của cô phơi bày cái giá con người đằng sau mỗi thí nghiệm Umbrella.',
    },
  },

  // ── Minor Characters (appear in beats but not in characters.json yet) ──
  {
    id: 'barry-burton',
    names: ['Barry Burton', 'Barry'],
    type: 'character',
    icon: '👤',
    color: '#6B7280',
    label: { en: 'S.T.A.R.S. Alpha', vi: 'S.T.A.R.S. Alpha' },
    desc: {
      en: "S.T.A.R.S. Alpha Team weapons specialist. Coerced by Wesker (threatened his family). Assists Chris/Jill despite being blackmailed. Survived the Mansion Incident.",
      vi: 'Chuyên gia vũ khí S.T.A.R.S. Alpha Team. Bị Wesker ép buộc (đe dọa gia đình). Giúp Chris/Jill dù bị tống tiền. Sống sót qua Sự cố Dinh thự.',
    },
  },
  {
    id: 'rebecca-chambers',
    names: ['Rebecca Chambers', 'Rebecca'],
    type: 'character',
    icon: '👤',
    color: '#10B981',
    label: { en: 'S.T.A.R.S. Bravo / Medic', vi: 'S.T.A.R.S. Bravo / Y tá' },
    desc: {
      en: "S.T.A.R.S. Bravo Team's 18-year-old rookie medic. Survived Bravo Team's crash and aided Chris inside the Mansion. Triggered the self-destruct sequence.",
      vi: 'Y tá tân binh 18 tuổi của S.T.A.R.S. Bravo Team. Sống sót sau vụ rơi trực thăng của Bravo Team và hỗ trợ Chris trong Dinh thự. Kích hoạt hệ thống tự hủy.',
    },
  },
  {
    id: 'brad-vickers',
    names: ['Brad Vickers', 'Brad'],
    type: 'character',
    icon: '👤',
    color: '#6B7280',
    label: { en: 'S.T.A.R.S. Pilot', vi: 'Phi công S.T.A.R.S.' },
    desc: {
      en: "S.T.A.R.S. helicopter pilot nicknamed 'Chickenheart'. Abandoned Alpha Team at the Mansion. Redeemed himself by returning to air-drop the rocket launcher that destroyed the Tyrant.",
      vi: "Phi công trực thăng S.T.A.R.S., biệt danh 'Chickenheart'. Bỏ rơi Alpha Team tại Dinh thự. Chuộc lỗi bằng cách quay lại thả rocket launcher tiêu diệt Tyrant.",
    },
  },
  {
    id: 'enrico-marini',
    names: ['Enrico Marini', 'Enrico'],
    type: 'character',
    icon: '👤',
    color: '#6B7280',
    label: { en: 'S.T.A.R.S. Bravo Captain', vi: 'Chỉ huy Bravo S.T.A.R.S.' },
    desc: {
      en: "Captain of S.T.A.R.S. Bravo Team. Survived the helicopter crash and discovered the truth about Wesker's betrayal. Shot dead by Wesker before he could reveal the traitor's name.",
      vi: 'Chỉ huy Bravo Team S.T.A.R.S. Sống sót sau vụ rơi trực thăng và phát hiện sự thật về phản bội của Wesker. Bị Wesker bắn chết trước khi kịp tiết lộ tên kẻ phản bội.',
    },
  },
];

// ─── Build lookup from storyData ─────────────────────────────────────────────

/**
 * Returns a flat Map of { displayName → entityInfo }
 * Sorted by name length descending so longer matches take priority.
 */
export function buildEntityMap(storyData) {
  const map = new Map();

  // 1. Characters from storyData (full name + optional aliases)
  if (storyData?.characters) {
    storyData.characters.forEach((c) => {
      const info = {
        type: 'character',
        icon: '👤',
        color: c.color,
        label: { en: c.role, vi: c.role },
        name: c.name,
        desc: c.bio,
        character: c, // full character object for rich tooltip
      };
      map.set(c.name, info);
      if (Array.isArray(c.aliases)) {
        c.aliases.forEach((alias) => {
          if (alias && !map.has(alias)) {
            map.set(alias, info);
          }
        });
      }
    });
  }

  // 2. Story-specific entities (from entities.json) or legacy RE static list
  const charById = new Map((storyData?.characters || []).map((c) => [c.id, c]));
  const storyEntities =
    Array.isArray(storyData?.entities) && storyData.entities.length > 0
      ? storyData.entities
      : storyData?.id === 'resident-evil'
      ? STATIC_ENTITIES
      : [];

  storyEntities.forEach((entity) => {
    const linkedChar = entity.type === 'character' ? charById.get(entity.id) || null : null;
    (entity.names || []).forEach((name) => {
      if (!name || map.has(name)) return;
      map.set(name, {
        type: entity.type,
        icon: entity.icon,
        color: linkedChar?.color || entity.color || null,
        label: entity.label,
        name: linkedChar?.name || entity.names[0], // canonical name
        desc: linkedChar?.bio || entity.desc,
        ...(linkedChar ? { character: linkedChar } : {}),
      });
    });
  });

  return map;
}

/**
 * Build a sorted array of entity names (longest first) and a regex
 * that matches any of them as whole words (Unicode-aware).
 */
export function buildEntityPattern(entityMap) {
  const names = [...entityMap.keys()].sort((a, b) => b.length - a.length);
  if (!names.length) return { names: [], pattern: null };

  // Escape regex special chars, then join with | in a capture group
  const escaped = names.map((n) =>
    n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );

  // Unicode letter/number boundary guards prevent partial-word matches (e.g. "Char" inside "Character")
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${escaped.join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  return { names, pattern };
}
