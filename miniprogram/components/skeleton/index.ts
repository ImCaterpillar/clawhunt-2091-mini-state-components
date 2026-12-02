const DEFAULT_ROWS = 4;
const MAX_ROWS = 100;

Component({
  properties: {
    preset: { type: String, value: 'card-list' },
    rows: { type: Number, value: DEFAULT_ROWS },
  },
  data: { layout: 'card-list', rowIndexes: [0, 1, 2, 3] },
  observers: {
    'preset, rows'(preset: string, rows: number) {
      const layout = preset === 'detail' || preset === 'home' ? preset : 'card-list';
      const count = Number.isInteger(rows) && rows >= 0 && rows <= MAX_ROWS ? rows : DEFAULT_ROWS;
      this.setData({ layout, rowIndexes: layout === 'card-list' ? Array.from({ length: count }, (_, index) => index) : [] });
    },
  },
});
