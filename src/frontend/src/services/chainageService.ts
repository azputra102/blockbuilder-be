import { Chainage, ChainagesArray, CreateChainagePayload, UpdateChainagePayload } from "@/types/chainage";
import { LongwallChainages } from "@functionallogix/blockbuilder-sdk";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

const transformChainage = (apiChainage: any): Chainage => {
  if (!apiChainage || typeof apiChainage !== 'object') {
    throw new Error('Invalid chainage data');
  }
  
  const chainageId = apiChainage.chainage_id || apiChainage.id;
  
  return {
    chainage_id: String(chainageId || ''),
    created_at: apiChainage.created_at,
    updated_at: apiChainage.updated_at,
    length: apiChainage.length_metres ?? apiChainage.length ?? apiChainage.lenth_metres ?? 0,
    starting_position: apiChainage.starting_position_metres ?? apiChainage.starting_position ?? 0,
    block_id: apiChainage.block_id || '',
    crew_completed: apiChainage.crew_id ?? apiChainage.crew_completed ?? '',
  };
};

export const getListChainage = async (block_id: string): Promise<ChainagesArray> => {
  const response = await LongwallChainages.getAllChainagesInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id },
  });
  
  const chainages = extractResponseData<Chainage[]>(response, 200) || [];
  
  if (!Array.isArray(chainages)) {
    return [];
  }
  
  return chainages.map(transformChainage);
}

export const createChainage = async (payload: CreateChainagePayload): Promise<Chainage> => {
  const response = await LongwallChainages.createChainage({
    ...getSDKOptions(),
    path: { blockId: payload.block_id },
    body: {
      length_metres: payload.length,
      starting_position_metres: payload.starting_position,
      crew_completed: payload.crew_completed,
    } as any, // Backend expects: {length_metres, starting_position_metres, crew_completed}
  });
  
  const responseData = extractResponseData<any>(response, 201);
  // Backend Actix-web returns directly, no wrapper
  const chainage = responseData;
  if (!chainage) {
    throw new Error('No chainage data in response');
  }
  return transformChainage(chainage);
}

export const updateChainage = async (chainage_id: string, payload: UpdateChainagePayload): Promise<Chainage> => {
  const updateData: any = {};
  
  if (payload.length !== undefined) updateData.length_metres = payload.length;
  if (payload.starting_position !== undefined) updateData.starting_position_metres = payload.starting_position;
  if (payload.crew_completed !== undefined) updateData.crew_completed = payload.crew_completed;
  
  await LongwallChainages.updateChainageInBlock({
    ...getSDKOptions(),
    path: { blockId: payload.block_id, chainageId: chainage_id },
    body: updateData as any, 
  });
  
  const chainages = await getListChainage(payload.block_id);
  const updated = chainages.find(c => c.chainage_id === chainage_id);
  if (!updated) {
    throw new Error('Chainage not found after update');
  }
  return updated;
}

export const deleteChainage = async (block_id: string, chainage_id: string): Promise<void> => {
  await LongwallChainages.deleteChainageInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id, chainageId: chainage_id },
  });
}

