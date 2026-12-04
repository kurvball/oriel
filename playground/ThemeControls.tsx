import { useState } from 'react';
import { useRootAttributes } from './primitives/useRootAttributes.ts';

export function ThemeControls() {
  const [scheme, setScheme] = useState('system');
  const [density, setDensity] = useState('comfortable');
  const [text, setText] = useState('normal');
  const [contrast, setContrast] = useState(false);
  const [still, setStill] = useState(false);
  useRootAttributes({
    'data-theme': scheme === 'system' ? null : scheme,
    'data-density': density === 'comfortable' ? null : density,
    'data-text-scale': text === 'normal' ? null : text,
    'data-contrast': contrast ? 'more' : null,
    'data-motion': still ? 'reduced' : null,
  });
  return (
    <fieldset className="controls">
      <legend>Theme</legend>
      <label>
        Scheme
        <select value={scheme} onChange={(event) => setScheme(event.target.value)}>
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label>
        Density
        <select value={density} onChange={(event) => setDensity(event.target.value)}>
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
      </label>
      <label>
        Text
        <select value={text} onChange={(event) => setText(event.target.value)}>
          <option value="normal">Normal</option>
          <option value="large">Large</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={contrast} onChange={(event) => setContrast(event.target.checked)} />
        More contrast
      </label>
      <label>
        <input type="checkbox" checked={still} onChange={(event) => setStill(event.target.checked)} />
        Reduce motion
      </label>
    </fieldset>
  );
}
