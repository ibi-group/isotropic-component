import '@happy-dom/global-registrator/register.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _Component from '../lib/component.js';
import _later from 'isotropic-later';
import _make from 'isotropic-make';
import _settle from '../lib/settle.js';
import _showComponent from '../lib/show-component.js';
import _test from 'node:test';

const _Greeting = _make('Greeting', _Component, {
        _template () {
            return _Component.html`
                <b>${this.name}</b>
                is   here
            `;
        }
    }, {
        _state: {
            name: {
                initFunction: () => 'nobody'
            }
        }
    }),
    _Party = _make('Party', _Component, {
        _template () {
            return _Component.html`${this._component({
                config: {
                    name: this.guestName
                },
                constructorFunction: _Greeting
            })}`;
        }
    }, {
        _state: {
            guestName: {
                initFunction: () => 'Ann'
            }
        }
    });

_test.describe('show-component', () => {
    _test.it('should show a component in the document', async () => {
        const shown = await _showComponent(_Greeting, {
            name: 'Ann'
        });

        _chai.expect(shown.element.isConnected).to.equal(true);
        _chai.expect(shown.element.querySelector('b').textContent).to.equal('Ann');
        _chai.expect(shown.text).to.equal('Ann is here');
        _chai.expect(shown.renderCount).to.equal(1);
        shown.component.render();
        _chai.expect(shown.renderCount).to.equal(2);
        shown.component.destroy();
    });
});

_test.describe('settle', () => {
    _test.it('should wait until nested components have rendered', async () => {
        const shown = await _showComponent(_Party);

        _chai.expect(shown.text).to.equal('Ann is here');
        shown.component.guestName = 'Bob';
        _chai.expect(shown.text).to.equal('Ann is here');
        await _settle();
        _chai.expect(shown.text).to.equal('Bob is here');
        shown.component.destroy();
    });

    _test.it('should wait for a change that was scheduled during a render', async () => {
        const shown = await _showComponent(_Greeting);

        shown.component.onceAfter('render', () => {
            _later.soon(() => {
                shown.component.name = 'Bob';
            });
        });
        shown.component.name = 'Ann';
        await _settle();
        _chai.expect(shown.text).to.equal('Bob is here');
        shown.component.destroy();
    });
});
