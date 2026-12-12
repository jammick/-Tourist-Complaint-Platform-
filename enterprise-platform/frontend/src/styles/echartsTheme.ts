import { chartPalette, tokens } from './tokens';

export function createBaseChartOptions() {
  return {
    color: [...chartPalette],
    textStyle: {
      fontFamily: '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    },
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: tokens.surface,
      borderColor: tokens.lineStrong,
      borderWidth: 1,
      textStyle: { color: tokens.ink, fontSize: 12 },
    },
    axisLineStyle: { lineStyle: { color: tokens.line } },
    splitLineStyle: { lineStyle: { color: tokens.line } },
    axisLabelStyle: { color: tokens.ink2, fontSize: 12 },
    legendTextStyle: { color: tokens.ink2, fontSize: 12 },
  };
}
