import {
    Directive as _Directive,
    directive as _directive
} from 'lit-html/directive.js';
import _later from 'isotropic-later';
import {
    noChange as _noChange
} from 'lit-html';

export default _directive(class extends _Directive {
    update ({
        element
    }, [
        isOpen
    ]) {
        this._isOpen = !!isOpen;

        _later.asap(() => {
            if (element.isConnected && element.open !== this._isOpen) {
                if (this._isOpen) {
                    element.showModal();
                } else {
                    element.close();
                }
            }
        });

        return _noChange;
    }
});
