import _settle from './settle.js';

export default async (constructorFunction, config) => {
    const element = document.body.appendChild(document.createElement('div')),
        result = {
            component: constructorFunction({
                element,
                ...config
            }),
            element,
            renderCount: 0,
            get text () {
                return element.textContent.replaceAll(/\s+/gv, ' ').trim();
            }
        };

    result.component.after('render', () => {
        result.renderCount += 1;
    });
    await _settle();

    return result;
};
