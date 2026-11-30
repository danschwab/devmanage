import { html } from '../../utils/template-helpers.js';

let dropdownCount = 0;

/**
 * Dropdown: a button and the menu it opens (frame-and-controls-plan "Controls"). The menu is a
 * `popover`: it sits in the top layer, and an outside click or Esc closes it. It is placed under its
 * button, right-aligned (above it with `up`), and kept on screen once its size is known.
 *
 * The menu's content renders only while it's open, so menu components mount fresh each time, as
 * they did in a modal. An element with `data-close` closes it when clicked; the default slot also
 * gets `close` (menu components emit close-modal, which the page passes to it).
 *
 * Slot `button`: drawn inside the button after the icon and label.
 */
export const Dropdown = {
    name: 'Dropdown',
    inheritAttrs: false,
    props: {
        icon: { type: String, default: '' },
        label: { type: String, default: '' },
        title: { type: String, default: '' },
        buttonClass: { type: [String, Array, Object], default: 'button-symbol white' },
        menuClass: { type: String, default: '' },
        up: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false }
    },
    data() {
        return { id: `dropdown-${++dropdownCount}`, isOpen: false };
    },
    methods: {
        open() { this.$refs.menu?.showPopover?.(); },
        close() { this.$refs.menu?.hidePopover?.(); },
        beforeToggle(event) {
            this.isOpen = event.newState === 'open';
            if (!this.isOpen) return;
            const button = this.$refs.button.getBoundingClientRect();
            const menu = this.$refs.menu.style;
            menu.left = 'auto';
            menu.right = `${Math.max(8, window.innerWidth - button.right)}px`;
            menu.top = this.up ? 'auto' : `${button.bottom + 4}px`;
            menu.bottom = this.up ? `${window.innerHeight - button.top + 4}px` : 'auto';
        },
        // Once drawn: keep it on screen
        afterToggle(event) {
            if (event.newState !== 'open') return;
            const el = this.$refs.menu;
            const rect = el.getBoundingClientRect();
            if (rect.left < 8) { el.style.right = 'auto'; el.style.left = '8px'; }
            if (!this.up && rect.bottom > window.innerHeight - 8) {
                const button = this.$refs.button.getBoundingClientRect();
                el.style.top = `${Math.max(8, button.top - rect.height - 4)}px`;
            }
        },
        onMenuClick(event) {
            if (event.target.closest?.('[data-close]')) this.close();
        }
    },
    template: html`
        <button ref="button" type="button" :class="buttonClass" :popovertarget="id" :title="title" :aria-label="title || label" :disabled="disabled" v-bind="$attrs">
            <span v-if="icon" class="material-symbols-outlined">{{ icon }}</span><span v-if="label">{{ label }}</span><slot name="button"></slot>
        </button>
        <div ref="menu" :id="id" popover class="dropdown-menu" :class="menuClass" @beforetoggle="beforeToggle" @toggle="afterToggle" @click="onMenuClick">
            <slot v-if="isOpen" :close="close"></slot>
        </div>
    `
};
