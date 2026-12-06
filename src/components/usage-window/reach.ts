export default {
  name: 'UsageWindow',
  service: 'playground',
  steps: [
    { click: 'UsageWindow', role: 'link' },
    { snapshot: 'UsageWindow', role: 'heading' },
  ],
};
