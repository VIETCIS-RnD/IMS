declare module 'react-native-echarts-wrapper' {
  import { Component } from 'react';
  import { ViewStyle } from 'react-native';

  interface EChartsProps {
    option: any;
    backgroundColor?: string;
    width?: number;
    height?: number;
    style?: ViewStyle;
    onData?: (data: any) => void;
    additionalCode?: string;
    onLoadEnd?: () => void;
  }

  export class ECharts extends Component<EChartsProps> {}
}