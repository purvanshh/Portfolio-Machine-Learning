// Shared by the Demos folders and the header, so the header's S-curve sits
// exactly over the first folder's tab curve at every width.

// The folder is drawn 340 units wide (see GlassFolder). Its back panel's tab
// rises from y=34 to y=0 between x=146 and x=198.
export const FOLDER_UNITS = 340;
export const TAB_START = 146;
export const TAB_END = 198;
export const TAB_RISE = 34;

/** A folder is 90% of its grid cell, within 240–504px. */
export function folderWidth(cellWidth) {
    return Math.floor(Math.max(240, Math.min(504, cellWidth * 0.9)));
}

/**
 * The width of one cell of the Demos grid for a given content width. These
 * breakpoints and gaps mirror `.demo-grid` in App.css: two columns with a
 * 48px gap, 28px at 860px and below, one column at 600px and below.
 */
export function demoCellWidth(contentWidth, viewportWidth) {
    if (viewportWidth <= 600) return contentWidth;
    const gap = viewportWidth <= 860 ? 28 : 48;
    return (contentWidth - gap) / 2;
}
