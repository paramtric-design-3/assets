/** The file types per category; the same lists as in the desktop shell (src-tauri/src/library.rs). */
const KINDS: Record<string, string[]> = {
  '3D objecten': ['3dm', 'obj', 'skp', 'fbx', 'stl', 'glb', 'gltf', 'dae', '3ds', 'max', 'blend', 'c4d', 'ifc'],
  '2D objecten': ['dwg', 'dxf', 'svg'],
  Materialen: ['jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff', 'exr', 'hdr'],
  'PDF-documenten': ['pdf', 'epub', 'docx'],
  Projecten: ['pdf', 'epub', 'docx'],
  Templates: ['docx', 'dotx', 'dwg', 'dwt', '3dm', 'skp', 'pdf', 'xlsx', 'indd'],
  Bronnen: ['pdf', 'epub', 'docx', 'jpg', 'jpeg', 'png', 'ttf', 'otf', 'woff2', 'xlsx', 'csv', 'zip'],
  Tools: ['exe', 'lnk', 'url', 'bat'],
};
export const wantedExtensions = (category: string) => KINDS[category] || [];
