import { html, NavigationRegistry, modalManager, undoRegistry, Requests } from '../index.js';
import { LockRemovalMenuComponent } from './HamburgerMenuRegistry.js';

/**
 * The Locked modal (the Edit toggle while someone else holds the page's lock): who holds it, and
 * the lock's controls. This user's own lock on another device can be claimed here; anyone's can be
 * removed (LockRemovalMenuComponent, which warns that the holder may have unsaved changes).
 */
const LockStatusComponent = {
    props: {
        holder: { type: String, default: '' },
        onClaim: { type: Function, default: null }
    },
    emits: ['close-modal'],
    inheritAttrs: false,
    methods: {
        claim() {
            this.$emit('close-modal');
            this.onClaim?.();
        }
    },
    template: html`
        <p v-if="onClaim">You have this page open for editing on another device. Claim it to edit here instead.</p>
        <p v-else>{{ holder }} is editing this page. You can edit it once they save or discard their changes.</p>
        <button v-if="onClaim" class="blue" @click="claim">Claim this device</button>
    `
};

/**
 * frameEditMixin — a page's edit mode, drawn by its frame (frame-and-controls-plan "Edit").
 *
 * The page bar's Edit toggle enters and leaves edit mode, kept in the URL (?{"edit":true}). A page
 * with unsaved changes (a draft) stays in edit mode whatever the URL says; leaving edit mode then
 * asks to save or discard. While someone else holds the lock, the toggle reads Locked and opens
 * the Locked modal.
 *
 * Uses sheetLockMixin's lock state. The component provides: containerPath, appContext, isDirty,
 * activeStore, lockNamespace, lockKey, checkLockStatus and claimLock (sheetLockMixin), and
 * handleSave. Optional: saveEdits() (default handleSave; edit mode is left only once nothing is
 * unsaved).
 */
export const frameEditMixin = {
    inject: { frame: { default: null } },
    computed: {
        // The page's path without parameters
        editBasePath() {
            return String(this.containerPath || '').split('?')[0];
        },
        // Edit mode as the URL says
        urlEditMode() {
            const params = NavigationRegistry.getParametersForContainer(this.editBasePath, this.appContext?.currentPath);
            return params?.edit === true || params?.edit === 'true';
        },
        // In edit mode: the URL says so, or the page has a draft. Never on the dashboard.
        isEditing() {
            return !this.frame?.card && (this.urlEditMode || this.isDirty);
        },
        frameEdit() {
            return {
                active: this.isEditing,
                locked: this.lockedByOther
                    ? (this.lockedBySelf ? 'Open for editing on another of your devices' : `Locked by ${this.lockOwnerDisplay}`)
                    : '',
                blocked: this.lockCheckComplete ? '' : 'Checking the lock…',
                setMode: this.setEditMode,
                showLock: this.showLockModal
            };
        }
    },
    watch: {
        frameEdit: {
            handler(edit) {
                if (this.frame) this.frame.edit = edit;
            },
            immediate: true
        }
    },
    beforeUnmount() {
        if (this.frame?.edit?.setMode === this.setEditMode) this.frame.edit = null;
    },
    methods: {
        // Enter or leave edit mode in the URL (other parameters kept)
        navigateEditMode(on) {
            const targetPath = NavigationRegistry.buildPathWithCurrentParams(this.editBasePath, this.appContext?.currentPath, { edit: on ? true : undefined });
            this.appContext.navigateToPath({ targetPath });
        },
        // The Edit toggle. Leaving with a draft asks first: the only unsaved-changes prompt.
        setEditMode(on) {
            if (on) return this.navigateEditMode(true);
            if (!this.isDirty) return this.navigateEditMode(false);
            modalManager.choose('Save your unsaved changes?', [
                { label: 'Keep editing', class: 'white' },
                { label: 'Discard', class: 'red', fn: () => this.discardAndLeave() },
                { label: 'Save', class: 'green', fn: () => this.saveAndLeave() }
            ], 'Unsaved changes');
        },
        async saveAndLeave() {
            await (this.saveEdits ? this.saveEdits() : this.handleSave());
            if (!this.isDirty) this.navigateEditMode(false);
        },
        async discardAndLeave() {
            const routeKey = this.editBasePath;
            if (routeKey) undoRegistry.clearRouteHistory(routeKey);
            await this.activeStore?.load('Discarding changes...');
            this.navigateEditMode(false);
        },
        showLockModal() {
            modalManager.custom([LockStatusComponent, LockRemovalMenuComponent], {
                holder: this.lockOwnerDisplay,
                onClaim: this.lockedBySelf ? () => this.claimLock() : null,
                getLockInfo: () => Requests.getSheetLock(this.lockNamespace, this.lockKey),
                refreshCallback: () => this.checkLockStatus(),
                sheetName: this.lockNamespace
            }, 'Locked');
        }
    }
};
