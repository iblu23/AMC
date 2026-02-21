import { prisma } from './prisma';

type TranslatedRow = Record<string, unknown>;

export async function applyTranslationsToRow(
  row: TranslatedRow,
  entityType: string,
  lang?: string | null
): Promise<TranslatedRow> {
  if (!lang || lang === 'pl') return row;

  const id = row.id as number;
  if (!id) return row;

  const translations = await prisma.contentTranslation.findMany({
    where: { entityType, entityId: id, lang },
  });

  const result = { ...row };
  for (const t of translations) {
    if (t.value) {
      result[t.fieldName] = t.value;
    }
  }
  return result;
}

export async function applyTranslationsToRows(
  rows: TranslatedRow[],
  entityType: string,
  lang?: string | null
): Promise<TranslatedRow[]> {
  if (!lang || lang === 'pl') return rows;

  const ids = rows.map((r) => r.id as number).filter(Boolean);
  if (ids.length === 0) return rows;

  const translations = await prisma.contentTranslation.findMany({
    where: { entityType, entityId: { in: ids }, lang },
  });

  const translationMap = new Map<string, string>();
  for (const t of translations) {
    translationMap.set(`${t.entityId}:${t.fieldName}`, t.value);
  }

  return rows.map((row) => {
    const id = row.id as number;
    const result = { ...row };
    for (const [key, value] of translationMap) {
      const [entityId, fieldName] = key.split(':');
      if (parseInt(entityId) === id && value) {
        result[fieldName] = value;
      }
    }
    return result;
  });
}
