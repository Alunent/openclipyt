/**
 * Direcciones de donación públicas (mantenidas por el proyecto).
 * Misma wallet 0x EVM: tokens BEP-20 van por BNB Smart Chain;
 * USDC/ETH van por Ethereum. No envíes BTC/SOL nativos a esta dirección.
 */
export const DONATIONS = {
  btc: {
    label: "BTC token en BSC",
    network: "Solo BNB Smart Chain (BEP-20) · no Bitcoin on-chain / Lightning",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
  eth: {
    label: "Ethereum / USDC",
    network: "Solo red Ethereum · ETH nativo o USDC (ERC-20)",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
  sol: {
    label: "SOL token en BSC",
    network: "Solo BNB Smart Chain (BEP-20) · no Solana nativa",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
  usdt: {
    label: "USDT en BSC",
    network: "Solo BNB Smart Chain · Tether USDT (BEP-20)",
    address: "0x826d1973683330555b4d0300b78f4fab656f120e",
  },
} as const;

export type DonationKey = keyof typeof DONATIONS;
