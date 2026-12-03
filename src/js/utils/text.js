/** Pasa a minúsculas y quita acentos para que "depresion" encuentre "Depresión". */
export function normalize(text = '') {
  return String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

/** Grupo de edad que viene en la lista del contenido (["all"] = para todas las edades). */
export function isForGroup(ageGroups = ['all'], group = null) {
  if (!group || ageGroups.includes('all')) return true;
  return ageGroups.includes(group);
}
