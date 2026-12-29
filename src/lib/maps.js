// Map tiles.
//
// The default is OpenStreetMap's community tile server. Its usage policy does
// not cover heavy production traffic, so point VITE_MAP_TILE_URL at a paid or
// self-hosted provider (Thunderforest, Stadia, MapTiler, Protomaps…) as the
// site grows, and keep the attribution accurate for that provider.
//
// Example:
//   VITE_MAP_TILE_URL=https://{s}.tile.thunderforest.com/cycle/{z}/{x}/{y}.png
//   VITE_MAP_TILE_ATTRIBUTION=Maps © Thunderforest, data © OpenStreetMap contributors

export const communityTiles = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const mapTiles = {
  url: import.meta.env.VITE_MAP_TILE_URL || communityTiles,
  attribution:
    import.meta.env.VITE_MAP_TILE_ATTRIBUTION ||
    '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: Number(import.meta.env.VITE_MAP_MAX_ZOOM) || 19,
};

export const usingCommunityTiles = mapTiles.url === communityTiles;
