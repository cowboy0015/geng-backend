interface SourceData {
  _id: string;
  creator: {
    _id: string;
    name: string;
    wallet: string;
    avatar?: string;
  };
  name: string;
  ticker: string;
  description: string;
  token: string;
  tokenSupply: number;
  tokenReserves: number;
  lamportReserves: number;
  url: string;
  progressMcap: string;
  bondingCurve: boolean;
  reply: number;
  website?: string;
  twitter?: string;
  telegram?: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

interface TargetData {
  mint: string;
  poolId: string;
  configId: string;
  creator: string;
  createAt: number;
  name: string;
  symbol: string;
  description: string;
  imgUrl: string;
  platformInfo: {
    pubKey: string;
    platformClaimFeeWallet: string;
    platformLockNftWallet: string;
    transferFeeExtensionAuth: string;
    cpConfigId: string;
    platformScale: string;
    creatorScale: string;
    burnScale: string;
    feeRate: string;
    creatorFeeRate: string;
    name: string;
    web: string;
    img: string;
    platformCurve: any[];
    platformVestingWallet: string;
    platformVestingScale: string;
  };
  configInfo: {
    name: string;
    pubKey: string;
    epoch: number;
    curveType: number;
    index: number;
    migrateFee: string;
    tradeFeeRate: string;
    maxShareFeeRate: string;
    minSupplyA: string;
    maxLockRate: string;
    minSellRateA: string;
    minMigrateRateA: string;
    minFundRaisingB: string;
    protocolFeeOwner: string;
    migrateFeeOwner: string;
    migrateToAmmWallet: string;
    migrateToCpmmWallet: string;
    mintB: string;
  };
  mintB: {
    chainId: number;
    address: string;
    programId: string;
    logoURI: string;
    symbol: string;
    name: string;
    decimals: number;
    tags: any[];
    extensions: any;
  };
  decimals: number;
  supply: number;
  marketCap: number;
  volumeA: number;
  volumeB: number;
  volumeU: number;
  finishingRate: number;
  initPrice: string;
  endPrice: string;
  totalLockedAmount: number;
  cliffPeriod: string;
  unlockPeriod: string;
  startTime: number;
  totalAllocatedShare: number;
  defaultCurve: boolean;
  totalSellA: string;
  totalFundRaisingB: string;
  migrateType: string;
  mintProgramA: string;
  cpmmCreatorFeeOn: number;
  progressMcap: number
}

// 默认平台信息配置（可以根据需要修改）
const DEFAULT_PLATFORM_INFO = {
  pubKey: "2Jx4KTDrVSdWNazuGpcA8n3ZLTRGGBDxAWhuKe2Xcj2a",
  platformClaimFeeWallet: "DRayXUQXQAtFX9yyZdm6m5gtGfoQYx9X2q9WHPQb7egW",
  platformLockNftWallet: "DRayPQ7B4cfzMKfX5aHRJmnHJHfLBodt942ttFXCvpJX",
  transferFeeExtensionAuth: "DRayoevNxnK3rM5eeFbJAS1T8F9BNNxAnnhav4c73AKv",
  cpConfigId: "5MxLgy9oPdTC3YgkiePHqr3EoCRD9uLVYRQS2ANAs7wy",
  platformScale: "0",
  creatorScale: "100000",
  burnScale: "900000",
  feeRate: "2500",
  creatorFeeRate: "2500",
  name: "Raydium",
  web: "https://raydium.io/",
  img: "https://img-v1.raydium.io/share/launch_icon.png",
  platformCurve: [],
  platformVestingWallet: "11111111111111111111111111111111",
  platformVestingScale: "0"
};

// 默认配置信息（可以根据需要修改）
const DEFAULT_CONFIG_INFO = {
  name: "Constant Product Curve",
  pubKey: "7ZR4zD7PYfY2XxoG1Gxcy2EgEeGYrpxrwzPuwdUBssEt",
  epoch: 993,
  curveType: 0,
  index: 0,
  migrateFee: "0",
  tradeFeeRate: "2500",
  maxShareFeeRate: "10000",
  minSupplyA: "10000000",
  maxLockRate: "999999",
  minSellRateA: "1",
  minMigrateRateA: "1",
  minFundRaisingB: "1",
  protocolFeeOwner: "DRaySeEaQ4oFFFZNFfM8vZTZdj6ve6bqBByBg4DuLGdi",
  migrateFeeOwner: "DRays1SduYDUsRmtsRoEshsFMD1N93LW9GLjpUGu7TLW",
  migrateToAmmWallet: "DRay9TLEqeJsXr9je9yKopK137gRLXNhtNXgpAmGDTdh",
  migrateToCpmmWallet: "DRayP1Yav394wpS47WQJ5Qm6d95WTQFtGGh54cVQFmhF",
  mintB: "So11111111111111111111111111111111111111112"
};

// 默认 mintB 信息（SOL）
const DEFAULT_MINT_B = {
  chainId: 101,
  address: "So11111111111111111111111111111111111111112",
  programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  logoURI: "https://img-v1.raydium.io/icon/So11111111111111111111111111111111111111112.png",
  symbol: "dwSOL",
  name: "dwSOL",
  decimals: 9,
  tags: [],
  extensions: {}
};

function tord(source: any): TargetData {
  // 生成必要的 ID（可以根据需要修改生成逻辑）
  const generateId = () => {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    let result = '';
    for (let i = 0; i < 43; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
  };

  // 计算市场价值（示例计算，根据实际情况调整）
  const calculateMarketCap = (tokenSupply: number, lamportReserves: number): number => {
    // SOL 价格假设（需要根据实际情况获取）
    const SOL_PRICE = 150; // 假设 SOL 价格为 150 USDC
    const solAmount = lamportReserves / 1e9; // lamports 转换为 SOL
    const totalValue = solAmount * SOL_PRICE;
    const tokenPrice = totalValue / tokenSupply;
    return tokenPrice * tokenSupply;
  };

  // 计算初始价格和结束价格
  const calculatePrices = (tokenReserves: number, lamportReserves: number) => {
    const initPrice = (lamportReserves / 1e9) / tokenReserves;
    const endPrice = initPrice * 15; // 假设结束价格是初始价格的15倍
    return {
      initPrice: initPrice.toFixed(20), // 转换为字符串并保留足够精度
      endPrice: endPrice.toFixed(20)
    };
  };

  const prices = calculatePrices(source.tokenReserves, source.lamportReserves);
  const marketCap = calculateMarketCap(source.tokenSupply, source.lamportReserves);

  return {
    // 直接映射的字段
    mint: source.token,
    creator: source.creator.wallet,
    name: source.name,
    symbol: source.ticker,
    description: source.description || "",
    imgUrl: source.url,
    
    // 需要生成的 ID 字段
    poolId: source.token,
    configId: '6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX',
    
    // 时间字段转换
    createAt: new Date(source.createdAt).getTime(),
    
    // 平台信息（使用默认值，可扩展）
    platformInfo: {
      ...DEFAULT_PLATFORM_INFO,
      web: source.website || DEFAULT_PLATFORM_INFO.web,
      img: source.creator.avatar || DEFAULT_PLATFORM_INFO.img
    },
    
    // 配置信息（使用默认值）
    configInfo: {
      ...DEFAULT_CONFIG_INFO,
      curveType: source.bondingCurve ? 1 : 0 // 根据 bondingCurve 设置曲线类型
    },
    
    // mintB 信息（使用默认 SOL 配置）
    mintB: DEFAULT_MINT_B,
    
    // Token 相关字段
    decimals: 6, // 假设默认 6 位小数，根据实际情况调整
    supply: source.tokenSupply,
    marketCap: marketCap,
    
    // 交易量相关（初始为0）
    volumeA: 0,
    volumeB: 0,
    volumeU: 0,
    
    // 完成率和价格
    finishingRate: 1.04, // 默认值
    initPrice: prices.initPrice,
    endPrice: prices.endPrice,
    
    // 锁仓相关
    totalLockedAmount: 0,
    cliffPeriod: "0",
    unlockPeriod: "0",
    
    // 时间相关
    startTime: new Date(source.date).getTime() || 0,
    
    // 分配份额
    totalAllocatedShare: 0,
    
    // 曲线类型
    defaultCurve: !source.bondingCurve, // 如果 bondingCurve 为 false，则是默认曲线
    
    // 销售和募资
    totalSellA: source.tokenReserves.toString(),
    totalFundRaisingB: source.lamportReserves.toString(),
    
    // 迁移相关
    migrateType: "cpmm", // 假设为 cpmm
    mintProgramA: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", // SPL Token 程序ID
    
    // 创建者费用开关
    cpmmCreatorFeeOn: 0,
    // @ts-ignore
    lamportReserves: source.lamportReserves,
    progressMcap: source.progressMcap || 0
  };
}
export { tord };