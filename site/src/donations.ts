/**
 * Direcciones de donación — PLACEHOLDERS.
 * Sustituye estos valores por direcciones reales antes de un release público.
 * No uses estas cadenas como destinos de pago.
 */
export const DONATIONS = {
  btc: {
    label: "Bitcoin (BTC)",
    network: "Bitcoin · on-chain / Lightning (dirección on-chain de ejemplo)",
    address: "bc1qPLACEHOLDER_REPLACE_WITH_REAL_BTC_ADDRESS000000",
  },
  eth: {
    label: "Ethereum / USDC",
    network: "Ethereum · ETH o USDC (ERC-20) — misma dirección 0x",
    address: "0xPLACEHOLDER_REPLACE_WITH_REAL_ETH_OR_USDC_ADDRESS00",
  },
  sol: {
    label: "Solana (SOL)",
    network: "Solana · SOL u USDC (SPL)",
    address: "PLACEHOLDER_REPLACE_WITH_REAL_SOL_ADDRESS_000000000",
  },
} as const;

export type DonationKey = keyof typeof DONATIONS;
