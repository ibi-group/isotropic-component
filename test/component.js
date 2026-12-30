import '@happy-dom/global-registrator/register.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _Component from '../lib/component.js';
import _Error from 'isotropic-error';
import _later from 'isotropic-later';
import _make from 'isotropic-make';
import _settle from '../lib/settle.js';
import _showComponent from '../lib/show-component.js';
import _test from 'node:test';

const _Counter = _make('Counter', _Component, {
        _template () {
            return _Component.html`<p>${this.name} ${this.count}</p>`;
        }
    }, {
        _state: {
            count: {
                initFunction: () => 0
            },
            name: {
                initFunction: () => 'counter'
            }
        }
    }),
    _Frame = _make('Frame', _Component, {
        _initialize () {
            this.counter = _Counter({
                parent: this
            });
        },
        _template () {
            return _Component.html`<h1>${this.title}</h1> ${
                this.isOpen ?
                    this._component({
                        component: this.counter
                    }) :
                    'closed'
            }`;
        }
    }, {
        _state: {
            counter: {
                initFunction: () => null
            },
            isOpen: {
                initFunction: () => false
            },
            title: {
                initFunction: () => 'title'
            }
        }
    }),
    _List = _make('List', _Component, {
        _template () {
            return _Component.html`${_Component.repeat(this.names, name => name, name => this._component({
                config: {
                    color: 'red',
                    count: this.count,
                    name
                },
                constructorFunction: _Counter
            }))}`;
        }
    }, {
        _state: {
            count: {
                initFunction: () => 0
            },
            names: {
                initFunction: () => [
                    'a',
                    'b'
                ]
            }
        }
    }),
    _Note = _make('Note', _Component, {
        _template () {
            if (this.name === 'broken') {
                throw _Error({
                    message: 'broken'
                });
            }

            return _Component.html`<label>${this.name} <input></label>`;
        }
    }, {
        _state: {
            name: {
                initFunction: () => 'note'
            }
        }
    });

_test.describe('Component', () => {
    _test.it('should provide the template functions as static properties of subclasses', async () => {
        const shown = await _showComponent(_make('Greeting', _Component, {
            _template () {
                return this.constructor.html`<b>Hello</b>${this.constructor.nothing}`;
            }
        }));

        _chai.expect(shown.element.querySelector('b').textContent).to.equal('Hello');
        shown.component.destroy();
        _chai.expect(shown.text).to.equal('');
    });

    _test.it('should publish a connect event with the place', async () => {
        const counter = _Counter(),
            places = [];

        counter.after('connect', ({
            data: {
                place
            }
        }) => {
            places.push(place);
        });

        {
            const shown = await _showComponent(_make('Box', _Component, {
                _template () {
                    return _Component.html`<section>${this._component({
                        component: counter
                    })}</section>`;
                }
            }));

            _chai.expect(places.length).to.equal(1);
            _chai.expect(places[0].parentNode).to.equal(shown.element.querySelector('section'));
            shown.component.destroy();
        }

        _chai.expect(counter.isConnected).to.equal(false);
    });

    _test.it('should publish a disconnect event and disappear when it is destroyed', async () => {
        const events = [],
            shown = await _showComponent(_Frame, {
                isOpen: true
            });

        for (const component of [
            shown.component,
            shown.component.counter
        ]) {
            component.after('disconnect', ({
                publisher: {
                    constructor: {
                        name
                    }
                }
            }) => {
                events.push(name);
            });
        }

        shown.component.counter.destroy();
        _chai.expect(shown.text).to.equal('title');
        shown.component.destroy();
        _chai.expect(shown.text).to.equal('');
        _chai.expect(events).to.deep.equal([
            'Counter',
            'Frame'
        ]);
    });

    _test.it('should read context provided by an ancestor', async () => {
        const shown = await _showComponent(_make('Provider', _Component, {
            _template () {
                return this._component({
                    constructorFunction: _make('Reader', _Component, {
                        _template () {
                            return _Component.html`${this.color} ${this.size} ${this.shape ?? 'nothing'}`;
                        }
                    }, {
                        _computed: _Component.fromContext('color', 'shape', 'size')
                    })
                });
            }
        }, {
            _context: {
                color: 'currentColor',
                size: 'currentSize'
            },
            _state: {
                currentColor: {
                    initFunction: () => 'red'
                },
                currentSize: {
                    initFunction: () => 2
                }
            }
        }));

        _chai.expect(shown.text).to.equal('red 2 nothing');
        shown.component.currentColor = 'blue';
        await _settle();
        _chai.expect(shown.text).to.equal('blue 2 nothing');
    });

    _test.it('should render nothing by default', async () => {
        const shown = await _showComponent(_Component);

        _chai.expect(shown.text).to.equal('');
        shown.component.destroy();
    });

    _test.it('should render once for all changes in a turn', async () => {
        const shown = await _showComponent(_Counter);

        _chai.expect(shown.text).to.equal('counter 0');
        shown.component.count = 1;
        shown.component.name = 'changed';
        shown.component.count = 2;
        _chai.expect(shown.text).to.equal('counter 0');
        await _settle();
        _chai.expect(shown.text).to.equal('changed 2');
        _chai.expect(shown.renderCount).to.equal(2);
        shown.component.count = 3;
        shown.component.render();
        _chai.expect(shown.text).to.equal('changed 3');
        await _settle();
        _chai.expect(shown.renderCount).to.equal(3);
    });

    _test.it('should render when the element is set later', async () => {
        const counter = _Counter(),
            element = document.createElement('div');

        counter.render();
        counter.element = element;
        await _settle();
        _chai.expect(element.textContent).to.equal('counter 0');
    });

    _test.it('should move to another element', async () => {
        const otherElement = document.createElement('div'),
            shown = await _showComponent(_Counter);

        shown.component.element = otherElement;
        await _settle();
        _chai.expect(shown.text).to.equal('');
        _chai.expect(otherElement.textContent).to.equal('counter 0');
        shown.component.element = null;
        shown.component.count = 1;
        await _settle();
        _chai.expect(otherElement.textContent).to.equal('');
        _chai.expect(shown.component.isConnected).to.equal(false);
    });

    _test.it('should call _template only when it renders', async () => {
        const element = document.createElement('div'),
            seen = [],

            component = _make('Range', _Component, {
                _template () {
                    seen.push(`${this.minimum}-${this.maximum}`);

                    return _Component.html`${this.minimum}-${this.maximum}`;
                }
            }, {
                _state: {
                    maximum: {
                        initFunction: () => 2
                    },
                    minimum: {
                        initFunction: () => 1
                    }
                }
            })();

        component.minimum = 0;
        await _settle();
        _chai.expect(seen).to.deep.equal([]);
        component.element = element;
        await _settle();
        component.set({
            maximum: 20,
            minimum: 10
        });
        await _settle();
        _chai.expect(seen).to.deep.equal([
            '0-2',
            '10-20'
        ]);
        _chai.expect(element.textContent).to.equal('10-20');
    });

    _test.it('should not render again because of a change in _template', async () => {
        const shown = await _showComponent(_make('Restless', _Counter, {
            _template () {
                this.count += 1;

                return _Component.html`${this.count}`;
            }
        }));

        await _settle();
        _chai.expect(shown.renderCount).to.equal(1);
        _chai.expect(shown.text).to.equal('1');
    });

    _test.it('should publish a renderError event when a nested component cannot render', async () => {
        const error = _Error({
                message: 'not ready'
            }),
            errors = [],
            shown = await _showComponent(_make('Careful', _Component, {
                _initialize () {
                    this.on('renderError', event => {
                        errors.push(event.data.error);
                        event.prevent();
                    });
                    this.counter = _make('Broken', _Counter, {
                        _template () {
                            if (!this.count) {
                                throw error;
                            }

                            return _Component.html`${this.count}`;
                        }
                    })({
                        parent: this
                    });
                },
                _template () {
                    return _Component.html`<h1>title</h1> ${this._component({
                        component: this.counter
                    })}`;
                }
            }, {
                _state: {
                    counter: {
                        initFunction: () => null
                    }
                }
            }));

        _chai.expect(shown.text).to.equal('title');
        _chai.expect(errors.length).to.equal(1);
        _chai.expect(errors[0]).to.equal(error);
        shown.component.counter.count = 1;
        await _settle();
        _chai.expect(shown.text).to.equal('title 1');
        _chai.expect(errors.length).to.equal(1);
    });

    _test.it('should throw a render error asynchronously by default', context => {
        const callbackFunctions = [],
            component = _make('Broken', _Component, {
                _template () {
                    throw _Error({
                        message: 'not ready'
                    });
                }
            })({
                element: document.createElement('div')
            });

        context.mock.method(_later, 'asap', callbackFunction => {
            callbackFunctions.push(callbackFunction);
        });
        _chai.expect(component.render()).to.equal(component);
        _chai.expect(callbackFunctions.length).to.equal(1);
        _chai.expect(callbackFunctions[0]).to.throw('Render error');
    });

    _test.it('should not call _template before _initialize is complete', async () => {
        const arrival = Promise.withResolvers(),
            shown = await _showComponent(_make('Slow', _Frame, {
                _initialize () {
                    this.made = {
                        name: 'ready'
                    };

                    return this.isSlow && arrival.promise;
                },
                _template () {
                    return _Component.html`${this.made.name} ${this.counter.count}`;
                }
            }, {
                _state: {
                    isSlow: {
                        initFunction: () => true
                    }
                }
            }));

        _chai.expect(shown.text).to.equal('');
        arrival.resolve();
        await _settle();
        _chai.expect(shown.text).to.equal('ready 0');
        shown.component.counter.count = 1;
        await _settle();
        _chai.expect(shown.text).to.equal('ready 1');
    });

    _test.it('should not render when the render event is prevented', async () => {
        const shown = await _showComponent(_Counter),
            subscription = shown.component.before('render', event => {
                event.prevent();
            });

        shown.component.count = 5;
        await _settle();
        _chai.expect(shown.text).to.equal('counter 0');
        subscription.unsubscribe();
        shown.component.render();
        _chai.expect(shown.text).to.equal('counter 5');
    });

    _test.it('should render a nested component by itself', async () => {
        const shown = await _showComponent(_Frame, {
                isOpen: true
            }),

            paragraph = shown.element.querySelector('p'),
            {
                component: {
                    counter
                }
            } = shown;

        _chai.expect(shown.text).to.equal('title counter 0');
        _chai.expect(shown.renderCount).to.equal(1);
        _chai.expect(counter.isConnected).to.equal(true);
        counter.count = 7;
        await _settle();
        _chai.expect(shown.text).to.equal('title counter 7');
        _chai.expect(shown.renderCount).to.equal(1);
        shown.component.title = 'other';
        await _settle();
        _chai.expect(shown.text).to.equal('other counter 7');
        _chai.expect(shown.element.querySelector('p')).to.equal(paragraph);
    });

    _test.it('should keep an existing component that is no longer shown', async () => {
        const shown = await _showComponent(_Frame, {
                isOpen: true
            }),
            {
                component: {
                    counter
                }
            } = shown;

        shown.component.isOpen = false;
        await _settle();
        _chai.expect(shown.text).to.equal('title closed');
        _chai.expect(counter.isConnected).to.equal(false);
        counter.count = 8;
        await _settle();
        shown.component.isOpen = true;
        await _settle();
        _chai.expect(shown.text).to.equal('title counter 8');
    });

    _test.it('should render nothing when there is no component', async () => {
        const shown = await _showComponent(_make('Later', _Component, {
            _template () {
                return _Component.html`[${this._component({
                    component: this.content
                })}]`;
            }
        }, {
            _state: {
                content: {
                    initFunction: () => null
                }
            }
        }));

        _chai.expect(shown.text).to.equal('[]');
        shown.component.content = _Counter();
        await _settle();
        _chai.expect(shown.text).to.equal('[counter 0]');
        shown.component.content = void null;
        await _settle();
        _chai.expect(shown.text).to.equal('[]');
        shown.component.content = _Counter({
            name: 'other'
        });
        await _settle();
        _chai.expect(shown.text).to.equal('[other 0]');
    });

    _test.it('should replace a component when the constructor function changes', async () => {
        const made = [],
            shown = await _showComponent(_make('Switch', _Component, {
                _template () {
                    return this._component({
                        config: {
                            name: 'made'
                        },
                        constructorFunction: this.constructorFunction
                    });
                }
            }, {
                _state: {
                    constructorFunction: {
                        initFunction: () => config => {
                            const counter = _Counter(config);

                            made.push(counter);

                            return counter;
                        }
                    }
                }
            }));

        _chai.expect(shown.text).to.equal('made 0');
        shown.component.constructorFunction = _Frame;
        await _settle();
        _chai.expect(shown.text).to.equal('title closed');
        _chai.expect(made[0].destroyed).to.equal(true);
        shown.component.destroy();
    });

    _test.it('should destroy a component created by a template when it is removed', async () => {
        const made = [],
            shown = await _showComponent(_List, {
                subscribe: {
                    initializeComplete ({
                        publisher
                    }) {
                        if (publisher !== this) {
                            made.push(publisher);
                        }
                    }
                }
            }),

            paragraph = shown.element.querySelectorAll('p')[1];

        _chai.expect(shown.text).to.equal('a 0b 0');
        _chai.expect(made[0].parent).to.equal(shown.component);
        shown.component.names = [
            'b',
            'c'
        ];
        await _settle();
        _chai.expect(shown.text).to.equal('b 0c 0');
        _chai.expect(shown.element.querySelector('p')).to.equal(paragraph);
        _chai.expect(made.map(({
            destroyed
        }) => destroyed)).to.deep.equal([
            true,
            false,
            false
        ]);
        shown.component.count = 4;
        await _settle();
        _chai.expect(shown.text).to.equal('b 4c 4');
        _chai.expect(made.length).to.equal(3);
        shown.component.destroy();
        _chai.expect(shown.text).to.equal('');
        _chai.expect(made.every(({
            destroyed
        }) => destroyed)).to.equal(true);
    });

    _test.it('should not share elements between components of the same class', async () => {
        const first = _Note({
                name: 'first'
            }),
            shown = await _showComponent(_make('Place', _Component, {
                _template () {
                    return this._component({
                        component: this.note
                    });
                }
            }, {
                _state: {
                    note: {
                        initFunction: () => first
                    }
                }
            }));

        shown.element.querySelector('input').value = 'typed';
        first.name = 'the first';
        await _settle();
        _chai.expect(shown.text).to.equal('the first');
        _chai.expect(shown.element.querySelector('input').value).to.equal('typed');

        shown.component.note = _Note({
            name: 'second'
        });
        await _settle();
        _chai.expect(shown.text).to.equal('second');
        _chai.expect(shown.element.querySelector('input').value).to.equal('');

        // The previous component must not stay on the page when the next one can't render.
        shown.component.note = _Note({
            name: 'broken',
            on: {
                renderError (event) {
                    event.prevent();
                }
            }
        });
        await _settle();
        _chai.expect(shown.element.children).to.have.lengthOf(0);

        shown.component.note = first;
        await _settle();
        _chai.expect(shown.text).to.equal('the first');
        shown.component.destroy();
    });

    _test.it('should disconnect and reconnect a component along with its part', async () => {
        const element = document.createElement('div'),
            frame = _Frame({
                element: document.createElement('div'),
                isOpen: true
            }),
            part = _Component.render(frame.template, element);

        part.setConnected(false);
        _chai.expect(frame.counter.isConnected).to.equal(false);
        frame.counter.count = 6;
        await _settle();
        part.setConnected(true);
        _chai.expect(frame.counter.isConnected).to.equal(true);
        _chai.expect(element.textContent).to.match(/counter 6/v);
    });

    _test.it('should create new elements when a component is created again after its part was disconnected', async () => {
        const element = document.createElement('div'),
            list = _List({
                element: document.createElement('div'),
                names: [
                    'a'
                ]
            }),
            part = _Component.render(list.template, element),
            previousParagraph = element.querySelector('p');

        part.setConnected(false);
        part.setConnected(true);
        _chai.expect(element.querySelectorAll('p')).to.have.lengthOf(1);
        _chai.expect(element.querySelector('p')).to.not.equal(previousParagraph);
        list.destroy();
    });

    _test.it('should not render because of a change in a child', async () => {
        const shown = await _showComponent(_Counter, {
                name: 'parent'
            }),

            child = _Counter({
                name: 'child',
                parent: shown.component
            });

        child.count = 2;
        child.name = 'grown';
        child.element = document.createElement('div');
        await _settle();
        _chai.expect(shown.renderCount).to.equal(1);
        _chai.expect(shown.text).to.equal('parent 0');
    });

    _test.it('should be destroyed with its parent', () => {
        const events = [],
            grandparent = _Counter(),
            parent = _Counter({
                parent: grandparent
            }),

            child = _Counter({
                parent
            }),
            other = _Counter({
                parent
            });

        child.on('destroy', () => {
            events.push(parent.destroyed);
        });
        _Counter({
            parent
        }).destroy();
        other.parent = grandparent;
        _chai.expect(child.destroyed).to.equal(false);
        parent.destroy();
        _chai.expect(events).to.deep.equal([
            false
        ]);
        _chai.expect(child.destroyed).to.equal(true);
        _chai.expect(other.destroyed).to.equal(false);
        grandparent.destroy();
        _chai.expect(other.destroyed).to.equal(true);
    });

    _test.it('should ignore changes after it is destroyed', async () => {
        const shown = await _showComponent(_Counter, {
                name: 'late'
            }),

            {
                component
            } = shown,
            events = [];

        component.after('destroyComplete', ({
            name
        }) => {
            events.push(name);
        });
        component.destroy();
        component.count = 3;
        component.set({
            count: 4,
            name: 'later'
        });
        await _settle();
        _chai.expect(events).to.deep.equal([
            'destroyComplete'
        ]);
        _chai.expect(shown.text).to.equal('');
    });

    _test.it('should render nothing when a destroyed component is shown again', async () => {
        const counter = _Counter(),
            shown = await _showComponent(_make('Page', _Component, {
                _template () {
                    return this.isCounterVisible ?
                        _Component.html`<p>${this._component({
                            component: counter
                        })}</p>` :
                        _Component.html`<b>none</b>`;
                }
            }, {
                _state: {
                    isCounterVisible: {
                        initFunction: () => false
                    }
                }
            }));

        counter.destroy();
        shown.component.isCounterVisible = true;
        await _settle();
        _chai.expect(shown.text).to.equal('');
        _chai.expect(counter.isConnected).to.equal(false);
        shown.component.destroy();
    });

    _test.it('should abort its signal when it is destroyed', () => {
        const counter = _Counter(),
            heard = [];

        globalThis.addEventListener('resize', () => {
            heard.push(counter.count);
        }, {
            signal: counter._signal
        });
        globalThis.dispatchEvent(new Event('resize'));
        counter.destroy();
        globalThis.dispatchEvent(new Event('resize'));
        _chai.expect(heard).to.deep.equal([
            0
        ]);
        _chai.expect(counter._signal.aborted).to.equal(true);
    });
});
