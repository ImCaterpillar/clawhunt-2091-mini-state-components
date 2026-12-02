Component({
  properties: { status: { type: String, value: 'loading' } },
  data: { phase: 'loading' },
  observers: {
    status(value: string) {
      this.setData({ phase: value === 'error' || value === 'no-more' ? value : 'loading' });
    },
  },
  methods: {
    retry() {
      if (this.data.phase === 'error') this.triggerEvent('retry');
    },
  },
});
