// src/types/segment.ts

export interface Segment {
  chainage_id: string;
  created_at: string;
  updated_at: string;
  length: number;
  starting_position: number;
  block_id: string;
  crew_id: string;
}

// tipe array dari Segment
export type SegmentsArray = Segment[];

export type CreateSegmentPayload = {
  length: number;
  starting_position: number;
  block_id: string;
  crew_id: string;
}

export type UpdateSegmentPayload = {
  length: number;
  starting_position: number;
  block_id: string;
  crew_id: string;
}

