import { Pillar, PillarsArray, CreatePillarPayload, UpdatePillarPayload } from "@/types/pillar";
import { Blocks, Pillars } from "@functionallogix/blockbuilder-sdk";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

const transformPillar = (apiPillar: any): Pillar => {
  if (!apiPillar || typeof apiPillar !== 'object') {
    throw new Error('Invalid pillar data');
  }
  
  const pillarId = apiPillar.pillar_id || apiPillar.id;
  
  // Transform gateroad to capital case for frontend consistency
  const gateroad = apiPillar.gateroad?.toLowerCase() === 'maingate' 
    ? 'Maingate' 
    : apiPillar.gateroad?.toLowerCase() === 'tailgate' 
      ? 'Tailgate' 
      : (apiPillar.gateroad as "Maingate" | "Tailgate") || 'Maingate';
  
  return {
    pillar_id: String(pillarId || ''),
    created_at: apiPillar.created_at,
    updated_at: apiPillar.updated_at,
    length: apiPillar.length_metres ?? apiPillar.length ?? 0,
    gateroad, // Transform to "Maingate" or "Tailgate" for frontend consistency
    cut_through: typeof apiPillar.cut_through === 'string' 
      ? Number(apiPillar.cut_through) || 0 
      : (apiPillar.cut_through_numer ?? apiPillar.cut_through ?? 0), // Backend returns String, convert to number
    outbye_angle: apiPillar.outbye_angle_degrees ?? apiPillar.outbye_angle ?? 0,
    inbye_angle: apiPillar.inbye_angle_degrees ?? apiPillar.inbye_angle ?? 0,
  };
};

export const getPillarsByBlockId = async (blockId: string): Promise<PillarsArray> => {
  const response = await Pillars.getAllPillarsInBlock({
    ...getSDKOptions(),
    path: { blockId },
  });
  
  const pillars = extractResponseData<Pillar[]>(response, 200) || [];
  
  if (!Array.isArray(pillars)) {
    return [];
  }
  
  return pillars.map(transformPillar);
};

export const createPillar = async (
  blockId: string, 
  payload: CreatePillarPayload
): Promise<Pillar> => {
  const response = await Blocks.createPillar({
    ...getSDKOptions(),
    path: { blockId },
    body: {
      gateroad: payload.gateroad.toLowerCase() as "maingate" | "tailgate",
      length_metres: payload.length,
      cut_through: String(payload.cut_through ?? 0), // Backend expects string
      inbye_angle_degrees: payload.inbye_angle,
      outbye_angle_degrees: payload.outbye_angle,
    } as any, // Backend expects: {gateroad, length_metres, cut_through, inbye_angle_degrees, outbye_angle_degrees}
  });
  
  const responseData = extractResponseData<any>(response, 201);
  // Backend Actix-web returns directly, no wrapper
  const pillar = responseData;
  if (!pillar) {
    throw new Error('No pillar data in response');
  }
  return transformPillar(pillar);
};

export const getPillarById = async (blockId: string, pillarId: string): Promise<Pillar> => {
  const pillars = await getPillarsByBlockId(blockId);
  const pillar = pillars.find(p => p.pillar_id === pillarId);
  if (!pillar) {
    throw new Error('Pillar not found');
  }
  return pillar;
};

export const updatePillarById = async (
  blockId: string,
  pillarId: string,
  payload: UpdatePillarPayload
): Promise<Pillar> => {
  const updateData: any = {};
  
  if (payload.length !== undefined) updateData.length_metres = payload.length;
  if (payload.inbye_angle !== undefined) updateData.inbye_angle_degrees = payload.inbye_angle;
  if (payload.outbye_angle !== undefined) updateData.outbye_angle_degrees = payload.outbye_angle;
  if (payload.cut_through !== undefined) updateData.cut_through = String(payload.cut_through); // Backend expects String
  
  const response = await Pillars.updatePillarInBlock({
    ...getSDKOptions(),
    path: { blockId, pillarId },
    body: updateData as any, 
  });
  
  const responseData = extractResponseData<any>(response, 200);
  return transformPillar(responseData);
};

export const deletePillarById = async (blockId: string, pillarId: string): Promise<void> => {
  await Pillars.deletePillarInBlock({
    ...getSDKOptions(),
    path: { blockId, pillarId },
  });
};
