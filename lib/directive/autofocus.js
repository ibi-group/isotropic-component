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
        isWanted = true
    ]) {
        if (isWanted && !this._isWanted) {
            _later.asap(() => {
                element.focus({
                    preventScroll: true
                });
            });
        }

        this._isWanted = isWanted;

        return _noChange;
    }
});
