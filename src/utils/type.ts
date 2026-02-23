export interface priceFeedInfo {
    price: number,
    time: Date,
}
export type CandlePrice = {
  open: number;
  high: number;
  low: number;
  close: number;
  time: number;
};
export type CandlePriceV2 = {
  o: number;
  h: number;
  l: number;
  c: number;
  t: number;
  poolId: string;
};