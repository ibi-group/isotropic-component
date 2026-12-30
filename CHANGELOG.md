# isotropic-component Changelog

## 0.1.0 - 2026-12-29

Initial release. Reactive web page component built with `isotropic-state` and `lit-html`.

### What it does

A component has a `_template` method that describes what it looks like. The component renders again whenever state changes. There are no dependency lists and no manual updates.

### Features

- **Any state.** A template can read its own state, computed properties, context, and the state of other `isotropic-state` objects.
- **Efficient rendering.** A component renders once at the end of a turn, no matter how many changes were made. A component that isn't on the page doesn't render.
- **Nested components.** `_component()` renders a component inside of another one. It can be an existing component that keeps its state, or one that is created and destroyed along with the template.
- **Context and events.** Components form a tree with `isotropic-state-context`. Descendants can read what an ancestor provides, and events bubble up.
- **Cleanup.** Destroying a component also destroys its children, removes its elements, and aborts its `_signal`.
- **Contained errors.** An error in a template publishes a `renderError` event and doesn't affect the components around it.
- **Template functions.** The directives of `lit-html` that components need most are included, along with `autofocus`, `modal` for `<dialog>` elements, and a `repeat` that tracks state.
- **Helpers for tests.** `lib/show-component.js` and `lib/settle.js` work in Node.js with an imitation of the DOM and in real browsers.
- Ships as native ES modules. There is no CommonJS entry point.
- Recommends `node ^26.15.1` / `npm ^11.21.3`.

### Dependencies

`isotropic-error`, `isotropic-later`, `isotropic-make`, `isotropic-state-context`, `lit-html`.
