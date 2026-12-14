/**
 * Direcciones de donación públicas (mantenidas por el proyecto).
 * BTC, SOL y USDT: BEP-20 en BNB Smart Chain. USDC: Ethereum ERC-20.
 */
export const DONATIONS = {
  btc: {
    label: "BTC (BEP-20)",
    network: "BNB Smart Chain · Bitcoin BEP-20",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
  eth: {
    label: "Ethereum / USDC",
    network: "Ethereum · ETH o USDC (ERC-20)",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
  sol: {
    label: "SOL (BEP-20)",
    network: "BNB Smart Chain · SOL BEP-20",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
  usdt: {
    label: "USDT (BEP-20)",
    network: "BNB Smart Chain · Tether USDT BEP-20",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
} as const;

export type DonationKey = keyof typeof DONATIONS;
