// Peor caso realista para el panel (ver dataset.ts). Cada valor es algo que
// una institución o persona de verdad podría tener, o el máximo que acepta
// hanetcl/functions/institutions.js: nombre corto 40, nombre completo 120,
// nombres y apellidos 80 cada uno, curso 60, correo 120. Inventados.
import type { AdminInstitution, Member } from '@/lib/hnt-admin'

const now = Date.now()
const day = 86_400_000

export const worstInstitutions: AdminInstitution[] = [
  {
    id: 'cejfs', name: 'Complejo Educacional Juanita Fernández S',
    fullName: 'Complejo Educacional Particular Subvencionado Santa Teresa de los Andes Juanita Fernández Solar de Puerto Varas',
    rosterCount: 2000, hasInviteCode: true, inviteUpdatedAt: now - 2 * day, logoUrl: null, bannerUrl: null, cityId: 'temuco',
    closure: { kind: 'maintenance', message: null, from: null, until: now + 40 * day, teachers: true, active: true },
  },
  { id: 'nu', name: 'Ñu', fullName: '', rosterCount: 1, hasInviteCode: false, inviteUpdatedAt: null, logoUrl: null, bannerUrl: null },
  { id: 'lsj', name: 'Liceo Bicentenario de Excelencia Polivale', fullName: 'Liceo Bicentenario de Excelencia Polivalente San José de la Mariquina', rosterCount: 0, hasInviteCode: false, inviteUpdatedAt: null, logoUrl: 'https://example.invalid/escudo-roto.png', bannerUrl: null },
  { id: 'cmj', name: 'Colegio Mañío Juárez', fullName: 'Colegio Mañío Juárez', rosterCount: 12, hasInviteCode: true, inviteUpdatedAt: now - 300 * day, logoUrl: null, bannerUrl: null },
  { id: 'ea', name: 'Escuela Artística Armando Dufey Blanc', fullName: 'Escuela Artística Armando Dufey Blanc', rosterCount: 845, hasInviteCode: true, inviteUpdatedAt: now - day, logoUrl: null, bannerUrl: null },
  { id: 'ins', name: 'INSUCO', fullName: 'Instituto Superior de Comercio', rosterCount: 1184, hasInviteCode: true, inviteUpdatedAt: now - 9 * day, logoUrl: null, bannerUrl: null },
  { id: 'trash-long', name: 'Colegio Particular Pagado Andino del Sur', fullName: 'Colegio Particular Pagado Andino del Sur', rosterCount: 40, hasInviteCode: true, inviteUpdatedAt: null, logoUrl: null, bannerUrl: null, deletion: { at: now - 3 * day, purgeAt: now + 27 * day, purging: false } },
]

const long = (first: string, last: string, curso: string, email: string | null, extra: Partial<Member> = {}): Member => ({
  rut: `2${Math.floor(Math.random() * 9_000_000 + 1_000_000)}-${Math.floor(Math.random() * 10)}`,
  fullName: `${first} ${last}`, curso, email, uid: `w${Math.random().toString(36).slice(2, 8)}`, role: 'Estudiante', ...extra,
})

const firstMembers: Member[] = [
  long('María de los Ángeles Francisca Antonia', 'Wiśniewska-Kowalczyk Riquelme de la Fuente Echeverría', 'Cuarto Medio Técnico Profesional Administración Mención RRHH', 'maria.delosangeles.wisniewska-kowalczyk.riquelme@estudiantes.complejoeducacionaljuanitafernandez.cl', { role: 'Directiva' }),
  long('Jo', 'Li', 'Primero Medio A', 'jo@l.cl', { role: 'Admin' }),
  long('Bartholomew', 'Fitzgerald-Montgomery III', 'Docente', 'bartholomew.fitzgerald-montgomery@northwind-industries-holdings.example.com', { role: 'Profesor' }),
  long('Nguyễn Thị', 'Phương Thảo', 'Segundo Medio K', 'phuong.thao.nguyen@liceo.cl', { uid: null, role: null, pendingRole: 'Profesor' }),
  long('Ignacio', 'Pérez Díaz', 'Tercero Medio A', 'ignacio.perez@liceo.cl', { blocked: true }),
  long('Mapuche Ayelén', 'Huenchullán Llancaqueo', 'Segundo Medio K', null, { role: 'CEE' }),
  long('Valentina', 'Muñoz', 'Segundo Medio K', 'valentina.munoz@liceo.cl', { uid: null, role: null }),
]

const filler = Array.from({ length: 993 }, (_, index) =>
  long(`Estudiante ${index + 1}`, 'Apellido Apellido', `${['Primero', 'Segundo', 'Tercero', 'Cuarto'][index % 4]} Medio ${'ABCDEFGHIJK'[index % 11]}`, `estudiante${index + 1}@liceo.cl`, index % 3 === 0 ? { uid: null, role: null } : {}),
)

export const worstMembers: Record<string, Member[]> = {
  cejfs: [...firstMembers, ...filler],
  nu: [long('A', 'B', 'Primero Medio A', 'a@b.cl', { uid: null, role: null })],
  cmj: firstMembers.slice(0, 3),
}
