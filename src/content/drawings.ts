/** The made-up drawings in the art corner. Each picture is public/drawings/<id>.svg. */
export const DRAWINGS = [
  { id: 'rainbow', name: 'A rainbow' },
  { id: 'balloons', name: 'Balloons' },
  { id: 'house', name: 'A house' },
  { id: 'flowers', name: 'Flowers' },
  { id: 'cat', name: 'A cat' },
  { id: 'fish', name: 'A fish' },
] as const;

export type DrawingId = (typeof DRAWINGS)[number]['id'];

export const drawingUrl = (id: DrawingId) => `/drawings/${id}.svg`;
