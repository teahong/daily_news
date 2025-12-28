export interface NewsArticle {
  title: string;
  url: string;
  source?: string; // Sometimes available in metadata
  publishedTime?: string;
}

export interface ChartDataPoint {
  name: string;
  value: number;
}

export interface InsightData {
  summary: string;
  keyPoints: string[];
  chartData: ChartDataPoint[];
  chartTitle: string;
}

export enum Category {
  AI = '인공지능',
  EDUCATION = '교육',
  OTHER = '기타',
}

export type ViewState = 'HOME' | 'NEWS_LIST';
