const PREFIX = "nivora";

function getKey(collection: string, companyId: string) {
  return `${PREFIX}:${companyId}:${collection}`;
}

export function getCollection<T>(
  collection: string,
  companyId: string
): T[] {
  if (typeof window === "undefined") return [];

  try {
    const data = localStorage.getItem(
      getKey(collection, companyId)
    );

    return data ? JSON.parse(data) as T[] : [];
  } catch {
    return [];
  }
}

export function saveCollection<T>(
  collection: string,
  companyId: string,
  data: T[]
): void {
  if (typeof window === "undefined") return;

  localStorage.setItem(
    getKey(collection, companyId),
    JSON.stringify(data)
  );
}

export function addItem<T extends { id: string }>(
  collection: string,
  companyId: string,
  item: T
): T[] {
  const current = getCollection<T>(collection, companyId);
  const updated = [...current, item];

  saveCollection(collection, companyId, updated);

  return updated;
}

export function updateItem<T extends { id: string }>(
  collection: string,
  companyId: string,
  updatedItem: T
): T[] {
  const current = getCollection<T>(collection, companyId);

  const updated = current.map(item =>
    item.id === updatedItem.id ? updatedItem : item
  );

  saveCollection(collection, companyId, updated);

  return updated;
}

export function removeItem(
  collection: string,
  companyId: string,
  id: string
): void {
  const current = getCollection<{ id: string }>(
    collection,
    companyId
  );

  saveCollection(
    collection,
    companyId,
    current.filter(item => item.id !== id)
  );
}
