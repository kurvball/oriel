export default {
  name: 'StatusBanner',
  service: 'playground',
  steps: [
    { click: 'StatusBanner', role: 'link' },
    { snapshot: 'StatusBanner', role: 'heading' },
  ],
};
