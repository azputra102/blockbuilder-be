// src/types/block.ts
export interface Block {
  block_id: string;
  title: string;
  status?: string;
  length?: number;
  chainage?: number;
  image?: string;
  created_at?: string;
  updated_at?: string;
}

export type BlocksArray = Block[];