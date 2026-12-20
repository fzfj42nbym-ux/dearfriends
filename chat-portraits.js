/* Chat-only portraits. Keep these head crops separate from the full-size house sprites. */
(() => {
  'use strict';
  const characterIds = [
    'kazar','alice','misha','diana','artemiy','marina',
    'khariton','natasha','yulia','nikita','lena','kira',
    'dima','sasha','vitya','vova','jenya'
  ];
  // Center X, top Y and square size, measured in a 160-unit-wide source cell.
  const crops = [
    [81,3,95], [80,8,90], [81,3,90], [80,7,100], [72,5,96], [75,7,93],
    [78,8,88], [77,9,97], [77,10,99], [74,12,84], [77,0,81], [77,11,94],
    [80,9,85], [77,5,87], [77,3,86], [76,6,92], [73,7,88]
  ];
  const portraits = new Map(characterIds.map((id, i) => {
    const cols = i < 12 ? 6 : 5;
    const source = i === 10 ? 'lena' : Math.floor(i / 6);
    // Use sheet-native pixel coordinates here to avoid stretching faces.
    const sourceWidth = i === 10 ? 846 : 2172;
    const width = i === 10 ? sourceWidth : sourceWidth / cols;
    const [center, top, size] = crops[i];
    const getSvg = (w, h, start = 0, cell = w) => {
      const unit = cell / 160;
      const frame = [start + (center - size / 2) * unit, top * unit, size * unit, size * unit];
      return `<svg class="chat-portrait" viewBox="${frame.join(' ')}" overflow="hidden" aria-hidden="true" focusable="false"><image href="assets/pixel/${source}.png" width="${w}" height="${h}"/></svg>`;
    };
    return [id, i === 10 ? getSvg(sourceWidth,1860) : getSvg(sourceWidth,724,(i % 6) * width,width)];
  }));
  window.characterPortrait = character => portraits.get(character) || '';
})();
