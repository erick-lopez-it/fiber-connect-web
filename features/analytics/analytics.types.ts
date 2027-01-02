export type AnalyticsPeriod = "7d" | "30d" | "90d" | "1y";

export interface DeviceDistribution {
  device: string;
  count: number;
  percentage: number;
}

export interface BrowserDistribution {
  browser: string;
  count: number;
  percentage: number;
}

export interface CountryDistribution {
  country: string;
  count: number;
  percentage: number;
}

export interface DailyViews {
  date: string;
  count: number;
}

export interface TopPage {
  path: string;
  count: number;
}

export interface AnalyticsStats {
  totalViews: number;
  todayViews: number;
  deviceDistribution: DeviceDistribution[];
  browserDistribution: BrowserDistribution[];
  countryDistribution: CountryDistribution[];
  viewsPerDay: DailyViews[];
  topPages: TopPage[];
}
