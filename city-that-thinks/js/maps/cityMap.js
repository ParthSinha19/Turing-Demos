// The persistent city. Coordinates are world tiles. Add districts/nodes/roads here only.
export const cityMap = {
  id: 'civic-city',
  districts: [
    { id: 'downtown',    name: 'Downtown',          rect: [7, 6, 14, 16],  color: [74, 142, 255], ground: [58, 74, 120] },
    { id: 'residential', name: 'Residential Quarter', rect: [0, 6, 7, 16],  color: [255, 150, 90], ground: [120, 84, 82] },
    { id: 'industrial',  name: 'Industrial District', rect: [4, 16, 18, 22], color: [255, 200, 70], ground: [96, 92, 80] },
    { id: 'green',       name: 'Green District',     rect: [3, 0, 16, 6],   color: [70, 210, 120], ground: [48, 110, 84] },
    { id: 'transport',   name: 'Transport District', rect: [14, 6, 22, 16], color: [170, 110, 255], ground: [84, 78, 128] },
    { id: 'core',        name: 'Intelligence Core',  rect: [16, 0, 22, 6],  color: [46, 230, 200], ground: [40, 100, 112] },
  ],
  nodes: [
    { id: 'TH', name: 'Town Hall',     district: 'downtown',    x: 9,    y: 9,    kind: 'hall' },
    { id: 'LI', name: 'Library',       district: 'downtown',    x: 12,   y: 8,    kind: 'library' },
    { id: 'FS', name: 'Fire Station',  district: 'downtown',    x: 8.5,  y: 13,   kind: 'fire' },
    { id: 'HO', name: 'Hospital',      district: 'downtown',    x: 12,   y: 13,   kind: 'hospital' },
    { id: 'SC', name: 'Oak School',    district: 'residential', x: 3,    y: 8,    kind: 'school' },
    { id: 'BA', name: 'Bakery',        district: 'residential', x: 5.5,  y: 11,   kind: 'shop' },
    { id: 'HU', name: 'Maple House',   district: 'residential', x: 3,    y: 13.5, kind: 'house' },
    { id: 'SH', name: 'Corner Shop',   district: 'residential', x: 5.5,  y: 14.5, kind: 'shop' },
    { id: 'DE', name: 'Depot',         district: 'industrial',  x: 6,    y: 19,   kind: 'warehouse' },
    { id: 'FA', name: 'Factory',       district: 'industrial',  x: 10,   y: 18,   kind: 'factory' },
    { id: 'WA', name: 'Warehouse',     district: 'industrial',  x: 14,   y: 19.5, kind: 'warehouse' },
    { id: 'RE', name: 'Recycling',     district: 'industrial',  x: 16.5, y: 17.5, kind: 'silo' },
    { id: 'PO', name: 'Duck Pond',     district: 'green',       x: 6,    y: 3,    kind: 'pond' },
    { id: 'PA', name: 'Central Park',  district: 'green',       x: 10,   y: 3,    kind: 'park' },
    { id: 'GA', name: 'Rose Garden',   district: 'green',       x: 13,   y: 2,    kind: 'park' },
    { id: 'TR', name: 'Treehouse',     district: 'green',       x: 14.5, y: 4.5,  kind: 'tree' },
    { id: 'ST', name: 'Central Station', district: 'transport', x: 17,   y: 8,    kind: 'station' },
    { id: 'SK', name: 'Skybridge',     district: 'transport',   x: 16,   y: 12,   kind: 'bridge' },
    { id: 'BU', name: 'Bus Hub',       district: 'transport',   x: 19.5, y: 11.5, kind: 'station' },
    { id: 'FE', name: 'Ferry Dock',    district: 'transport',   x: 20.5, y: 8,    kind: 'dock' },
    { id: 'CC', name: 'CIVIC Core',    district: 'core',        x: 19,   y: 3.5,  kind: 'core' },
    { id: 'PC', name: 'Power Cell',    district: 'core',        x: 17,   y: 2,    kind: 'power' },
  ],
  edges: [
    // Downtown
    { from: 'TH', to: 'LI', weight: 3 }, { from: 'TH', to: 'FS', weight: 4 }, { from: 'LI', to: 'HO', weight: 5 },
    { from: 'FS', to: 'HO', directed: true, weight: 3 }, { from: 'TH', to: 'HO', weight: 7 },
    // Residential
    { from: 'SC', to: 'BA', weight: 4 }, { from: 'BA', to: 'HU', weight: 3 }, { from: 'BA', to: 'SH', weight: 3 },
    { from: 'HU', to: 'SH', weight: 3 }, { from: 'BA', to: 'TH', weight: 4 }, { from: 'SH', to: 'FS', weight: 3 },
    { from: 'SC', to: 'TH', directed: true, weight: 7 },
    // Industrial
    { from: 'DE', to: 'FA', weight: 4 }, { from: 'FA', to: 'WA', weight: 4 }, { from: 'WA', to: 'RE', directed: true, weight: 3 },
    { from: 'DE', to: 'SH', weight: 5 }, { from: 'FA', to: 'FS', weight: 6 }, { from: 'FA', to: 'HO', weight: 10 },
    { from: 'WA', to: 'SK', weight: 9 }, { from: 'RE', to: 'BU', weight: 9 },
    // Green
    { from: 'PO', to: 'PA', weight: 4 }, { from: 'PA', to: 'GA', weight: 3 }, { from: 'GA', to: 'TR', weight: 3 },
    { from: 'PA', to: 'TR', weight: 5 }, { from: 'PA', to: 'TH', directed: true, weight: 6 }, { from: 'PO', to: 'SC', weight: 6 },
    { from: 'GA', to: 'LI', weight: 7 }, { from: 'TR', to: 'ST', weight: 5 },
    // Transport
    { from: 'ST', to: 'SK', weight: 4 }, { from: 'SK', to: 'BU', weight: 4 }, { from: 'ST', to: 'FE', directed: true, weight: 4 },
    { from: 'BU', to: 'FE', weight: 5 }, { from: 'LI', to: 'ST', weight: 5 }, { from: 'HO', to: 'SK', weight: 5 },
    // Core
    { from: 'CC', to: 'PC', weight: 2 }, { from: 'PC', to: 'TR', weight: 4 }, { from: 'CC', to: 'ST', weight: 6 },
    { from: 'CC', to: 'TR', weight: 5 },
  ],
};
