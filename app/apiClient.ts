export async function request(action: string, body?: File | object) {
  if (action==='render' && body && 'otherPages' in body && (!('mode' in body) || body.mode!=='sheetPdf')) {
    body = {...body,otherPages:undefined,pageIndex:undefined};
  }
  const res = await fetch('/api/' + action, body ? {
    method: 'POST',
    body: body instanceof File ? body : JSON.stringify(body)
  } : {});
  if (!res.ok) throw Error((await res.json()).error);
  return res;
}

export const shapes = new Map<string, string[]>();

export function rememberRegions(id: string, boxes: number[][], paths: number[][][][], scan = 'legacy') {
  boxes.forEach((box, n) => {
    const [x, y, w, h] = box;
    const points = paths?.[n];
    if (points?.length) shapes.set(id + ':' + scan + ':' + box, points.map(part => 'polygon(' + part.map(([a, b]) => (a - x + .5) * 100 / w + '% ' + (b - y + .5) * 100 / h + '%').join(',') + ')'));
  });
}
