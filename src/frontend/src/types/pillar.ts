export interface Pillar {
  pillar_id: string;
  gateroad: "Maingate" | "Tailgate";
  length: number;
  cut_through: number;
  inbye_angle: number;
  outbye_angle: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePillarPayload {
  gateroad: "Maingate" | "Tailgate";
  length: number;
  cut_through?: number; // Optional karena akan di-assign otomatis
  inbye_angle: number;
  outbye_angle: number;
}

export interface UpdatePillarPayload {
  gateroad: "Maingate" | "Tailgate";
  length: number;
  cut_through: number;
  inbye_angle: number;
  outbye_angle: number;
}

export type PillarsArray = Pillar[];