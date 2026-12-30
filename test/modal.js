import '@happy-dom/global-registrator/register.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _Component from '../lib/component.js';
import _make from 'isotropic-make';
import _settle from '../lib/settle.js';
import _showComponent from '../lib/show-component.js';
import _test from 'node:test';

const _Question = _make('Question', _Component, {
    _template () {
        return this.hasDialog ?
            _Component.html`<dialog ${_Component.modal(this.text)} @close=${() => {
                this.text = null;
            }}>${this.text}</dialog>` :
            _Component.nothing;
    }
}, {
    _state: {
        hasDialog: {
            initFunction: () => true
        },
        text: {
            initFunction: () => null
        }
    }
});

_test.describe('modal', () => {
    _test.it('should open and close a dialog', async () => {
        const {
                component,
                element
            } = await _showComponent(_Question),

            dialog = element.querySelector('dialog');

        _chai.expect(dialog.open).to.equal(false);
        component.text = 'Really?';
        await _settle();
        _chai.expect(dialog.open).to.equal(true);
        component.text = null;
        await _settle();
        _chai.expect(dialog.open).to.equal(false);
        component.destroy();
    });

    _test.it('should open a dialog only once', async context => {
        const {
                component,
                element
            } = await _showComponent(_Question),

            {
                mock
            } = context.mock.method(element.querySelector('dialog'), 'showModal');

        component.text = 'Really?';
        await _settle();
        component.text = 'Really, really?';
        await _settle();
        _chai.expect(mock.callCount()).to.equal(1);
        component.destroy();
    });

    _test.it('should open a dialog again after the user has closed it', async () => {
        const {
                component,
                element
            } = await _showComponent(_Question, {
                text: 'Really?'
            }),

            dialog = element.querySelector('dialog');

        _chai.expect(dialog.open).to.equal(true);
        dialog.close();
        await _settle();
        _chai.expect(component.text).to.equal(null);
        component.text = 'Really?';
        await _settle();
        _chai.expect(dialog.open).to.equal(true);
        component.destroy();
    });

    _test.it('should ignore a dialog that was removed before it was opened', async context => {
        const {
                component,
                element
            } = await _showComponent(_Question),

            {
                mock
            } = context.mock.method(element.querySelector('dialog'), 'showModal');

        component.text = 'Really?';
        component.render();
        component.hasDialog = false;
        component.render();
        await _settle();
        _chai.expect(mock.callCount()).to.equal(0);
        component.destroy();
    });
});
