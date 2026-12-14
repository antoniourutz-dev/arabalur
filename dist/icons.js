const glyphs = {
  'utility-pole':
    '\n  <path d="M12 2v20" />\n  <path d="M2 5h20" />\n  <path d="M3 3v2" />\n  <path d="M7 3v2" />\n  <path d="M17 3v2" />\n  <path d="M21 3v2" />\n  <path d="m19 5-7 7-7-7" />',
  sun: '\n  <circle cx="12" cy="12" r="4" />\n  <path d="M12 2v2" />\n  <path d="M12 20v2" />\n  <path d="m4.93 4.93 1.41 1.41" />\n  <path d="m17.66 17.66 1.41 1.41" />\n  <path d="M2 12h2" />\n  <path d="M20 12h2" />\n  <path d="m6.34 17.66-1.41 1.41" />\n  <path d="m19.07 4.93-1.41 1.41" />',
  spline:
    '\n  <circle cx="19" cy="5" r="2" />\n  <circle cx="5" cy="19" r="2" />\n  <path d="M5 17A12 12 0 0 1 17 5" />',
  'refresh-ccw':
    '\n  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />\n  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />\n  <path d="M16 16h5v5" />',
  'list-restart':
    '\n  <path d="M21 5H3" />\n  <path d="M7 12H3" />\n  <path d="M7 19H3" />\n  <path d="M12 18a5 5 0 0 0 9-3 4.5 4.5 0 0 0-4.5-4.5c-1.33 0-2.54.54-3.41 1.41L11 14" />\n  <path d="M11 10v4h4" />',
  'panels-top-left':
    '\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M9 21V9" />',
  'chart-area':
    '\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M7 11.207a.5.5 0 0 1 .146-.353l2-2a.5.5 0 0 1 .708 0l3.292 3.292a.5.5 0 0 0 .708 0l4.292-4.292a.5.5 0 0 1 .854.353V16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" />',
  'file-spreadsheet':
    '\n  <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <path d="M8 13h2" />\n  <path d="M14 13h2" />\n  <path d="M8 17h2" />\n  <path d="M14 17h2" />',
  braces:
    '\n  <path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1" />\n  <path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1" />',
  'panel-bottom-open':
    '\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 15h18" />\n  <path d="m9 10 3-3 3 3" />',
  search: '<path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />',
  bookmark:
    '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />',
  map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />\n  <path d="M15 5.764v15" />\n  <path d="M9 3.236v15" />',
  layers:
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
  'layers-3':
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
  'building-2':
    '<path d="M10 12h4" />\n  <path d="M10 8h4" />\n  <path d="M14 21v-3a2 2 0 0 0-4 0v3" />\n  <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />\n  <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />',
  'columns-2':
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M12 3v18" />',
  'columns-3':
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />',
  scale:
    '<path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />',
  'panel-left-close':
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />\n  <path d="m16 15-3-3 3-3" />',
  'panel-left-open':
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />\n  <path d="m14 9 3 3-3 3" />',
  'list-filter':
    '<path d="M2 5h20" />\n  <path d="M6 12h12" />\n  <path d="M9 19h6" />',
  'arrow-down-wide-narrow':
    '<path d="m3 16 4 4 4-4" />\n  <path d="M7 20V4" />\n  <path d="M11 4h10" />\n  <path d="M11 8h7" />\n  <path d="M11 12h4" />',
  'arrow-up-down':
    '<path d="m21 16-4 4-4-4" />\n  <path d="M17 20V4" />\n  <path d="m3 8 4-4 4 4" />\n  <path d="M7 4v16" />',
  'book-open':
    '<path d="M12 5v16" />\n  <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />',
  info: '<circle cx="12" cy="12" r="10" />\n  <path d="M12 16v-4" />\n  <path d="M12 8h.01" />',
  'circle-help':
    '<circle cx="12" cy="12" r="10" />\n  <path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" />\n  <path d="M12 17h.01" />',
  'circle-check':
    '<circle cx="12" cy="12" r="10" />\n  <path d="m16 9-5.5 5.5L8 12" />',
  'circle-dot':
    '<circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />',
  check: '<path d="M20 6 9 17l-5-5" />',
  'check-check':
    '<path d="M18 6 7 17l-5-5" />\n  <path d="m22 10-7.5 7.5L13 16" />',
  'chevron-down': '<path d="m6 9 6 6 6-6" />',
  'chevron-up': '<path d="m18 15-6-6-6 6" />',
  'chevron-left': '<path d="m15 18-6-6 6-6" />',
  'chevron-right': '<path d="m9 18 6-6-6-6" />',
  download:
    '<path d="M12 15V3" />\n  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />\n  <path d="m7 10 5 5 5-5" />',
  printer:
    '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />\n  <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />\n  <rect x="6" y="14" width="12" height="8" rx="1" />',
  x: '<path d="M18 6 6 18" />\n  <path d="m6 6 12 12" />',
  plus: '<path d="M5 12h14" />\n  <path d="M12 5v14" />',
  minus: '<path d="M5 12h14" />',
  expand:
    '<path d="m15 15 6 6" />\n  <path d="m15 9 6-6" />\n  <path d="M21 16v5h-5" />\n  <path d="M21 8V3h-5" />\n  <path d="M3 16v5h5" />\n  <path d="m3 21 6-6" />\n  <path d="M3 8V3h5" />\n  <path d="M9 9 3 3" />',
  shrink:
    '<path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8" />\n  <path d="M9 19.8V15m0 0H4.2M9 15l-6 6" />\n  <path d="M15 4.2V9m0 0h4.8M15 9l6-6" />\n  <path d="M9 4.2V9m0 0H4.2M9 9 3 3" />',
  square: '<rect width="18" height="18" x="3" y="3" rx="2" />',
  'square-check':
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="m16 9-5.5 5.5L8 12" />',
  'sliders-horizontal':
    '<path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />',
  'sliders-vertical':
    '<path d="M10 8h4" />\n  <path d="M12 21v-9" />\n  <path d="M12 8V3" />\n  <path d="M17 16h4" />\n  <path d="M19 12V3" />\n  <path d="M19 21v-5" />\n  <path d="M3 14h4" />\n  <path d="M5 10V3" />\n  <path d="M5 21v-7" />',
  filter:
    '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z" />',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />',
  'scan-line':
    '<path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n  <path d="M7 12h10" />',
  maximize:
    '<path d="M8 3H5a2 2 0 0 0-2 2v3" />\n  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />\n  <path d="M3 16v3a2 2 0 0 0 2 2h3" />\n  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />',
  'maximize-2':
    '<path d="M15 3h6v6" />\n  <path d="m21 3-7 7" />\n  <path d="m3 21 7-7" />\n  <path d="M9 21H3v-6" />',
  minimize:
    '<path d="M8 3v3a2 2 0 0 1-2 2H3" />\n  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />\n  <path d="M3 16h3a2 2 0 0 1 2 2v3" />\n  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />',
  'minimize-2':
    '<path d="m14 10 7-7" />\n  <path d="M20 10h-6V4" />\n  <path d="m3 21 7-7" />\n  <path d="M4 14h6v6" />',
  'locate-fixed':
    '<line x1="2" x2="5" y1="12" y2="12" />\n  <line x1="19" x2="22" y1="12" y2="12" />\n  <line x1="12" x2="12" y1="2" y2="5" />\n  <line x1="12" x2="12" y1="19" y2="22" />\n  <circle cx="12" cy="12" r="7" />\n  <circle cx="12" cy="12" r="3" />',
  crosshair:
    '<circle cx="12" cy="12" r="10" />\n  <line x1="22" x2="18" y1="12" y2="12" />\n  <line x1="6" x2="2" y1="12" y2="12" />\n  <line x1="12" x2="12" y1="6" y2="2" />\n  <line x1="12" x2="12" y1="22" y2="18" />',
  satellite:
    '<path d="m13.5 6.5-3.148-3.148a1.205 1.205 0 0 0-1.704 0L6.352 5.648a1.205 1.205 0 0 0 0 1.704L9.5 10.5" />\n  <path d="M16.5 7.5 19 5" />\n  <path d="m17.5 10.5 3.148 3.148a1.205 1.205 0 0 1 0 1.704l-2.296 2.296a1.205 1.205 0 0 1-1.704 0L13.5 14.5" />\n  <path d="M9 21a6 6 0 0 0-6-6" />\n  <path d="M9.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l4.296-4.296a1.205 1.205 0 0 0 0-1.704l-2.296-2.296a1.205 1.205 0 0 0-1.704 0z" />',
  'map-pin':
    '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />\n  <circle cx="12" cy="10" r="3" />',
  'map-pin-off':
    '<path d="M12.75 7.09a3 3 0 0 1 2.16 2.16" />\n  <path d="M17.072 17.072c-1.634 2.17-3.527 3.912-4.471 4.727a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 1.432-4.568" />\n  <path d="m2 2 20 20" />\n  <path d="M8.475 2.818A8 8 0 0 1 20 10c0 1.183-.31 2.377-.81 3.533" />\n  <path d="M9.13 9.13a3 3 0 0 0 3.74 3.74" />',
  warehouse:
    '<path d="M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11" />\n  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z" />\n  <path d="M6 13h12" />\n  <path d="M6 17h12" />',
  'land-plot':
    '<path d="m12 8 6-3-6-3v10" />\n  <path d="m8 11.99-5.5 3.14a1 1 0 0 0 0 1.74l8.5 4.86a2 2 0 0 0 2 0l8.5-4.86a1 1 0 0 0 0-1.74L16 12" />\n  <path d="m6.49 12.85 11.02 6.3" />\n  <path d="M17.51 12.85 6.5 19.15" />',
  'square-dashed':
    '<path d="M5 3a2 2 0 0 0-2 2" />\n  <path d="M19 3a2 2 0 0 1 2 2" />\n  <path d="M21 19a2 2 0 0 1-2 2" />\n  <path d="M5 21a2 2 0 0 1-2-2" />\n  <path d="M9 3h1" />\n  <path d="M9 21h1" />\n  <path d="M14 3h1" />\n  <path d="M14 21h1" />\n  <path d="M3 9v1" />\n  <path d="M21 9v1" />\n  <path d="M3 14v1" />\n  <path d="M21 14v1" />',
  pentagon:
    '<path d="M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z" />',
  shapes:
    '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />\n  <circle cx="17.5" cy="17.5" r="3.5" />',
  ruler:
    '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />',
  route:
    '<path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />',
  'move-diagonal-2':
    '<path d="M19 13v6h-6" />\n  <path d="M5 11V5h6" />\n  <path d="m5 5 14 14" />',
  'briefcase-business':
    '<path d="M12 12h.01" />\n  <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />\n  <path d="M22 13a18.15 18.15 0 0 1-20 0" />\n  <rect width="20" height="14" x="2" y="6" rx="2" />',
  'file-text':
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <path d="M10 9H8" />\n  <path d="M16 13H8" />\n  <path d="M16 17H8" />',
  globe:
    '<circle cx="12" cy="12" r="10" />\n  <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />\n  <path d="M2 12h20" />',
  mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" />\n  <rect x="2" y="4" width="20" height="16" rx="2" />',
  phone:
    '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />',
  'circle-x':
    '<circle cx="12" cy="12" r="10" />\n  <path d="m15 9-6 6" />\n  <path d="m9 9 6 6" />',
  plane:
    '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2" />',
  'train-front':
    '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1" />\n  <path d="m9 15-1-1" />\n  <path d="m15 15 1-1" />\n  <path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z" />\n  <path d="m8 19-2 3" />\n  <path d="m16 19 2 3" />',
  factory:
    '<path d="M12 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />\n  <path d="M8 16h.01" />',
  navigation:
    '<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z" />',
  'share-2':
    '<circle cx="18" cy="5" r="3" />\n  <circle cx="6" cy="12" r="3" />\n  <circle cx="18" cy="19" r="3" />\n  <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />\n  <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />',
  'trash-2':
    '<path d="M10 11v6" />\n  <path d="M14 11v6" />\n  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />\n  <path d="M3 6h18" />\n  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />\n  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  'refresh-cw':
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />\n  <path d="M8 16H3v5" />',
  list: '<path d="M3 5h.01" />\n  <path d="M3 12h.01" />\n  <path d="M3 19h.01" />\n  <path d="M8 5h13" />\n  <path d="M8 12h13" />\n  <path d="M8 19h13" />',
  compass:
    '<circle cx="12" cy="12" r="10" />\n  <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />',
  waves:
    '<path d="M2 12q2.5 2 5 0t5 0 5 0 5 0" />\n  <path d="M2 19q2.5 2 5 0t5 0 5 0 5 0" />\n  <path d="M2 5q2.5 2 5 0t5 0 5 0 5 0" />',
  'triangle-alert':
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />\n  <path d="M12 9v4" />\n  <path d="M12 17h.01" />',
  target:
    '<circle cx="12" cy="12" r="10" />\n  <circle cx="12" cy="12" r="6" />\n  <circle cx="12" cy="12" r="2" />',
  'map-pinned':
    '<path d="M18 8c0 3.613-3.869 7.429-5.393 8.795a1 1 0 0 1-1.214 0C9.87 15.429 6 11.613 6 8a6 6 0 0 1 12 0" />\n  <path d="M4.474 15h-.197a1 1 0 0 0-.969.753l-1.097 4.35a1.5 1.5 0 0 0 1.444 1.898L20.344 22a1.5 1.5 0 0 0 1.446-1.897l-1.098-4.35a1 1 0 0 0-.969-.753h-.197" />\n  <circle cx="12" cy="8" r="2" />',
  'mouse-pointer-click':
    '<path d="M14 4.1 12 6" />\n  <path d="m5.1 8-2.9-.8" />\n  <path d="m6 12-1.9 2" />\n  <path d="M7.2 2.2 8 5.1" />\n  <path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" />',
  waypoints:
    '<path d="m10.586 5.414-5.172 5.172" />\n  <path d="m18.586 13.414-5.172 5.172" />\n  <path d="M6 12h12" />\n  <circle cx="12" cy="20" r="2" />\n  <circle cx="12" cy="4" r="2" />\n  <circle cx="20" cy="12" r="2" />\n  <circle cx="4" cy="12" r="2" />',
  'layers-2':
    '<path d="M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z" />\n  <path d="m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845" />',
  radar:
    '<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34" />\n  <path d="M4 6h.01" />\n  <path d="M2.29 9.62a10 10 0 1 0 19.02-1.27" />\n  <path d="M16.24 7.76a6 6 0 1 0-8.01 8.91" />\n  <path d="M12 18h.01" />\n  <path d="M17.99 11.66a6 6 0 0 1-2.22 5.01" />\n  <circle cx="12" cy="12" r="2" />\n  <path d="m13.41 10.59 5.66-5.66" />',
  sparkles:
    '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />\n  <path d="M20 2v4" />\n  <path d="M22 4h-4" />\n  <circle cx="4" cy="20" r="2" />',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />\n  <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />\n  <path d="M7 3v4a1 1 0 0 0 1 1h7" />',
  'external-link':
    '<path d="M15 3h6v6" />\n  <path d="M10 14 21 3" />\n  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />',
  'rotate-ccw':
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />',
  'clipboard-check':
    '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" />\n  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />\n  <path d="m9 14 2 2 4-4" />',
  weight:
    '<circle cx="12" cy="5" r="3" />\n  <path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z" />',
  hexagon:
    '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16" />',
  signpost:
    '<path d="M12 13v8" />\n  <path d="M12 3v3" />\n  <path d="M2.354 10.354a1.207 1.207 0 0 1 0-1.708l2.06-2.06A2 2 0 0 1 5.828 6h12.344a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H5.828a2 2 0 0 1-1.414-.586z" />',
  'chart-no-axes-column-increasing':
    '<path d="M5 21v-6" />\n  <path d="M12 21V9" />\n  <path d="M19 21V3" />',
  blend: '<circle cx="15" cy="9" r="7" />\n  <circle cx="9" cy="15" r="7" />',
  'badge-check':
    '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m16 9-5.5 5.5L8 12" />',
  'notebook-pen':
    '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" />\n  <path d="M2 6h4" />\n  <path d="M2 10h4" />\n  <path d="M2 14h4" />\n  <path d="M2 18h4" />\n  <path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />',
  binoculars:
    '<path d="M10 10h4" />\n  <path d="M19 7V4a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3" />\n  <path d="M20 21a2 2 0 0 0 2-2v-3.851c0-1.39-2-2.962-2-4.829V8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v11a2 2 0 0 0 2 2z" />\n  <path d="M22 16H2" />\n  <path d="M4 21a2 2 0 0 1-2-2v-3.851c0-1.39 2-2.962 2-4.829V8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2z" />\n  <path d="M9 7V4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v3" />',
  'circle-dashed':
    '<path d="M10.1 2.182a10 10 0 0 1 3.8 0" />\n  <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />\n  <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />\n  <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />\n  <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />\n  <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />\n  <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />\n  <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />',
  'circle-plus':
    '<circle cx="12" cy="12" r="10" />\n  <path d="M8 12h8" />\n  <path d="M12 8v8" />',
  history:
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />\n  <path d="M12 7v5l4 2" />',
  'parking-square':
    '<path d="M9 12h4a2 2 0 0 0 0-4H9.5a.5.5 0 0 0-.5.5V16" />\n  <rect width="18" height="18" x="3" y="3" rx="2" />',
};

Object.assign(glyphs, {
  'person-standing':
    '<path d="M12 8v6" />\n  <path d="m16 21-.59-1.27A32.6 32.6 0 0 0 12 14a32.6 32.6 0 0 0-3.41 5.73L8 21" />\n  <path d="M5 6s3.5 2 7 2 7-2 7-2" />\n  <circle cx="12" cy="4" r="1" fill="currentColor" />',
  'arrow-up': '<path d="m5 12 7-7 7 7" />\n  <path d="M12 19V5" />',
  'arrow-down': '<path d="M12 5v14" />\n  <path d="m19 12-7 7-7-7" />',
  'scan-search':
    '<path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n  <circle cx="12" cy="12" r="3" />\n  <path d="m16 16-1.9-1.9" />',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />',
  'chevron-right': '<path d="m9 18 6-6-6-6" />',
  'rotate-3d':
    '<path d="m15.194 13.707 3.814 1.86-1.86 3.814" />\n  <path d="M16.472 7.528A5 10 0 1 0 13 21.798" />\n  <path d="M21.798 11A10 5 0 1 0 19 15.57" />',
  'move-horizontal':
    '<path d="m18 8 4 4-4 4" />\n  <path d="M2 12h20" />\n  <path d="m6 8-4 4 4 4" />',
  'move-vertical':
    '<path d="M12 2v20" />\n  <path d="m8 18 4 4 4-4" />\n  <path d="m8 6 4-4 4 4" />',
});

Object.assign(glyphs, {
  truck:
    '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />\n  <path d="M15 18H9" />\n  <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />\n  <circle cx="17" cy="18" r="2" />\n  <circle cx="7" cy="18" r="2" />',
  'plug-zap':
    '<path d="M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z" />\n  <path d="m2 22 3-3" />\n  <path d="M7.5 13.5 10 11" />\n  <path d="M10.5 16.5 13 14" />\n  <path d="m18 3-4 4h6l-4 4" />',
  plug: '<path d="M12 22v-5" />\n  <path d="M15 8V2" />\n  <path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z" />\n  <path d="M9 8V2" />',
  factory:
    '<path d="M12 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />\n  <path d="M8 16h.01" />',
  calculator:
    '<rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />',
  mountain:
    '<path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.061.135-6 17A1 1 0 0 0 3 21h18a1 1 0 0 0 .942-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z" />',
  'chart-no-axes-combined':
    '<path d="M12 16v5" />\n  <path d="M16 14.639V21" />\n  <path d="M20 10.656V21" />\n  <path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" />\n  <path d="M4 18.463V21" />\n  <path d="M8 14.656V21" />',
  'clipboard-check':
    '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" />\n  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />\n  <path d="m9 14 2 2 4-4" />',
  'file-down':
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <path d="M12 18v-6" />\n  <path d="m9 15 3 3 3-3" />',
  'file-text':
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <path d="M10 9H8" />\n  <path d="M16 13H8" />\n  <path d="M16 17H8" />',
  'hard-hat':
    '<path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5" />\n  <path d="M14 6a6 6 0 0 1 6 6v3" />\n  <path d="M4 15v-3a6 6 0 0 1 6-6" />\n  <rect x="2" y="15" width="20" height="4" rx="1" />',
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',
  pause:
    '<rect x="14" y="3" width="5" height="18" rx="1" />\n  <rect x="5" y="3" width="5" height="18" rx="1" />',
  flame:
    '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />',
  droplets:
    '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05" />\n  <path d="M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" />',
  cable:
    '<path d="M17 19a1 1 0 0 1-1-1v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2a1 1 0 0 1-1 1z" />\n  <path d="M17 21v-2" />\n  <path d="M19 14V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V10" />\n  <path d="M21 21v-2" />\n  <path d="M3 5V3" />\n  <path d="M4 10a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2z" />\n  <path d="M7 5V3" />',
  zap: '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />',
  'list-filter':
    '<path d="M2 5h20" />\n  <path d="M6 12h12" />\n  <path d="M9 19h6" />',
  'circle-check':
    '<circle cx="12" cy="12" r="10" />\n  <path d="m16 9-5.5 5.5L8 12" />',
  'circle-alert':
    '<circle cx="12" cy="12" r="10" />\n  <line x1="12" x2="12" y1="8" y2="12" />\n  <line x1="12" x2="12.01" y1="16" y2="16" />',
  'chart-column-big':
    '<path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <rect x="15" y="5" width="4" height="12" rx="1" />\n  <rect x="7" y="8" width="4" height="9" rx="1" />',
  'settings-2':
    '<path d="M14 17H5" />\n  <path d="M19 7h-9" />\n  <circle cx="17" cy="17" r="3" />\n  <circle cx="7" cy="7" r="3" />',
  'chevrons-up-down': '<path d="m7 15 5 5 5-5" />\n  <path d="m7 9 5-5 5 5" />',
  'wand-sparkles':
    '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" />\n  <path d="m14 7 3 3" />\n  <path d="M5 6v4" />\n  <path d="M19 14v4" />\n  <path d="M10 2v2" />\n  <path d="M7 8H3" />\n  <path d="M21 16h-4" />\n  <path d="M11 3H9" />',
  'sliders-horizontal':
    '<path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />',
  'badge-euro':
    '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="M7 12h5" />\n  <path d="M15 9.4a4 4 0 1 0 0 5.2" />',
  'circle-help':
    '<circle cx="12" cy="12" r="10" />\n  <path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" />\n  <path d="M12 17h.01" />',
  'badge-check':
    '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m16 9-5.5 5.5L8 12" />',
});
