import _Error from 'isotropic-error';
import _later from 'isotropic-later';
import _make from 'isotropic-make';
import _StateContext from 'isotropic-state-context';
import _template from './template.js';

export default _make('Component', _StateContext, {
    configure (config) {
        for (const propertyName of Object.keys(config)) {
            if (this.constructor._statePropertyNameSet.has(propertyName)) {
                this[propertyName] = config[propertyName];
            }
        }

        return this;
    },
    connect (place) {
        this._publish('connect', {
            place
        });

        return this;
    },
    disconnect (place) {
        if (this._place === place) {
            this._publish('disconnect');
        }

        return this;
    },
    render () {
        this._renderTask?.cancel();
        this._renderTask = null;

        if (this._place) {
            // An error stays here, so it doesn't stop a component around this one from rendering.
            try {
                this._publish('render');
            } catch (error) {
                this._publish('renderError', {
                    error
                });
            }
        }

        return this;
    },
    _component ({
        component,
        config,
        constructorFunction
    }) {
        return _template.html`${this.constructor.component({
            component,
            config: component ?
                null :
                {
                    parent: this,
                    ...config
                },
            constructorFunction
        })}`;
    },
    _computeTemplate () {
        return this.initialized ?
            this._template() :
            _template.nothing;
    },
    _connectOwnElement () {
        const {
            element
        } = this;

        this._leave(this._ownPlace);
        this._ownPlace = element && {
            parentNode: element,
            setValue: template => {
                _template.render(template, element);
            }
        };

        if (this._ownPlace) {
            this.connect(this._ownPlace);
        }
    },
    _destroy (...args) {
        this._parentSubscription?.unsubscribe();
        this._lifetime.abort();
        this._leave(this._place);
        Reflect.apply(_StateContext.prototype._destroy, this, args);
        this._isGone = true;
    },
    _eventConnect ({
        data: {
            place
        }
    }) {
        this._place = place;
        this.isConnected = true;
        this._queueRender();
    },
    _eventDisconnect () {
        this._place = null;
        this.isConnected = false;
    },
    _eventInitializeComplete (...args) {
        Reflect.apply(_StateContext.prototype._eventInitializeComplete, this, args);
        this.template = this.constructor.recompute;
    },
    _eventRender () {
        this._place.setValue(this.template);
    },
    _eventRenderError ({
        data: {
            error
        }
    }) {
        _later.asap(() => {
            throw _Error({
                error,
                message: 'Render error'
            });
        });
    },
    _followParent () {
        const {
            parent
        } = this;

        this._parentSubscription?.unsubscribe();
        this._parentSubscription = parent?.on('destroy', {
            callbackFunction: () => {
                this.destroy();
            },
            filterFunction: ({
                publisher
            }) => publisher === parent
        });
    },
    _init (...args) {
        this._isGone = false;
        this._lifetime = new AbortController();
        this._ownPlace = null;
        this._parentSubscription = null;
        this._place = null;
        this._renderTask = null;

        return Reflect.apply(_StateContext.prototype._init, this, args);
    },
    _initialize () {
        this._after({
            elementChange: {
                callbackFunction: '_connectOwnElement',
                filterFunction: '_isOwnEvent'
            },
            parentChange: {
                callbackFunction: '_followParent',
                filterFunction: '_isOwnEvent'
            }
        });
        this._connectOwnElement();
        this._followParent();
    },
    _isOwnEvent ({
        publisher
    }) {
        return publisher === this;
    },
    _leave (place) {
        if (place && this._place === place) {
            this.disconnect(place);
            place.setValue(_template.nothing);
        }
    },
    // The template is a lazy property, so it's computed when it's rendered. It doesn't have a change event, but it's marked when it's outdated.
    _markProperty (config) {
        const {
            isCertain = true,
            propertyName
        } = config;

        Reflect.apply(_StateContext.prototype._markProperty, this, [
            config
        ]);

        if (isCertain && propertyName === 'template' && this._place && !this._computingPropertyNameSet.has('template')) {
            this._queueRender();
        }
    },
    _publish (...args) {
        return this._isGone ?
            this :
            Reflect.apply(_StateContext.prototype._publish, this, args);
    },
    _queueRender () {
        this._renderTask ??= _later.asap(() => {
            this.render();
        });
    },
    get _signal () {
        return this._lifetime.signal;
    },
    _template () {
        return _template.nothing;
    }
}, {
    ..._template,
    fromContext (...keys) {
        return keys.reduce((computeFunctionByPropertyName, key) => {
            computeFunctionByPropertyName[key] = function () {
                return this.getContext({
                    key
                });
            };

            return computeFunctionByPropertyName;
        }, {});
    },
    _computed: {
        template: {
            computeFunction: '_computeTemplate',
            lazy: true
        }
    },
    _pubsub: {
        connect: {
            completeFunction: '_eventConnect',
            distributable: false
        },
        disconnect: {
            completeFunction: '_eventDisconnect',
            distributable: false
        },
        render: {
            completeFunction: '_eventRender',
            distributable: false
        },
        renderError: {
            completeFunction: '_eventRenderError'
        }
    },
    _state: {
        element: {
            initFunction: () => null
        },
        isConnected: {
            initFunction: () => false
        }
    }
});
