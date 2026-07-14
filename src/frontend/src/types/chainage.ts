// src/types/block.ts

export interface Chainage {
  chainage_id: string;
  created_at: string;
  updated_at: string;
  length: number;
  starting_position: number;
  block_id: string;
  crew_completed: string;
}

// tipe array dari Block
export type ChainagesArray = Chainage[];

export type CreateChainagePayload = {
  length: number;
  starting_position: number;
  block_id: string;
  crew_completed: string;
}
export type UpdateChainagePayload = {
  length: number;
  starting_position: number;
  block_id: string;
  crew_completed: string;
}