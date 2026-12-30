# isotropic-component

[![npm version](https://img.shields.io/npm/v/isotropic-component.svg)](https://www.npmjs.com/package/isotropic-component)
[![License](https://img.shields.io/npm/l/isotropic-component.svg)](https://github.com/ibi-group/isotropic-component/blob/main/LICENSE.md)
![](https://img.shields.io/badge/tests-passing-brightgreen.svg)
![](https://img.shields.io/badge/coverage-100%25-brightgreen.svg)

Reactive web page component built with [isotropic-state](https://www.npmjs.com/package/isotropic-state) and [lit-html](https://lit.dev/docs/libraries/standalone-templates/). A component renders its template again whenever state changes.

## Why Use This?

- **Automatic Dependency Tracking**: A template can read any state from any object. There are no dependency lists and no manual updates
- **Efficient Rendering**: A component renders once at the end of a turn, no matter how many changes were made. A component that isn't on the page doesn't render at all
- **Separation of Concerns**: Templates can read other `isotropic-state` objects, so data and business rules can live in classes that know nothing about the page
- **Context and Events**: Components form a tree with [isotropic-state-context](https://www.npmjs.com/package/isotropic-state-context). Descendants can read what an ancestor provides, and events bubble up
- **Automatic Cleanup**: Destroying a component also destroys its children, removes its elements, and aborts its signal
- **Testable Without a Browser**: Components also run in Node.js with an imitation of the DOM

## Installation

```bash
npm install isotropic-component
```

## Basic Usage

```javascript
import _Component from 'isotropic-component';
import _make from 'isotropic-make';

const _Counter = _make('Counter', _Component, {
    _template () {
        return _Component.html`
            <button @click=${() => {
                this.count += 1;
            }}>Clicks: ${this.count}</button>
        `;
    }
}, {
    _state: {
        count: {
            initFunction: () => 0
        }
    }
});

_Counter({
    element: document.body
});
```

See [Using Isotropic in a Browser](https://www.npmjs.com/package/isotropic#using-isotropic-in-a-browser) for information about bundlers and browsers without `Temporal`.

## The Template

A component is an `isotropic-state-context` object with a `_template` method, which returns a description of what the component looks like now.

- `_template` is called when the component renders. It isn't called before `_initialize` is complete, even if `_initialize` is asynchronous.
- The component renders again after any state that `_template` read has changed. This includes computed properties, context, and the state of other objects.
- `_template` should only read state. Changing state in `_template` doesn't cause another render.

Only state is tracked. Changing an object or an array in place isn't a state change, so assign a new value instead:

```javascript
this.names.push('Ann'); // Doesn't render

this.names = [ // Renders
    ...this.names,
    'Ann'
];
```

### Template Functions

These are static properties of `Component` and all of its subclasses:

| Property | Description |
| --- | --- |
| `html`, `svg` | Create [templates](https://lit.dev/docs/templates/expressions/) |
| `nothing` | Renders nothing, or removes an attribute |
| `classMap`, `keyed`, `live`, `ref`, `styleMap` | [Directives from lit-html](https://lit.dev/docs/templates/directives/) |
| `repeat(items, keyFunction, templateFunction)` | Renders a list and keeps the elements of each item when the order changes |
| `autofocus(isWanted = true)` | Focuses an element when it first renders, or when `isWanted` becomes `true` |
| `modal(isOpen)` | Opens and closes a `<dialog>` element. See [Dialogs](#dialogs) |
| `component({ component, config, constructorFunction })` | Renders a component without setting its `parent`. Usually, `this._component()` is a better choice |
| `render(template, element)` | Renders a template into an element without a component |

Other directives can be imported from `lit-html`. State is tracked only while `_template` is running, so be careful with directives that call a function later, such as `guard`. State that is read in that function isn't tracked. This is why `repeat` isn't the original from `lit-html`.

### Dialogs

`modal` uses the browser's own `showModal` method, so the browser takes care of the backdrop, the focus, and the Escape key. The browser can close the dialog by itself, so always update the state in a `close` listener:

```javascript
_Component.html`
    <dialog ${_Component.modal(this.isAsking)} @close=${() => {
        this.isAsking = false;
    }}>
        <p>Are you sure?</p>
    </dialog>
`;
```

## Nested Components

Use `this._component()` to render a component inside of another one. There are two ways to use it.

### Rendering an Existing Component

```javascript
this._component({
    component: this.searchField
});
```

The component keeps its state when it's no longer rendered, and it can be rendered again later. Nothing is rendered when `component` is `null` or `undefined`.

Set the component's `parent` when you create it, so that it's destroyed along with its parent:

```javascript
_initialize () {
    this.searchField = _SearchField({
        parent: this
    });
}
```

### Creating a Component in the Template

```javascript
_Component.html`
    <h1>${this.title}</h1>
    ${_Component.repeat(this.users, ({
        id
    }) => id, user => this._component({
        config: {
            user
        },
        constructorFunction: _UserCard
    }))}
`;
```

- The component is created when it first renders. `config` is passed to the constructor function. Its `parent` is the surrounding component unless `config` has a different one.
- When the template renders again, the state properties in `config` are set again. A property that's missing from `config` keeps its value.
- The component is destroyed when it's no longer rendered.
- A different `constructorFunction` creates a different component. Don't define the function inside of `_template`, because that would replace the component on every render.

Only the outermost component needs an `element`.

## Context

Use `_context` to provide something to every descendant, and `fromContext` to read it:

```javascript
const _Application = _make('Application', _Component, {
        // ...
    }, {
        _context: {
            // The name of the context: the name of the property that has the value
            settings: 'settings'
        },
        _state: {
            settings: {
                initFunction: () => _Settings()
            }
        }
    }),
    _ThemeButton = _make('ThemeButton', _Component, {
        // ...
    }, {
        _computed: {
            ..._Component.fromContext('router', 'settings'),
            isDark () {
                return this.settings.theme === 'dark';
            }
        }
    });
```

`fromContext` returns a computed property for each name. Its value is `undefined` if no ancestor provides it. See [isotropic-state-context](https://www.npmjs.com/package/isotropic-state-context) for more options.

## Cleaning Up

`destroy()` removes a component from the page and also destroys every component that has it as its `parent`.

`this._signal` is an `AbortSignal` that is aborted when the component is destroyed. Pass it to event listeners and requests:

```javascript
_initialize () {
    globalThis.addEventListener('resize', () => {
        this.width = innerWidth;
    }, {
        signal: this._signal
    });
}
```

Changing the state of a destroyed component does nothing, so there's no need to check whether the component still exists after an `await`.

## Errors

An error in a template doesn't affect the components around it. The component keeps what it last rendered, publishes a `renderError` event, and tries again when its state changes.

By default, the error is thrown asynchronously so it isn't lost. The event bubbles up the tree, so an ancestor can handle the errors of all of its descendants:

```javascript
application.on('renderError', event => {
    event.prevent(); // Don't throw the error
    application.errorMessage = event.data.error.message;
});
```

## Testing Components

Components can be tested in Node.js with [happy-dom](https://github.com/capricorn86/happy-dom), which provides `document` and the other globals of a browser. Import it first because this package looks for `document` as soon as it's loaded:

```javascript
import '@happy-dom/global-registrator/register.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _Counter from '../lib/counter.js';
import _settle from 'isotropic-component/lib/settle.js';
import _showComponent from 'isotropic-component/lib/show-component.js';
import _test from 'node:test';

_test.describe('Counter', () => {
    _test.it('should count clicks', async () => {
        const shown = await _showComponent(_Counter);

        shown.element.querySelector('button').click();
        await _settle();
        _chai.expect(shown.text).to.equal('Clicks: 1');
        shown.component.destroy();
    });
});
```

This package has two helpers for tests. They also work in a real browser.

- `show-component.js`: `await _showComponent(constructorFunction, config)` shows a component in the document and returns an object with these properties:
  - `component`: The component
  - `element`: The element that contains the component
  - `renderCount`: How many times the component has rendered
  - `text`: The text content of the element, without extra whitespace
- `settle.js`: `await _settle()` waits until components have rendered their pending changes, including nested components.

See [isotropic-dev-dependencies](https://www.npmjs.com/package/isotropic-dev-dependencies#testing-browser-code) for more about testing browser code.

## API

### Component(config)

- **element** (Element, optional): The element to render into. Only the outermost component needs this.
- **parent** (Object, optional): The parent in the component tree. See [isotropic-state-context](https://www.npmjs.com/package/isotropic-state-context).
- The initial value of any other state property.

### Properties

- **element**: State. Assign a different element to move the component, or `null` to remove it from the page.
- **isConnected**: State. Whether the component is on the page.
- **template**: Computed. What `_template` returns. It's computed when it's read, so it doesn't have a change event.

### Methods

- **configure(config)**: Sets every property in `config` that's a state property and ignores the rest. Returns the component.
- **connect(place)**: Renders the component in a custom place. `place` is an object with a `parentNode` property and a `setValue(template)` method. Returns the component.
- **destroy()**: Destroys the component and its children.
- **disconnect(place)**: Stops rendering in a place. Returns the component.
- **render()**: Renders immediately instead of at the end of the turn. Returns the component.

### Static Methods

- **fromContext(...names)**: Returns computed properties that read context. See [Context](#context).
- See also [Template Functions](#template-functions).

### Protected Members

- **_component({ component, config, constructorFunction })**: Renders a nested component. See [Nested Components](#nested-components).
- **_signal**: An `AbortSignal` that's aborted when the component is destroyed.
- **_template()**: Returns what the component looks like. Override this.

### Events

| Event | Data | Description |
| --- | --- | --- |
| `connect` | `{ place }` | The component is on the page |
| `disconnect` | | The component is no longer on the page |
| `render` | | The component renders. The elements are up to date in the `after` stage. Prevent it in the `before` stage to keep the component as it is |
| `renderError` | `{ error }` | The component couldn't render. Prevent it to handle the error yourself |
| `[property]Change` | | A state property changed. See [isotropic-state](https://www.npmjs.com/package/isotropic-state) |

`connect`, `disconnect`, and `render` don't bubble. All other events do, so compare `event.publisher` to the component if you're only interested in its own events.

## Troubleshooting

**The page doesn't change when something else does.** Only state is tracked. See [The Template](#the-template). If that isn't the reason, there may be more than one copy of `isotropic-state` in `node_modules`. Each copy only tracks its own objects. Use `npm ls isotropic-state` to find out.

**`Cannot create property 'changeEventName' on number`.** There's a plain value in `_state`. Use `count: { initFunction: () => 0 }` instead of `count: 0`.

**A property is always `undefined`.** The same name is in both `_computed` and `_state`. One of them may be inherited.

**A computed property throws an error during construction.** Computed properties are computed before the `_initialize` methods of subclasses run. Only the template waits for them. Use `?.` to read anything that `_initialize` creates.

**A nested component loses its state on every render.** Its `constructorFunction` is a new function each time. Define it outside of `_template`.

**An input doesn't show the value from the state.** `lit-html` doesn't know what a user has typed. Use `` .value=${_Component.live(this.search)} `` for inputs.

## Integration with Other Isotropic Modules

- **isotropic-state-context**: The base class, supplying state, computed properties, context, and the component tree
- **isotropic-router**: Shows a page component for each address
- **isotropic-loadable**: State that is loaded asynchronously
- **isotropic-persist-state-local-storage**: Saves state in the browser
- **isotropic-tooltip**: Shows tooltips for elements

## Contributing

Please refer to [CONTRIBUTING.md](https://github.com/ibi-group/isotropic-component/blob/main/CONTRIBUTING.md) for information on how to contribute.

## Issues

Please refer to the [issue tracker](https://github.com/ibi-group/isotropic-component/issues).

## License

BSD-3-Clause
