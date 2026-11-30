import { html, BreadcrumbComponent, NavigationRegistry, BannerNotifications, SEVERITY, offsetToISO, parseDate, toUSDateString } from '../../index.js';
import { AlertMenu } from './bannerNotifications.js';
import { PageNoteComponent } from './pageNoteComponent.js';
import { Dropdown } from './dropdown.js';
import { URLRouter } from '../../utils/urlRouter.js';
import { useContainerSize } from '../../utils/useContainerSize.js';
import { printState } from '../../utils/printing.js';

/**
 * The page frame (frame-and-controls-plan "Frame"): the page bar, then the page's content.
 *
 * The page bar has two groups. The title: the breadcrumb (the full trail at the wide tier, else
 * the page with ← to its parent; a dashboard card's name alone) and the page's related links. The
 * tools: the page's alert button (its banners once they have scrolled out of view), the Edit
 * toggle when the page edits (frame.edit), and ☰, the page menu: the section's registered menu,
 * then the shared tools. When both groups don't fit, the tools take a second line.
 *
 * Pages reach the frame through the injected `frame` object: `frame.edit` (set by a page that
 * edits) draws the Edit toggle.
 */
export const ContainerComponent = {
    components: {
        BreadcrumbComponent,
        PageNoteComponent,
        BannerNotifications,
        AlertMenu,
        Dropdown
    },
    props: {
        containerId: {
            type: String,
            required: true
        },
        containerType: {
            type: String,
            default: 'default'
        },
        title: {
            type: String,
            default: ''
        },
        containerPath: {
            type: String,
            default: ''
        },
        // A dashboard card: fills its cell, and its header has an expand button instead of the
        // page actions (bookmark, share)
        cardStyle: {
            type: Boolean,
            default: false
        },
        // Off for a dashboard card without a header (DashboardCell decides)
        showHeader: {
            type: Boolean,
            default: true
        },
        // No box of its own: the content sits straight in its place (the notices card)
        bare: {
            type: Boolean,
            default: false
        }
    },
    inject: ['hamburgerMenuRegistry', '$modal', '$notify', 'appContext'],
    provide() {
        return {
            // Provide navigation parameters to child components
            navigationParameters: () => this.navigationParameters,
            frame: this.frame
        };
    },
    data() {
        return {
            // Shared with the page: edit ({ active, locked, setMode, ... }) draws the Edit toggle;
            // card says it's a dashboard card (which never edits); editBarTarget is where the page's
            // table teleports its edit bar (the bottom of the frame)
            frame: Vue.reactive({ edit: null, card: this.cardStyle, editBarTarget: null, theme: '' }),
            // The sideways cue: the frame body has more to scroll on that side
            moreLeft: false,
            moreRight: false
        };
    },
    created() {
        this._size = useContainerSize();
    },
    mounted() {
        this._size.observe(this.$el);
        this.frame.editBarTarget = this.$refs.editBar;
        // The body's scroll width changes as its content loads: re-measure when it or any child resizes
        this._edgeObserver = new ResizeObserver(() => this.measureEdges());
        this._edgeObserver.observe(this.$refs.body);
        Array.from(this.$refs.body.children).forEach(child => this._edgeObserver.observe(child));
    },
    updated() {
        Array.from(this.$refs.body?.children || []).forEach(child => this._edgeObserver?.observe(child));
    },
    watch: {
        cardStyle(card) {
            this.frame.card = card;
        }
    },
    beforeUnmount() {
        this._size.stop();
        this._edgeObserver?.disconnect();
    },
    computed: {
        // The frame's size tier; a dashboard card is always narrow, like a phone
        tier() {
            return this.cardStyle ? 'narrow' : this._size.tier.value;
        },
        // Related links sit beside the breadcrumb, except at the narrow tier (then in ☰ Navigate)
        linksInline() {
            return this.tier !== 'narrow';
        },
        // The page's related pages, as its section's menu declares them ({ label, path })
        relatedLinks() {
            if (!this.containerPath) return [];
            const cleanPath = this.containerPath.split('?')[0];
            return this.hamburgerMenuRegistry.getMenuConfig(this.containerType, cleanPath).links?.(cleanPath) || [];
        },
        // The page's banners that have scrolled out of view: the page bar's alert button
        pageAlerts() {
            return this.$notify.getAllScrolledOutBanners().filter(b => b._scope === this.containerPath);
        },
        // A page's own actions, in its page menu's Tools
        pageActions() {
            if (this.cardStyle || !this.containerPath) return [];
            return [
                { key: 'print', icon: 'print', label: 'Print', fn: () => window.print() },
                { key: 'bookmark', icon: 'bookmark', label: 'Bookmark', fn: this.bookmarkContainer },
                { key: 'share', icon: 'share', label: 'Share Link', fn: this.shareContainer }
            ];
        },
        // The page's name, as its breadcrumb reads ("Inventory / Furniture")
        pathText() {
            void NavigationRegistry.routeRegistrationVersion.value; // pages register their routes late
            const segments = this.containerPath.split('/').filter(s => s.length > 0);
            return segments.map((_, i) => NavigationRegistry.getDisplayName(segments.slice(0, i + 1).join('/'))).join(' / ');
        },
        currentParams() {
            return NavigationRegistry.getParametersForContainer(this.containerPath, this.appContext.currentPath);
        },
        // The page's parameters in words ("from 01/10/2025 to 06/30/2025, calendar"), or ''
        paramText() {
            // A date filter's value: a day offset from today or an ISO date, else (a show) as it is
            const dateText = (value) => {
                const iso = offsetToISO(value);
                return (iso && toUSDateString(parseDate(iso))) || String(value);
            };
            const parts = [];
            for (const [key, val] of Object.entries(this.currentParams)) {
                if (key === 'dateFilters' && Array.isArray(val)) {
                    val.filter(f => f.value !== undefined && f.value !== null && f.value !== '').forEach(f => {
                        const column = f.column && f.column !== 'Date' ? `${f.column} ` : '';
                        const word = f.type === 'after' ? 'from ' : f.type === 'before' ? 'to ' : '';
                        parts.push(`${column}${word}${dateText(f.value)}`);
                    });
                } else if (key === 'textFilters' && Array.isArray(val)) {
                    val.forEach(f => Array.isArray(f.values) && parts.push(...f.values.map(String)));
                } else if (typeof val !== 'object') {
                    parts.push(String(val));
                }
            }
            return parts.join(', ');
        },
        // Re-read when printing starts, so a page left open shows the day it was printed
        printedOn() {
            void printState.active;
            return new Date().toLocaleDateString();
        },
        // The section's menu components and their props, drawn in ☰
        pageMenu() {
            return this.hamburgerMenuRegistry.getMenuComponent(this.containerType, this.containerPath);
        },
        // Get navigation parameters from NavigationRegistry
        navigationParameters() {
            return NavigationRegistry.getNavigationParameters(this.containerPath);
        },
        containerBanners() {
            return this.$notify.getBanners(this.containerPath);
        }
    },
    methods: {
        // The sideways cue, in every browser (Firefox's overlay scrollbars hide unless the system shows
        // them): frozen columns cast a shadow on the side with more to scroll
        measureEdges() {
            const body = this.$refs.body;
            if (!body) return;
            this.moreLeft = body.scrollLeft > 0;
            this.moreRight = body.scrollLeft < body.scrollWidth - body.clientWidth - 1;
        },
        // A path as a link's address (the hash route), so links open in a new tab and copy
        href(path) {
            return `#${URLRouter.shareableHash(path)}`;
        },
        go(path) {
            this.$emit('navigate-to-path', path);
        },
        // The Edit toggle. A dashboard card never edits: Edit opens its page in edit mode.
        toggleEdit() {
            const edit = this.frame.edit;
            if (this.cardStyle) {
                const cleanPath = this.containerPath.split('?')[0];
                this.go(NavigationRegistry.buildPath(cleanPath, { ...this.currentParams, edit: true }));
                return;
            }
            edit.setMode(!edit.active);
        },
        expandContainer() {
            this.$emit('expand-container', {
                path: this.containerPath,
                containerPath: this.containerPath,
                title: this.title
            });
        },
        async shareContainer() {
            // Construct the full URL
            const fullUrl = `${window.location.origin}${window.location.pathname}#${URLRouter.shareableHash(this.containerPath)}`;
            
            // Copy to clipboard
            navigator.clipboard.writeText(fullUrl).then(() => {
                // Show modal with the link
                this.$modal.confirm(
                    `Link copied to clipboard\n\nSend to anyone with a topshelfexhibits.com email\n\n${fullUrl}`,
                    () => {
                        // Ok button - just close the modal
                    },
                    async () => {
                        // Shorten Link button
                        try {
                            this.$modal.alert('Creating shortened link...', 'Please wait');
                            
                            const shortHash = await URLRouter.createShortHash(this.containerPath);
                            const shortUrl = `${window.location.origin}${window.location.pathname}#${shortHash}`;
                            
                            // Copy shortened URL to clipboard
                            await navigator.clipboard.writeText(shortUrl);
                            this.$modal.confirm(
                                `Shortened link copied to clipboard\n\nSend to anyone with a topshelfexhibits.com email\n\n${shortUrl}`,
                                () => {
                                    // Ok button - just close the modal
                                },
                                undefined,
                                'Share Link'
                            );
                        } catch (err) {
                            console.error('Failed to create or copy shortened link:', err);
                            this.$modal.alert('Failed to create shortened link', 'Error');
                        }
                    },
                    'Share Link',
                    'Ok',
                    'Shorten Link'
                );
            }).catch(err => {
                console.error('Failed to copy link:', err);
                this.$modal.alert('Failed to copy link to clipboard', 'Error');
            });
        },
        bookmarkContainer() {
            const currentParams = this.currentParams;
            const bookmarkPath = Object.keys(currentParams).length > 0
                ? NavigationRegistry.buildPath(this.containerPath, currentParams)
                : this.containerPath;
            const pathText = this.pathText;
            const paramSuffix = this.paramText ? ` (${this.paramText})` : '';

            // Store reference to appContext for the action callback (stable across re-renders)
            const appCtx = this.appContext;
            
            // Create a blue notification with action to navigate back to this path
            const bannerKey = `bookmark-${Date.now()}`;
            const bookmarkBanner = {
                key: bannerKey,
                severity: SEVERITY.info,
                message: `Page bookmarked: ${pathText}${paramSuffix}`,
                visible: true,
                dismissible: true,
                bookmarkTarget: bookmarkPath,
                action: {
                    label: 'Return',
                    fn: () => {
                        appCtx.navigateToPath(bookmarkPath);
                    }
                }
            };
            
            // Push to app-level notification bus (scope: 'app')
            const currentBanners = this.$notify.getBanners('app') || [];
            this.$notify.setBanners('app', [...currentBanners, bookmarkBanner]);
        }
    },
    template: html `
        <div class="container" :class="[{ 'dashboard-card': cardStyle, bare }, frame.theme ? 'theme-' + frame.theme : '']">
            <div v-if="showHeader" class="container-header page-bar">
                <div class="bar-title">
                    <BreadcrumbComponent
                        :container-path="containerPath"
                        :title="title"
                        :card-style="cardStyle"
                        :compact="tier !== 'wide'"
                        @navigate-to-path="go" />
                    <span v-if="linksInline && relatedLinks.length" class="related-links">
                        <a v-for="link in relatedLinks" :key="link.path" :href="href(link.path)" @click.prevent="go(link.path)">{{ link.label }}</a>
                    </span>
                </div>
                <div class="bar-tools">
                    <transition name="grow"><span v-if="pageAlerts.length" class="grow"><AlertMenu :banners="pageAlerts" :scope="containerPath" /></span></transition>
                    <!-- The page's actions, one bar: the Edit toggle (or Locked) and ☰ -->
                    <div class="button-bar page-actions">
                        <template v-if="frame.edit">
                            <button v-if="frame.edit.locked" type="button" class="white edit-toggle" :class="{ 'button-symbol': tier === 'narrow' }"
                                    :title="frame.edit.locked" @click="frame.edit.showLock()">
                                <span class="material-symbols-outlined">lock</span><span v-if="tier !== 'narrow'">Locked</span>
                            </button>
                            <button v-else type="button" class="white edit-toggle" :class="{ 'edit-on': frame.edit.active, 'button-symbol': tier === 'narrow' }"
                                    :aria-pressed="!!frame.edit.active" :disabled="!!frame.edit.blocked"
                                    :title="frame.edit.blocked || (frame.edit.active ? 'Leave edit mode' : cardStyle ? 'Edit (opens the page)' : 'Edit')"
                                    @click="toggleEdit">
                                <span class="material-symbols-outlined">edit</span><span v-if="tier !== 'narrow'">Edit</span>
                            </button>
                        </template>
                        <Dropdown icon="menu" title="Page Menu" menu-class="page-menu" v-slot="{ close }">
                            <template v-if="!linksInline && relatedLinks.length">
                                <h4 class="menu-heading">Navigate</h4>
                                <div class="stack">
                                    <a v-for="link in relatedLinks" :key="link.path" class="menu-link" :href="href(link.path)" @click.prevent="close(); go(link.path)">{{ link.label }}</a>
                                </div>
                            </template>
                            <component v-for="(component, index) in pageMenu.components" :key="index" :is="component" v-bind="pageMenu.props" @close-modal="close" />
                            <template v-if="pageActions.length">
                                <h4 class="menu-heading">Tools</h4>
                                <div class="stack">
                                    <button v-for="action in pageActions" :key="action.key" type="button" class="white" data-close @click="action.fn">
                                        <span class="material-symbols-outlined">{{ action.icon }}</span>{{ action.label }}
                                    </button>
                                </div>
                            </template>
                        </Dropdown>
                    </div>
                    <a v-if="cardStyle" class="button-symbol white" :href="href(containerPath)" title="Open the page" @click.prevent="expandContainer">
                        <span class="material-symbols-outlined">expand_content</span>
                    </a>
                </div>
            </div>

            <!-- The print frame: a real table, so the browser repeats its heading row (the print
                 header) at the top of every printed page; Chrome repeats only a real table's. Its
                 cells are divs, so the stylesheet's "td ..." rules don't reach the page. On screen it
                 lays out as if it weren't there (styles.css, .print-frame). -->
            <table class="print-frame">
                <thead v-if="!cardStyle && containerPath">
                    <tr><div class="print-frame-cell">
                        <div class="print-page-header">
                            <img src="assets/logo.png" alt="Top Shelf Exhibits" class="print-logo" />
                            <div class="print-title">
                                <h1>{{ pathText }}</h1>
                                <p v-if="paramText">{{ paramText }}</p>
                            </div>
                            <p class="print-date">Printed {{ printedOn }}</p>
                        </div>
                    </div></tr>
                </thead>
                <tbody>
                    <tr><div class="print-frame-cell">
                        <div ref="body" class="content container-content" :class="{ 'more-left': moreLeft, 'more-right': moreRight }" @scroll.passive="measureEdges">
                            <PageNoteComponent v-if="containerPath" :container-path="containerPath" />
                            <BannerNotifications :banners="containerBanners" :scope="containerPath" />
                            <slot name="content">
                                <div class="content">
                                    <div class="card red">
                                        <p>nothing found at "{{ containerPath }}"</p>
                                    </div>
                                </div>
                            </slot>
                        </div>
                    </div></tr>
                </tbody>
            </table>
            <!-- The edit bar's place (edit mode only): the page's table teleports it here -->
            <div ref="editBar" class="edit-bar-target"></div>
        </div>
    `
};

