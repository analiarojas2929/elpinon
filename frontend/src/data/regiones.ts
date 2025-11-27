export interface Region {
  id: string;
  nombre: string;
  codigo: string;
}

export interface Comuna {
  id: string;
  nombre: string;
  region_id: string;
}

export const REGIONES: Region[] = [
  { id: '1', nombre: 'Región de Arica y Parinacota', codigo: 'AP' },
  { id: '2', nombre: 'Región de Tarapacá', codigo: 'TA' },
  { id: '3', nombre: 'Región de Antofagasta', codigo: 'AN' },
  { id: '4', nombre: 'Región de Atacama', codigo: 'AT' },
  { id: '5', nombre: 'Región de Coquimbo', codigo: 'CO' },
  { id: '6', nombre: 'Región de Valparaíso', codigo: 'VA' },
  { id: '7', nombre: 'Región Metropolitana', codigo: 'RM' },
  { id: '8', nombre: 'Región del Libertador General Bernardo O\'Higgins', codigo: 'LI' },
  { id: '9', nombre: 'Región del Maule', codigo: 'ML' },
  { id: '10', nombre: 'Región de Ñuble', codigo: 'NB' },
  { id: '11', nombre: 'Región del Biobío', codigo: 'BI' },
  { id: '12', nombre: 'Región de La Araucanía', codigo: 'AR' },
  { id: '13', nombre: 'Región de Los Ríos', codigo: 'LR' },
  { id: '14', nombre: 'Región de Los Lagos', codigo: 'LL' },
  { id: '15', nombre: 'Región de Aysén del General Carlos Ibáñez del Campo', codigo: 'AI' },
  { id: '16', nombre: 'Región de Magallanes y de la Antártica Chilena', codigo: 'MA' },
];

export const COMUNAS: Comuna[] = [
  // Región Metropolitana
  { id: 'RM-1', nombre: 'Santiago', region_id: '7' },
  { id: 'RM-2', nombre: 'Providencia', region_id: '7' },
  { id: 'RM-3', nombre: 'Las Condes', region_id: '7' },
  { id: 'RM-4', nombre: 'Ñuñoa', region_id: '7' },
  { id: 'RM-5', nombre: 'Maipú', region_id: '7' },
  { id: 'RM-6', nombre: 'La Florida', region_id: '7' },
  { id: 'RM-7', nombre: 'Puente Alto', region_id: '7' },
  { id: 'RM-8', nombre: 'San Bernardo', region_id: '7' },
  { id: 'RM-9', nombre: 'Vitacura', region_id: '7' },
  { id: 'RM-10', nombre: 'Lo Barnechea', region_id: '7' },
  { id: 'RM-11', nombre: 'Peñalolén', region_id: '7' },
  { id: 'RM-12', nombre: 'La Reina', region_id: '7' },
  { id: 'RM-13', nombre: 'Macul', region_id: '7' },
  { id: 'RM-14', nombre: 'San Miguel', region_id: '7' },
  { id: 'RM-15', nombre: 'La Cisterna', region_id: '7' },
  { id: 'RM-16', nombre: 'El Bosque', region_id: '7' },
  { id: 'RM-17', nombre: 'Pedro Aguirre Cerda', region_id: '7' },
  { id: 'RM-18', nombre: 'San Joaquín', region_id: '7' },
  { id: 'RM-19', nombre: 'La Granja', region_id: '7' },
  { id: 'RM-20', nombre: 'San Ramón', region_id: '7' },
  { id: 'RM-21', nombre: 'Independencia', region_id: '7' },
  { id: 'RM-22', nombre: 'Conchalí', region_id: '7' },
  { id: 'RM-23', nombre: 'Huechuraba', region_id: '7' },
  { id: 'RM-24', nombre: 'Recoleta', region_id: '7' },
  { id: 'RM-25', nombre: 'Quilicura', region_id: '7' },
  { id: 'RM-26', nombre: 'Renca', region_id: '7' },
  { id: 'RM-27', nombre: 'Cerro Navia', region_id: '7' },
  { id: 'RM-28', nombre: 'Lo Prado', region_id: '7' },
  { id: 'RM-29', nombre: 'Quinta Normal', region_id: '7' },
  { id: 'RM-30', nombre: 'Pudahuel', region_id: '7' },
  { id: 'RM-31', nombre: 'Estación Central', region_id: '7' },
  { id: 'RM-32', nombre: 'Cerrillos', region_id: '7' },
  { id: 'RM-33', nombre: 'Maipú', region_id: '7' },
  { id: 'RM-34', nombre: 'La Pintana', region_id: '7' },
  
  // Región de Valparaíso
  { id: 'VA-1', nombre: 'Valparaíso', region_id: '6' },
  { id: 'VA-2', nombre: 'Viña del Mar', region_id: '6' },
  { id: 'VA-3', nombre: 'Concón', region_id: '6' },
  { id: 'VA-4', nombre: 'Quilpué', region_id: '6' },
  { id: 'VA-5', nombre: 'Villa Alemana', region_id: '6' },
  { id: 'VA-6', nombre: 'San Antonio', region_id: '6' },
  { id: 'VA-7', nombre: 'Quillota', region_id: '6' },
  { id: 'VA-8', nombre: 'La Calera', region_id: '6' },
  { id: 'VA-9', nombre: 'Los Andes', region_id: '6' },
  { id: 'VA-10', nombre: 'San Felipe', region_id: '6' },
  
  // Agregar más comunas según necesidad
];

export const getComunasByRegion = (regionId: string): Comuna[] => {
  return COMUNAS.filter(comuna => comuna.region_id === regionId);
};

export const getRegionByNombre = (nombre: string): Region | undefined => {
  return REGIONES.find(region => region.nombre === nombre);
};
