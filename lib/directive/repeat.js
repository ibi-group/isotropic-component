import {
    repeat as _repeat
} from 'lit-html/directives/repeat.js';

export default (items, keyOf, describe) => _repeat(Array.from(items, (item, index) => ({
    key: keyOf(item, index),
    template: describe(item, index)
})), ({
    key
}) => key, ({
    template
}) => template);
