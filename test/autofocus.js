import '@happy-dom/global-registrator/register.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _Component from '../lib/component.js';
import _make from 'isotropic-make';
import _settle from '../lib/settle.js';
import _showComponent from '../lib/show-component.js';
import _test from 'node:test';

const _Form = _make('Form', _Component, {
    _template () {
        return _Component.html`
            <button id="first">first</button>
            <button id="second" ${_Component.autofocus(this.isSecond)}>second</button>
            ${
                this.hasThird ?
                    _Component.html`<button id="third" ${_Component.autofocus()}>third</button>` :
                    _Component.nothing
            }
        `;
    }
}, {
    _state: {
        hasThird: {
            initFunction: () => false
        },
        isSecond: {
            initFunction: () => false
        }
    }
});

_test.describe('autofocus', () => {
    _test.it('should focus an element when it appears or when the argument becomes true', async () => {
        const {
            component
        } = await _showComponent(_Form);

        _chai.expect(document.activeElement).to.equal(document.body);
        component.isSecond = true;
        await _settle();
        _chai.expect(document.activeElement.id).to.equal('second');
        component.hasThird = true;
        await _settle();
        _chai.expect(document.activeElement.id).to.equal('third');
        component.destroy();
    });

    _test.it('should not focus an element again when it renders again', async () => {
        const {
            component
        } = await _showComponent(_Form, {
            hasThird: true
        });

        _chai.expect(document.activeElement.id).to.equal('third');
        document.querySelector('#first').focus();
        component.render();
        await _settle();
        _chai.expect(document.activeElement.id).to.equal('first');
        component.destroy();
    });
});
