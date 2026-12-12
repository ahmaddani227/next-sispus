export interface ShelfItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  bookCount: number;
}

export interface ShelfPayload {
  code: string;
  name: string;
  description: string | null;
}
