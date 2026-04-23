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
const useStore = create((set) => ({
  // Data
  storyData: null,
  setStoryData: (data) => set({ storyData: data }),

  // Selection
  selectedNode: null,
  setSelectedNode: (node) => set({ selectedNode: node }),

  hoveredNode: null,
  setHoveredNode: (node) => set({ hoveredNode: node }),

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
