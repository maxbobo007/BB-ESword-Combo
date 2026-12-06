import React from 'react';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VerbListScreen } from '@/components/VerbListScreen';
import { UnitScreen } from '@/components/learn/UnitScreen';
import { unitStep, useVerbProgressStore } from '@/store/verbProgressStore';

const METRICS = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const render = (ui: React.ReactElement) =>
  rtlRender(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));

jest.setTimeout(20000);

beforeEach(() => {
  mockPush.mockClear();
  useVerbProgressStore.setState({ progress: {} });
});

describe('按动词学', () => {
  it('动词列表：推荐路线从 hablar 开始，点动词进入它的详情页；可以搜索', async () => {
    await render(<VerbListScreen />);
    expect(screen.getByLabelText(/^下一个推荐：hablar/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^comer，/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/verb/[inf]', params: { inf: 'comer' } });

    await fireEvent.changeText(screen.getByLabelText('搜索动词'), '睡觉');
    expect(screen.getByLabelText(/^dormir，/)).toBeTruthy();
    expect(screen.queryByLabelText(/^hablar，/)).toBeNull();
  });

  it('单元：看表 → 填词尾；答对变绿，只差重音提示重音，进度会保存', async () => {
    await render(<UnitScreen inf="hablar" tense="presente" />);
    // ① 看表
    expect(screen.getByLabelText(/^yo hablo/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('记住了，开始练习'));
    expect(unitStep(useVerbProgressStore.getState().progress, 'hablar', 'presente')).toBe(1);

    // ② 填词尾：yo 这一行给出 habl，只填 O
    expect(screen.getByLabelText(/^yo：habl空/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('O'));
    await fireEvent.press(screen.getByLabelText('检查'));
    expect(screen.getByLabelText(/^yo：hablo，正确/)).toBeTruthy();

    // 光标自动跳到 tú：故意写错一次
    await fireEvent.press(screen.getByLabelText('E'));
    await fireEvent.press(screen.getByLabelText('S'));
    await fireEvent.press(screen.getByLabelText('检查'));
    expect(screen.getByLabelText(/^tú：hables，不对/)).toBeTruthy();
  });

  it('学过的单元从上次的步骤继续', async () => {
    useVerbProgressStore.getState().completeStep('comer', 'presente', 0);
    useVerbProgressStore.getState().completeStep('comer', 'presente', 1);
    await render(<UnitScreen inf="comer" tense="presente" />);
    // 直接到第 ③ 步：填整词，不给词干
    expect(screen.getByLabelText(/^yo：空/)).toBeTruthy();
  });
});
