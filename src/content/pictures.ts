/**
 * Changes the address of the first page's pictures to the ones with no calm corner in the room.
 * It does nothing to an address that has already been changed.
 */
export const withoutCalmCorner = (text: string) => text.replaceAll('/pictures/classroom', '/pictures/no-calm/classroom');
