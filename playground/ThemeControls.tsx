import { useState } from 'react';
import { Choice } from './Choice.tsx';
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
      <legend className="hidden">Theme</legend>
      <Choice
        legend="Scheme"
        name="scheme"
        value={scheme}
        onChange={setScheme}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />
      <Choice
        legend="Density"
        name="density"
        value={density}
        onChange={setDensity}
        options={[
          { value: 'comfortable', label: 'Comfortable' },
          { value: 'compact', label: 'Compact' },
        ]}
      />
      <Choice
        legend="Text"
        name="text"
        value={text}
        onChange={setText}
        options={[
          { value: 'normal', label: 'Normal' },
          { value: 'large', label: 'Large' },
          { value: 'dense', label: 'Dense' },
        ]}
      />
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
