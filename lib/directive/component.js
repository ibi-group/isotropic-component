import {
    AsyncDirective as _AsyncDirective,
    directive as _directive
} from 'lit-html/async-directive.js';
import {
    noChange as _noChange,
    nothing as _nothing
} from 'lit-html';

export default _directive(class extends _AsyncDirective {
    constructor (part) {
        super(part);

        this._constructorFunction = null;
        // The component that made the elements in this place.
        this._elementOwner = null;
        this._shown = null;
    }
    disconnected () {
        this._letGo();
    }
    get parentNode () {
        return this._part.parentNode;
    }
    reconnected () {
        this._show();
    }
    update (part, [{
        component,
        config,
        constructorFunction
    }]) {
        this._part = part;
        this._what = {
            component: component ?? null,
            config,
            constructorFunction: component || component === null ?
                null :
                constructorFunction ?? null
        };

        if (this._isShown()) {
            if (config) {
                this._shown.configure(config);
            }

            return _noChange;
        }

        this._letGo();
        this._show();

        return this._shown ?
            _noChange :
            _nothing;
    }
    _isShown () {
        const {
            component,
            constructorFunction
        } = this._what;

        return this._shown && (
            component ?
                this._shown === component :
                constructorFunction && this._constructorFunction === constructorFunction
        );
    }
    _letGo () {
        this._shown?.disconnect(this);

        if (this._constructorFunction) {
            this._shown?.destroy();
        }

        this._constructorFunction = null;
        this._shown = null;
    }
    _show () {
        const {
            component,
            config,
            constructorFunction
        } = this._what;

        if (component) {
            this._shown = component;
        } else if (constructorFunction) {
            this._constructorFunction = constructorFunction;
            this._shown = constructorFunction(config);
        }

        // Without this, a component would take over the elements of another one of the same class, along with everything a user typed into them.
        if (this._elementOwner && this._elementOwner !== this._shown) {
            this.setValue(_nothing);
        }

        this._elementOwner = this._shown;
        this._shown?.connect(this).render();
    }
});
