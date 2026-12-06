import { isUnitDone, UNIT_DONE, unitStep, useVerbProgressStore } from '@/store/verbProgressStore';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('按动词学的进度', () => {
  beforeEach(() => useVerbProgressStore.setState({ progress: {} }));

  it('完成一步就前进一步，重做前面的步骤不会让进度倒退', () => {
    const s = useVerbProgressStore.getState();
    s.completeStep('hablar', 'presente', 0);
    s.completeStep('hablar', 'presente', 1);
    expect(unitStep(useVerbProgressStore.getState().progress, 'hablar', 'presente')).toBe(2);
    s.completeStep('hablar', 'presente', 0); // 回头再看一遍表
    expect(unitStep(useVerbProgressStore.getState().progress, 'hablar', 'presente')).toBe(2);
  });

  it('五步都完成才算学完；各单元互不影响', () => {
    const s = useVerbProgressStore.getState();
    for (let k = 0; k < UNIT_DONE; k++) s.completeStep('tener', 'presente', k, k === 1 ? 1 : 0);
    const { progress } = useVerbProgressStore.getState();
    expect(isUnitDone(progress, 'tener', 'presente')).toBe(true);
    expect(isUnitDone(progress, 'tener', 'indefinido')).toBe(false);
    expect(progress['tener:presente'].mistakes).toBe(1);
  });
});
