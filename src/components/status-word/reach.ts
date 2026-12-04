export default {
  name: 'StatusWord',
  service: 'playground',
  steps: [
    { click: 'StatusWord', role: 'link' },
    { snapshot: 'StatusWord', role: 'heading' },
  ],
};
