
import type { TechnicianPresence } from "./nivora";

const PREFIX = "nivora";
const PRESENCE_COLLECTION = "presenca_tecnicos";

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

export function getTechnicianPresence(
  companyId: string
): TechnicianPresence[] {
  return getCollection<TechnicianPresence>(
    PRESENCE_COLLECTION,
    companyId
  );
}

export function saveTechnicianPresence(
  companyId: string,
  presence: TechnicianPresence
): TechnicianPresence[] {
  const current = getTechnicianPresence(companyId);
  const exists = current.some(item => item.id === presence.id);

  const updated = exists
    ? current.map(item =>
        item.id === presence.id ? presence : item
      )
    : [...current, presence];

  saveCollection(
    PRESENCE_COLLECTION,
    companyId,
    updated
  );

  return updated;
}

export function addTechnicianPresence(
  companyId: string,
  presence: TechnicianPresence
): TechnicianPresence[] {
  return addItem<TechnicianPresence>(
    PRESENCE_COLLECTION,
    companyId,
    presence
  );
}
