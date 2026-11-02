const assetBase: string = import.meta.env.VITE_ASSET_BASE ?? '';

export const config = {
  assetBase: assetBase.replace(/\/+$/, ''),
};
