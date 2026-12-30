import _later from 'isotropic-later';

// Components render in microtasks, so the first turn is enough for them, no matter how deeply they're nested. The second one is for work that was scheduled with _later.soon during a render.
export default async () => {
    await _later.soon();
    await _later.soon();
};
