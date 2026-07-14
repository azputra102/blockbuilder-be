// src/types/crew.ts

export interface Crew {
  crew_id: string;
  name: string;
  colour: string;
  created_at: string;
  updated_at: string;
}

// tipe array dari Block
export type CrewArray = Crew[];

export type CreateCrewPayload = {
  name: string;
  colour: string;
}
export type UpdateCrewPayload = {
  name: string;
  colour: string;
}