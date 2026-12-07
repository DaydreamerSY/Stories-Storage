import { create } from 'zustand';

/**
 * Global store for app state
 * - selectedNode: currently selected character/event for detail panel
 * - hoveredNode: currently hovered node for tooltip
 * - activeTab: current view tab (graph | timeline | story | characters)
 * - eraFilter: filter graph by story era
 * - groupFilter: filter by character group
 * - storyData: loaded story JSON
 * - theme: 'dark' | 'light' — applied as data-theme on document root
 */
const STORAGE_STORY_KEY = 'story-wiki-current-story';

function getInitialStoryId() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('story');
    if (fromUrl) return fromUrl;
    const saved = window.localStorage.getItem(STORAGE_STORY_KEY);
    if (saved) return saved;
  } catch {
    // Ignore storage/URL access errors
  }
  return 'resident-evil';
}

const useStore = create((set) => ({
  // Story registry & active story
  stories: [],
  setStories: (stories) => set({ stories }),

  currentStoryId: getInitialStoryId(),
  setCurrentStoryId: (storyId) => {
    try {
      window.localStorage.setItem(STORAGE_STORY_KEY, storyId);
      const url = new URL(window.location.href);
      url.searchParams.set('story', storyId);
      window.history.replaceState({}, '', url);
    } catch {
      // Ignore storage/URL access errors
    }
    set({
      currentStoryId: storyId,
      storyData: null,
      selectedNode: null,
      hoveredNode: null,
      hoveredEdgeId: null,
      panelOpen: false,
      graphMode: 'force',
      focusCharacterId: null,
      eraFilter: 'all',
      groupFilter: 'all',
      relationshipFilter: 'all',
      searchQuery: '',
    });
  },

  // Data
  storyData: null,
  setStoryData: (data) => set({ storyData: data }),

  // Selection
  selectedNode: null,
  setSelectedNode: (node) => set({ selectedNode: node }),

  hoveredNode: null,
  setHoveredNode: (node) => set({ hoveredNode: node }),

  hoveredEdgeId: null,
  setHoveredEdgeId: (edgeId) => set({ hoveredEdgeId: edgeId }),

  // Graph view mode: 'force' | 'radial' | 'focus' | 'arc' | 'matrix'
  graphMode: 'force',
  setGraphMode: (mode) => set({ graphMode: mode, hoveredNode: null, hoveredEdgeId: null }),

  focusCharacterId: null,
  setFocusCharacterId: (id) => set({ focusCharacterId: id }),

  enterFocusMode: (character) =>
    set({
      graphMode: 'focus',
      focusCharacterId: character?.id || null,
      selectedNode: character || null,
      panelOpen: Boolean(character),
      hoveredNode: null,
      hoveredEdgeId: null,
    }),

  exitFocusMode: () =>
    set({
      graphMode: 'force',
      focusCharacterId: null,
      hoveredNode: null,
      hoveredEdgeId: null,
    }),

  showAllLabels: false,
  toggleShowAllLabels: () => set((state) => ({ showAllLabels: !state.showAllLabels })),

  // UI State
  activeTab: 'graph',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Theme: 'dark' (default) or 'light' (book/paper)
  theme: 'dark',
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      return { theme: next };
    }),

  // Font size for reading content areas: 'sm' | 'md' | 'lg' | 'xl'
  fontSize: 'md',
  setFontSize: (size) => {
    document.documentElement.setAttribute('data-fontsize', size);
    set({ fontSize: size });
  },

  // Filters
  eraFilter: 'all',
  setEraFilter: (era) => set({ eraFilter: era }),

  groupFilter: 'all',
  setGroupFilter: (group) => set({ groupFilter: group }),

  relationshipFilter: 'all',
  setRelationshipFilter: (type) => set({ relationshipFilter: type }),

  // Panel
  panelOpen: false,
  setPanelOpen: (open) => set({ panelOpen: open }),

  // Search
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
}));

export default useStore;
