import { html, NavigationRegistry, appSettings, runNonessentialAnalysisOnAllStores, SEVERITY } from '../../index.js';
import { AlertMenu } from './bannerNotifications.js';
import { Dropdown } from './dropdown.js';
import { PriorityQueue } from '../../utils/priorityQueue.js';
import { viewportChrome } from '../../utils/useContainerSize.js';
import { createScrollHider } from '../../utils/scrollHider.js';

// Settings Menu Component
const SettingsMenuComponent = {
    inject: ['$modal', '$notify'],
    props: {
        darkMode: { type: Boolean, required: true },
        onlyEssentialAnalysis: { type: Boolean, required: true },
        toggleDarkMode: { type: Function, required: true },
        toggleEssentialAnalysis: { type: Function, required: true },
        arrangeDashboard: { type: Function, default: null },
        isAuthenticated: { type: Boolean, default: false }
    },
    emits: ['close-modal'],
    methods: {
        handleToggleAnalysis() {
            this.toggleEssentialAnalysis();
            this.$emit('close-modal');
        },
        handleToggleDarkMode() {
            this.toggleDarkMode();
            this.$emit('close-modal');
        },
        handleArrangeDashboard() {
            this.$emit('close-modal');
            this.arrangeDashboard?.();
        }
    },
    template: html`
        <div class="page-menu-items">
            <button @click="handleToggleAnalysis" 
                    :class="['page-menu-item', { 'red': onlyEssentialAnalysis }]">
                {{ onlyEssentialAnalysis ? 'Enable' : 'Disable' }} Advanced Analysis
            </button>
            <button @click="handleToggleDarkMode" 
                    class="page-menu-item">
                {{ darkMode ? 'Light' : 'Dark' }} Mode
            </button>
            <button v-if="arrangeDashboard" @click="handleArrangeDashboard" class="page-menu-item">
                Arrange Dashboard
            </button>
        </div>
    `
};

export const PrimaryNavComponent = {
    inject: ['$modal', '$notify', 'appContext'],
    props: {
        isMenuOpen: {
            type: Boolean,
            default: false
        },
        navigationItems: {
            type: Array,
            default: () => []
        },
        currentPath: {
            type: String,
            default: 'dashboard'
        },
        isAuthenticated: {
            type: Boolean,
            default: false
        },
        isAuthLoading: {
            type: Boolean,
            default: false
        },
        currentUser: {
            type: Object,
            default: () => null
        },
        // The app's banners for the alert button (app.js alertBanners)
        alertBanners: {
            type: Array,
            default: () => []
        }
    },
    components: { AlertMenu, Dropdown, SettingsMenuComponent },
    emits: [
        'toggle-menu',
        'navigate-to-path',
        'login',
        'logout'
    ],
    data() {
        const saved = localStorage.getItem('theme');
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return {
            scrollHider: createScrollHider(),
            darkMode: saved === 'dark' ? true : saved === 'light' ? false : prefersDark
        };
    },
    computed: {
        currentPage() {
            const cleanPath = this.currentPath.split('?')[0];
            return cleanPath.split('/')[0];
        },
        isDarkMode() {
            return this.darkMode;
        },
        logoSrc() {
            return this.isDarkMode ? 'assets/logoW.png' : 'assets/logo.png';
        },
        // Compact chrome: the nav collapses to the current page and a toggle (size model §4.10)
        isMobileView() {
            return viewportChrome.compact;
        },
        // Scrolling down hides the nav, except on a short screen (the nav is on the left edge)
        isHidden() {
            return this.scrollHider.hidden && !this.isMenuOpen && !viewportChrome.short;
        },
        onlyEssentialAnalysis() {
            return appSettings.onlyRunEssentialAnalysis;
        }
    },
    watch: {
        currentPath(newPath, oldPath) {
            // Extract base paths (without query params)
            const getBasePath = (path) => path.split('?')[0];
            const newBase = getBasePath(newPath);
            const oldBase = getBasePath(oldPath);
            
            // If actual path changed (not just params), show the navbar
            if (newBase !== oldBase) {
                this.scrollHider.show();
            }
        }
    },
    methods: {
        // Arrange Dashboard is offered on a dashboard with cards (pages are added from their menus)
        arrangeDashboardFn() {
            return this.currentPage === 'dashboard' && this.isAuthenticated && NavigationRegistry.dashboardRegistry.containers.length
                ? () => this.appContext.arrangeDashboard()
                : null;
        },
        updateAnalysisBanner() {
            const banners = this.$notify.getBanners('app') || [];
            const existingIndex = banners.findIndex(b => b.key === 'analysis-disabled');
            
            if (this.onlyEssentialAnalysis) {
                const banner = {
                    key: 'analysis-disabled',
                    severity: SEVERITY.warning,
                    message: 'Advanced analysis is disabled. Some features may not be available.',
                    visible: true,
                    dismissible: false,
                    action: {
                        label: 'Enable',
                        fn: () => {
                            this.toggleEssentialAnalysis();
                        }
                    }
                };
                
                if (existingIndex >= 0) {
                    banners[existingIndex] = banner;
                } else {
                    banners.push(banner);
                }
            } else {
                if (existingIndex >= 0) {
                    banners.splice(existingIndex, 1);
                }
            }
            
            this.$notify.setBanners('app', banners);
        },
        toggleEssentialAnalysis() {
            const wasEssentialOnly = appSettings.onlyRunEssentialAnalysis;
            appSettings.onlyRunEssentialAnalysis = !appSettings.onlyRunEssentialAnalysis;
            
            // Save to localStorage
            localStorage.setItem('essentialAnalysisOnly', appSettings.onlyRunEssentialAnalysis);
            
            if (wasEssentialOnly) {
                // Switching from essential-only to full analysis
                // Trigger nonessential analysis on all stores that have data
                //console.log('[Navigation] Enabling full analysis mode - triggering nonessential analysis');
                runNonessentialAnalysisOnAllStores();
            } else {
                // Switching from full to essential-only
                // Clear pending nonessential analysis tasks from queue
                //console.log('[Navigation] Enabling essential-only mode - clearing nonessential tasks');
                PriorityQueue.clearNonessentialAnalysis();
            }
            
            // Update banner after toggle
            this.updateAnalysisBanner();
        },
        toggleDarkMode() {
            this.darkMode = !this.darkMode;
            const theme = this.darkMode ? 'dark' : 'light';
            document.documentElement.dataset.theme = theme;
            localStorage.setItem('theme', theme);
        },
        handleNavClick(item) {
            // In mobile view: if menu is closed, open it first; if open, then navigate
            // In desktop view: always navigate
            if (this.isMobileView && !this.isMenuOpen) {
                this.$emit('toggle-menu');
            } else {
                this.$emit('navigate-to-path', item.path);
            }
        },
        handleClickOutside(event) {
            if (!this.isMenuOpen) return;
            const nav = this.$el.querySelector('nav');
            if (nav && !nav.contains(event.target)) {
                this.$emit('toggle-menu');
            }
        }
    },
    mounted() {
        const saved = localStorage.getItem('theme');
        if (saved) document.documentElement.dataset.theme = saved;
        document.addEventListener('mouseup', this.handleClickOutside);
        
        // Scrolling the page down hides the nav and scrolling up shows it (scrollHider). The page's
        // scroller is its frame body (a page's .container-content), or #app-content on the dashboard;
        // scrolling inside a dashboard card doesn't move it. A page with less than two nav heights to
        // scroll keeps it shown. Scroll events don't bubble: listen in the capture phase.
        this._scrollHandler = (event) => {
            const scroller = event.target;
            if (!(scroller instanceof Element)) return;
            if (scroller.id !== 'app-content' && !scroller.matches('.container:not(.dashboard-card) .container-content')) return;
            const navbarHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navbar-height'));
            if (scroller.scrollHeight - scroller.clientHeight < navbarHeight * 2) {
                this.scrollHider.show();
            } else {
                this.scrollHider.update(scroller.scrollTop);
            }
        };
        document.addEventListener('scroll', this._scrollHandler, { capture: true, passive: true });
        
        // Initialize banner state
        this.updateAnalysisBanner();
    },
    beforeUnmount() {
        document.removeEventListener('mouseup', this.handleClickOutside);
        document.removeEventListener('scroll', this._scrollHandler, { capture: true });
        this._scrollHandler = null;
    },
    template: html`
        <header>
            <nav 
                :class="{ 'open': isMenuOpen, 'hidden': isHidden }"
                >
                <a @click.prevent="$emit('navigate-to-path', 'dashboard');">
                    <img :src="logoSrc" alt="Top Shelf Exhibits" />
                </a>

                <span id="navbar">
                    <template v-if="isAuthenticated">
                        <a v-for="item in navigationItems" 
                           :key="item.path"
                           :class="{ 'active': currentPage === item.path }"
                           @click.prevent="handleNavClick(item)">
                            {{ item.title }}
                        </a>
                    </template>
                    
                    <div class="button-bar">
                        <button v-if="!isAuthenticated" 
                                @click="$emit('login')" 
                                :disabled="isAuthLoading"
                                class="login-out-button active">
                            {{ isAuthLoading ? 'Loading...' : 'Login' }}
                        </button>
                        <button v-else 
                                @click="$emit('logout')" 
                                :disabled="isAuthLoading"
                                class="login-out-button">
                            {{ isAuthLoading ? 'Logging out...' : 'Logout (' + (currentUser?.name || '') + ')' }}
                        </button>
                        <Dropdown icon="more_vert" title="Settings" button-class="button-symbol" menu-class="page-menu" v-slot="{ close }">
                            <SettingsMenuComponent
                                :dark-mode="darkMode"
                                :only-essential-analysis="onlyEssentialAnalysis"
                                :toggle-dark-mode="toggleDarkMode"
                                :toggle-essential-analysis="toggleEssentialAnalysis"
                                :arrange-dashboard="arrangeDashboardFn()"
                                :is-authenticated="isAuthenticated"
                                @close-modal="close" />
                        </Dropdown>
                    </div>
                </span>

                <!-- The app's alerts: outside the links, so they stay in view when the nav collapses -->
                <transition name="grow"><span v-if="isAuthenticated && alertBanners.length" class="grow nav-alerts"><AlertMenu :banners="alertBanners" scope="app" /></span></transition>
                <button class="nav-toggle button-symbol white" @click="$emit('toggle-menu')">
                    <span v-if="isMenuOpen" class="material-symbols-outlined">close</span>    
                    <slot v-else>☰</slot>
                </button>
            </nav>
        </header>
    `
};


/**
 * The page's title as a breadcrumb (frame-and-controls-plan "Visual language"). The full trail:
 * each ancestor a link, the current page selected (the lighter blue, underlined). `compact` (the
 * medium and narrow tiers): ← to the parent, then the current page as a plain title. A dashboard
 * card: its name alone, a plain title.
 */
export const BreadcrumbComponent = {
    props: {
        containerPath: {
            type: String,
            default: ''
        },
        title: {
            type: String,
            default: ''
        },
        cardStyle: {
            type: Boolean,
            default: false
        },
        compact: {
            type: Boolean,
            default: false
        }
    },
    emits: ['navigate-to-path'],
    computed: {
        // Extract clean path without query parameters for breadcrumb display
        cleanPath() {
            if (!this.containerPath) return '';
            return this.containerPath.split('?')[0];
        },
        pathSegments() {
            if (!this.cleanPath) return [];
            return this.cleanPath.split('/').filter(segment => segment.length > 0);
        },
        pathSegmentsWithNames() {
            // Dependency on routeRegistrationVersion.value ensures re-evaluation when routes register
            const _versionDependency = NavigationRegistry.routeRegistrationVersion.value;
            
            if (!this.pathSegments.length) return [];
            
            return this.pathSegments.map((segment, index) => {
                const cumulativePath = this.pathSegments.slice(0, index + 1).join('/');
                return {
                    id: segment,
                    name: this.getSegmentName(cumulativePath),
                    index: index,
                    path: cumulativePath
                };
            });
        },
        displayTitle() {
            if (this.containerPath) {
                // For dashboard cards, use dashboard title; for regular breadcrumbs, use display name
                if (this.cardStyle) {
                    return NavigationRegistry.getDisplayName(this.containerPath,true);
                } else {
                    if (this.pathSegmentsWithNames.length === 0) return this.title;
                    return this.pathSegmentsWithNames[this.pathSegmentsWithNames.length - 1].name;
                }
            }
            return this.title;
        },
        canGoBack() {
            if (this.pathSegments.length <= 1) return false;
            
            // Don't allow going back if the parent path would be 'dashboard'
            const parentSegments = this.pathSegments.slice(0, -1);
            if (parentSegments.length === 1 && parentSegments[0] === 'dashboard') {
                return false;
            }
            
            return true;
        },
        parentPath() {
            if (this.pathSegments.length <= 1) return '';
            return this.pathSegments.slice(0, -1).join('/');
        },
        parentName() {
            return this.pathSegmentsWithNames.length > 1 ? this.pathSegmentsWithNames[this.pathSegmentsWithNames.length - 2].name : '';
        },
        // The whole trail in words, the plain title's tooltip
        trailText() {
            return this.pathSegmentsWithNames.map(segment => segment.name).join(' / ');
        }
    },
    methods: {
        /**
         * Get human-readable name for a segment, building it if not found
         * @param {string} segmentId - The segment identifier
         */
        getSegmentName(segmentId) {
            // Try to get from NavigationRegistry
            let registryName = NavigationRegistry.getDisplayName(segmentId);
            if (registryName !== 'Unknown') {
                return registryName;
            }
            
            // Auto-generate name if not found
            return segmentId.charAt(0).toUpperCase() + segmentId.slice(1);
        },
        // A path as a link's address (the hash route: spaces as +), so links open in a new tab
        href(path) {
            return `#${path.replace(/ /g, '+')}`;
        },
        go(path) {
            this.$emit('navigate-to-path', path);
        }
    },
    template: html`
        <nav v-if="containerPath" class="breadcrumb-nav" aria-label="Breadcrumb">
            <span v-if="cardStyle" class="breadcrumb-current" :title="trailText">{{ displayTitle }}</span>
            <div v-else-if="compact" class="breadcrumb-path">
                <a v-if="canGoBack" class="button-symbol white" :href="href(parentPath)" :title="'Back to ' + parentName" @click.prevent="go(parentPath)">
                    <span class="material-symbols-outlined">arrow_back</span>
                </a>
                <span class="breadcrumb-current" :title="trailText">{{ displayTitle }}</span>
            </div>
            <div v-else class="breadcrumb-path">
                <template v-for="(segment, index) in pathSegmentsWithNames" :key="segment.id">
                    <span v-if="index === pathSegmentsWithNames.length - 1" class="breadcrumb-segment active" aria-current="page">{{ segment.name }}</span>
                    <template v-else>
                        <a class="breadcrumb-segment" :href="href(segment.path)" @click.prevent="go(segment.path)">{{ segment.name }}</a>
                        <span class="breadcrumb-separator">/</span>
                    </template>
                </template>
            </div>
        </nav>
        <h2 v-else-if="title">{{ displayTitle }}</h2>
    `
};


/**
 * Standard Vue component for dashboard toggle functionality: add or remove the page. On the
 * dashboard, and right after the page is added from its menu, it is a bar with Arrange Dashboard
 * (arrange mode: cards are moved and resized there, dashboardComponents.js) and Remove.
 */
export const DashboardToggleComponent = {
    props: {
        containerPath: String,
        containerType: String,
        currentSegment: String,
        title: String
    },
    inject: ['appContext'],
    emits: ['close-modal'],
    inheritAttrs: false,
    data() {
        // The menu is built each time it opens, so this is only set by an add in this opening
        return { justAdded: false };
    },
    computed: {
        registry() {
            return NavigationRegistry.dashboardRegistry;
        },
        isOnDashboard() {
            return this.registry.has(this.containerPath);
        },
        // On the dashboard but not drawn: no room when it was read (older, larger dashboards)
        isHidden() {
            return this.isOnDashboard && !this.registry.getPlaced(this.containerPath);
        },
        canAdd() {
            return !this.registry.isFull;
        },
        showArrangeBar() {
            return this.isOnDashboard && (this.appContext.currentPage === 'dashboard' || this.justAdded);
        }
    },
    methods: {
        async add() {
            if (!this.canAdd) return;
            this.justAdded = await this.registry.add(this.containerPath);
        },
        async remove() {
            this.justAdded = false;
            await this.registry.remove(this.containerPath);
        },
        arrange() {
            this.$emit('close-modal');
            this.appContext.arrangeDashboard();
        }
    },
    template: html`
        <p v-if="isHidden" class="card yellow">
            Not shown: the dashboard is full. Make room in Arrange Dashboard to show it.
        </p>
        <div v-if="showArrangeBar" class="button-bar">
            <button @click="arrange" class="blue">Arrange Dashboard</button>
            <button @click="remove" class="red">Remove</button>
        </div>
        <button v-else-if="isOnDashboard" @click="remove" class="red">Remove from Dashboard</button>
        <button v-else
            @click="add"
            :disabled="!canAdd"
            :title="canAdd ? '' : 'The dashboard is full: remove or shrink a card first'"
            :class="{ green: canAdd }">
            {{ canAdd ? 'Add to Dashboard' : 'Dashboard Full' }}
        </button>
    `
};
