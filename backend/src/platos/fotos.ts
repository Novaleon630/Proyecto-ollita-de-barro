import { join } from 'path';

export const DIR_UPLOADS = join(process.cwd(), 'uploads');
export const DIR_FOTOS = join(DIR_UPLOADS, 'platos');
export const RUTA_PUBLICA_FOTOS = '/uploads/platos/';