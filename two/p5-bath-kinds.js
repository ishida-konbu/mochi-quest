export const BATH_KINDS = Object.freeze({
  clear: '透明な湯',
  cloudy: '濁り湯',
  herbal: '薬草湯',
  kampo: '漢方湯',
  yuzu: '柚子風呂',
});

export function bathKindOf(record) {
  const kind = record?.bathKind;
  return typeof kind === 'string' && Object.hasOwn(BATH_KINDS, kind) ? kind : 'clear';
}
