import type { Item, Project } from './store';

/** The template's example library, shown in a browser preview where the app cannot read folders. */
const at = (y: number, m: number, d: number) => Math.round(new Date(y, m - 1, d).getTime() / 1000);
const obj = (name: string, folder: string, meta: string, art: number, ext = '3dm'): Item & { meta: string } => ({
  path: 'D:\\Bibliotheek\\' + folder + '\\' + name + '.' + ext, name, ext, size: 2_400_000 + art * 310_000, modified: at(2026, 12, 10 - art), category: '3D objecten',
  folders: [folder], link: 'Bibliotheek', preview: null, art, meta,
});
const PROJECTS: Project[] = [
  { path: 'D:\\Projecten\\Woning Bloemendaal', name: 'Woning Bloemendaal', modified: at(2026, 12, 10), link: 'Projecten' },
  { path: 'D:\\Projecten\\Atelier Haarlem', name: 'Atelier Haarlem', modified: at(2026, 11, 28), link: 'Projecten' },
];
const doc = (path: string, name: string, ext: string, category = 'Projecten'): Item => ({ path, name, ext, size: 820_000, modified: at(2026, 12, 9), category, folders: [], link: 'Projecten', preview: null });

export const DEMO = {
  items: [
    obj('Aspen Armchair AS10S', 'Meubels', 'Stoelen · Volumen', 0),
    obj('WF Res Coffee Table 05', 'Meubels', 'Tafels', 1),
    obj('WF Res Floor Lamp 02', 'Verlichting', 'Verlichting', 2),
    obj('WF Res Indoor Plant 03', 'Decoratie', 'Planten', 3),
    obj('Mandarin Sofa 3-zits', 'Meubels', 'Banken · Volumen', 4),
    obj('Empty floor box Ø60', 'Installatie', 'Installatie · rond', 5),
    obj('WF Res Books 02', 'Decoratie', 'Decoratie', 6),
    obj('Pendel Linea 120', 'Verlichting', 'Verlichting', 7),
    doc('D:\\Projecten\\Woning Bloemendaal\\DO toelichting Bloemendaal.pdf', 'DO toelichting Bloemendaal', 'pdf'),
    doc('D:\\Projecten\\Woning Bloemendaal\\Projectomschrijving Bloemendaal.docx', 'Projectomschrijving Bloemendaal', 'docx'),
    doc('D:\\Bibliotheek\\Boeken\\Licht en materiaal.epub', 'Licht en materiaal', 'epub', 'PDF-documenten'),
  ] as Item[],
  projects: PROJECTS,
  offline: [] as string[],
  truncated: false,
};
