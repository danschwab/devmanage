import { html, statusColor, SEVERITY } from '../../index.js';
import { Dropdown } from './dropdown.js';

/**
 * Dismiss a banner: a banner in the bus is removed from it (which triggers its watchers, such as
 * the bookmark save); a static one is hidden in the bus's per-scope dismissals, so every
 * BannerNotifications drawing that scope hides it.
 */
function dismissBanner(notify, scope, key) {
    const current = notify.getBanners(scope) || [];
    if (current.some(b => b.key === key)) {
        notify.setBanners(scope, current.filter(b => b.key !== key));
    } else {
        notify.dismiss(scope, key);
    }
}


// A banner's place among the severities, most urgent first (data_management/utils/severity.js)
const severityRank = (banner) => {
    const order = Object.values(SEVERITY);
    const rank = order.indexOf(banner.severity);
    return rank < 0 ? order.length : rank;
};

/**
 * AlertMenu — an alert button with the count, in the most urgent banner's colour and symbol (a
 * warning sign for red, orange and yellow, else information), that drops down the banners as a
 * stack. The page bar shows one for its banners once they have scrolled out of view; the app bar
 * for the app's banners.
 */
export const AlertMenu = {
    components: { Dropdown },
    props: {
        banners: { type: Array, default: () => [] },
        scope: { type: String, required: true }
    },
    computed: {
        worst() {
            return [...this.banners].sort((a, b) => severityRank(a) - severityRank(b))[0] || {};
        },
        color() {
            return statusColor(this.worst) || 'white';
        },
        icon() {
            return ['red', 'orange', 'yellow'].includes(this.color) ? 'warning' : 'info';
        }
    },
    template: html`
        <Dropdown :button-class="['alert-button', color]" :icon="icon" :label="String(banners.length)"
                  :title="banners.length + (banners.length === 1 ? ' alert' : ' alerts')" menu-class="alert-menu">
            <BannerNotifications :banners="banners" :scope="scope" :report="false" />
        </Dropdown>
    `
};



/**
 * BannerNotifications — renders a stack of status banners above table content.
 *
 * Each banner is an object with the shape:
 *   {
 *     key:       String   — unique key used for v-for and interval tracking
 *     severity:  String   — SEVERITY ('critical', 'warning', 'info', ...); its colour comes from
 *                            application/utils/severity.js. Omit it for a plain banner.
 *     message:   String   — text to display
 *     visible:   Boolean  — whether to render this banner
 *     dismissible?: Boolean — whether the dismiss button is enabled (default true)
 *     poll?: {            — optional: while visible, call fn on a recurring interval
 *       fn:          Function  — async function to call
 *       intervalMs:  Number   — interval in milliseconds
 *     }
 *   }
 *
 * Polling lifecycle:
 *   - An interval is started the first time a banner with `poll` becomes visible.
 *   - The interval is stopped when the banner is no longer visible or the component unmounts.
 *   - Intervals are never duplicated — reconciliation runs on every banners change.
 *
 * Corner tray: banners scrolled above their scrolling parent's top are reported to the
 * notification bus, and NotificationBubbleOverlay shows them as bubbles. `collapsed` draws
 * nothing and reports every visible banner, so they go straight to the tray (the dashboard
 * without a notices card).
 *
 * Slot `empty`: drawn instead when no banner is visible (the notices page's "No notices").
 */
let _instanceCount = 0;

export const BannerNotifications = {
    inject: ['$modal', '$notify'],
    props: {
        banners: {
            type: Array,
            default: () => []
        },
        scope: {
            type: String,
            default: 'default'
        },
        collapsed: {
            type: Boolean,
            default: false
        },
        // Off for a list inside an alert menu: it never reports itself scrolled out
        report: {
            type: Boolean,
            default: true
        }
    },
    data() {
        return {
            bannersScrolledOut: false
        };
    },
    created() {
        this._reportKey = `${this.scope}#${++_instanceCount}`;
        // Store interval IDs outside Vue reactivity — they are implementation detail, not state.
        this._pollIntervals = {};
        // The element whose scrolling last moved these banners (#app-content, or a dashboard
        // card's content). A page's banners move between the two when a card is expanded, so
        // it is taken from the scroll event rather than found once.
        this._scrollParentEl = null;
        this._boundScrollHandler = (event) => {
            const target = event.target;
            if (target instanceof Element && this.$el && target.contains(this.$el)) {
                this._scrollParentEl = target;
                this.checkBannersVisibility();
            }
        };
    },
    mounted() {
        // Scroll events don't bubble: listen in the capture phase for every scrolling element
        document.addEventListener('scroll', this._boundScrollHandler, { capture: true, passive: true });
        this.$nextTick(() => this.checkBannersVisibility());
    },
    beforeUnmount() {
        document.removeEventListener('scroll', this._boundScrollHandler, { capture: true });
        Object.values(this._pollIntervals).forEach(id => clearInterval(id));
        this._pollIntervals = {};
        this.$notify.setScrolledOut(this._reportKey, this.scope, false);
    },
    computed: {
        visibleBanners() {
            return this.banners.filter(b => b.visible && !this.$notify.isDismissed(this.scope, b.key));
        },
        // What this instance reports to the corner tray
        trayReport() {
            const out = this.report && (this.collapsed || this.bannersScrolledOut);
            return { out, banners: out ? this.visibleBanners : [] };
        }
    },
    watch: {
        banners: {
            handler(newBanners) {
                // Clear dismissed state for any banner that is no longer visible,
                // so it will re-show if its condition becomes true again.
                for (const banner of newBanners) {
                    if (!banner.visible) this.$notify.undismiss(this.scope, banner.key);
                }
                this._reconcilePolling(newBanners);
            },
            deep: true,
            immediate: true
        },
        visibleBanners() {
            // Re-check visibility when visible banners change
            this.$nextTick(() => this.checkBannersVisibility());
        },
        collapsed() {
            this.$nextTick(() => this.checkBannersVisibility());
        },
        trayReport: {
            handler({ out, banners }) {
                // Report scroll state to the global notification bus
                this.$notify.setScrolledOut(this._reportKey, this.scope, out, banners);
            },
            immediate: true
        }
    },
    methods: {
        checkBannersVisibility() {
            // Only check if we have visible banners and a valid DOM element
            if (this.collapsed || !this.$el || !this.visibleBanners.length) {
                this.bannersScrolledOut = false;
                return;
            }
            
            // Find banner elements within this component's wrapper
            let bannerElements = [];
            try {
                bannerElements = Array.from(this.$el.querySelectorAll('.banner-notification'));
            } catch (e) {
                // If querySelectorAll fails, reset scroll state and return
                this.bannersScrolledOut = false;
                return;
            }
            
            if (bannerElements.length === 0) {
                this.bannersScrolledOut = false;
                return;
            }
            
            // Check the last banner's position (if all banners are scrolled out, the last one will be)
            const lastBanner = bannerElements[bannerElements.length - 1];
            const rect = lastBanner.getBoundingClientRect();
            
            // Scrolled out once the bottom is above the scrolling parent's top: the viewport top
            // for #app-content (fixed at the top of the window), the card's top in a dashboard card
            const parentTop = this._scrollParentEl?.isConnected
                ? Math.max(0, this._scrollParentEl.getBoundingClientRect().top)
                : 0;
            this.bannersScrolledOut = rect.bottom < parentTop;
        },

        dismiss(key) {
            dismissBanner(this.$notify, this.scope, key);
        },

        _reconcilePolling(banners) {
            if (!this._pollIntervals) this._pollIntervals = {};
            const activeKeys = new Set();

            for (const banner of banners) {
                if (banner.visible && banner.poll) {
                    activeKeys.add(banner.key);
                    if (!this._pollIntervals[banner.key]) {
                        this._pollIntervals[banner.key] = setInterval(
                            () => banner.poll.fn(),
                            banner.poll.intervalMs
                        );
                    }
                }
            }

            // Clear intervals for banners that are no longer visible or no longer have poll config.
            for (const key of Object.keys(this._pollIntervals)) {
                if (!activeKeys.has(key)) {
                    clearInterval(this._pollIntervals[key]);
                    delete this._pollIntervals[key];
                }
            }
        },
        statusColor
    },
    template: html`
        <div v-if="visibleBanners.length && !collapsed" class="banner-notifications-container stack">
            <transition-group name="expand">
                <template v-for="banner in visibleBanners" :key="banner.key">
                    <div :class="['banner-notification', 'card', statusColor(banner)]" style="display: flex; align-items: center; justify-content: space-between; gap: var(--padding-sm);">
                        <span style="white-space: pre-wrap; overflow-wrap: break-word;">{{ banner.message }}</span>
                        <div v-if="banner.action && banner.dismissible !== false" class="button-bar">
                            <button
                                @click="banner.action.fn()"
                                :class="[statusColor(banner)]"
                            >{{ banner.action.label }}</button>
                            <button
                                @click="dismiss(banner.key)"
                                title="Dismiss"
                                :class="['button-symbol', statusColor(banner)]"
                            ><span class="material-symbols-outlined">close</span></button>
                        </div>
                        <slot v-else>
                            <button
                                v-if="banner.action"
                                @click="banner.action.fn()"
                                :class="[statusColor(banner)]"
                            >{{ banner.action.label }}</button>
                            <button
                                v-if="banner.dismissible !== false"
                                @click="dismiss(banner.key)"
                                title="Dismiss"
                                :class="['button-symbol', statusColor(banner)]"
                            ><span class="material-symbols-outlined">close</span></button>
                        </slot>
                    </div>
                </template>
            </transition-group>
        </div>
        <slot v-else-if="!collapsed" name="empty"></slot>
    `
};

// Defined above BannerNotifications, which its menu draws
AlertMenu.components.BannerNotifications = BannerNotifications;
