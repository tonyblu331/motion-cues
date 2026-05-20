module.exports = {
  docs: [
    {
      type: 'doc',
      id: 'intro',
    },
    {
      type: 'category',
      label: 'API',
      link: { type: 'doc', id: 'api/index' },
      items: [
        'api/defineCue',
        'api/observeCue',
        'api/cueBus',
        'api/useCueState',
      ],
    },
  ],
};
