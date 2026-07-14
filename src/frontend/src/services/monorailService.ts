import { MonorailChainages } from '@functionallogix/blockbuilder-sdk';
import { getSDKOptions, extractResponseData } from '@/lib/sdk-helpers';
import { Chainage, ChainagesArray } from '@/types/chainage';

let tempIdCounter = 0;
const generateUniqueTempId = (): string => {
  tempIdCounter += 1;
  return `temp_${Date.now()}_${tempIdCounter}_${Math.random().toString(36).substr(2, 9)}`;
};

const sdkChainageToFrontend = (sdkChainage: any): Chainage => {
  if (!sdkChainage || typeof sdkChainage !== 'object') {
    console.error('[Monorail SDK] Invalid chainage data:', sdkChainage);
    throw new Error('Invalid chainage data: sdkChainage is null, undefined, or not an object');
  }

  const chainage = sdkChainage.chainage || sdkChainage;
  
  if (!chainage || typeof chainage !== 'object') {
    console.error('[Monorail SDK] Invalid chainage object:', chainage);
    throw new Error('Invalid chainage object structure');
  }
  
  const chainageId = chainage.id || chainage.chainage_id;
  
  if (!chainageId) {
    const tempId = generateUniqueTempId();
    console.warn('[Monorail SDK] No ID found in chainage, generating temporary ID:', {
      chainage,
      tempId,
    });
    return {
      chainage_id: tempId,
      created_at: chainage.created_at 
        ? (chainage.created_at instanceof Date ? chainage.created_at.toISOString() : String(chainage.created_at))
        : new Date().toISOString(),
      updated_at: chainage.updated_at
        ? (chainage.updated_at instanceof Date ? chainage.updated_at.toISOString() : String(chainage.updated_at))
        : new Date().toISOString(),
      length: chainage.length_metres ?? chainage.length ?? chainage.lenth_metres ?? 0,
      starting_position: chainage.starting_position_metres ?? chainage.starting_position ?? 0,
      block_id: chainage.block_id || '',
      crew_completed: chainage.crew_id || chainage.crew_completed || '',
    };
  }
  
  return {
    chainage_id: String(chainageId), // Ensure it's a string
    created_at: chainage.created_at 
      ? (chainage.created_at instanceof Date ? chainage.created_at.toISOString() : String(chainage.created_at))
      : new Date().toISOString(),
    updated_at: chainage.updated_at
      ? (chainage.updated_at instanceof Date ? chainage.updated_at.toISOString() : String(chainage.updated_at))
      : new Date().toISOString(),
    length: chainage.length_metres ?? chainage.length ?? chainage.lenth_metres ?? 0,
    starting_position: chainage.starting_position_metres ?? chainage.starting_position ?? 0,
    block_id: chainage.block_id || '',
    crew_completed: chainage.crew_id || chainage.crew_completed || '',
  };
};

export interface Monorail {
  chainages?: Chainage[];
}

export interface CreateMonorailChainagePayload {
  length_metres?: number;
  starting_position_metres: number;
  block_id: string;
  crew_id: string;
}

export interface UpdateMonorailChainagePayload {
  length_metres?: number;
  starting_position_metres?: number;
  block_id?: string;
  crew_id?: string;
}

export const getMonorail = async (blockId: string): Promise<Monorail> => {
  const response = await MonorailChainages.getMonorail({
    ...getSDKOptions(),
    path: {
      blockId,
    },
  });
  
  const raw = extractResponseData<Monorail | Chainage[]>(response, 200);

  // API might return array directly or { chainages: [...] }
  if (Array.isArray(raw)) {
    return { chainages: raw };
  }

  if (raw && Array.isArray((raw as any).chainages)) {
    return raw as Monorail;
  }

  return { chainages: [] };
};

export const getMonorailChainages = async (blockId: string): Promise<ChainagesArray> => {
  const monorail = await getMonorail(blockId);
  return (monorail.chainages || []).map(sdkChainageToFrontend);
};

export const addMonorailChainage = async (
  blockId: string,
  payload: CreateMonorailChainagePayload
): Promise<Chainage> => {
  try {
    // Backend expects integer meters; round to avoid float payloads
    const lengthMetres = Math.round(payload.length_metres ?? 0);
    const startingPositionMetres = Math.round(payload.starting_position_metres);

    const response = await MonorailChainages.addMonorailChainage({
      ...getSDKOptions(),
      path: {
        blockId,
      },
      body: {
        length_metres: lengthMetres,
        starting_position_metres: startingPositionMetres,
        crew_completed: payload.crew_id,
      } as any, // Backend expects: {length_metres, starting_position_metres, crew_completed}
    });
    
    const responseData = extractResponseData<any>(response, 201);
    
    if (!responseData) {
      console.error('[Monorail SDK] No chainage data in response:', {
        response,
        responseKeys: response ? Object.keys(response) : [],
        dataKeys: (response as any)?.data ? Object.keys((response as any).data) : [],
      });
      throw new Error('No chainage data in response');
    }
    
    // Validate responseData has required structure
    if (typeof responseData !== 'object') {
      console.error('[Monorail SDK] Invalid response data type:', {
        responseData,
        type: typeof responseData,
      });
      throw new Error('Invalid response data type');
    }
    
    return sdkChainageToFrontend(responseData);
  } catch (error) {
    console.error('[Monorail SDK] Error in addMonorailChainage:', error);
    throw error;
  }
};

export const updateMonorailChainage = async (
  blockId: string,
  chainageId: string,
  payload: UpdateMonorailChainagePayload
): Promise<void> => {
  const sdkPayload: {
    length_metres?: number;
    starting_position_metres?: number;
    crew_completed?: string;
  } = {};
  
  if (payload.length_metres !== undefined) {
    sdkPayload.length_metres = Math.round(payload.length_metres);
  }
  
  if (payload.starting_position_metres !== undefined) {
    sdkPayload.starting_position_metres = Math.round(payload.starting_position_metres);
  }
  
  if (payload.crew_id !== undefined) {
    sdkPayload.crew_completed = payload.crew_id;
  }
  
  await MonorailChainages.updateChainageInMonorail({
    ...getSDKOptions(),
    path: {
      blockId,
      chainageId,
    },
    body: sdkPayload as any, // Backend expects: {length_metres?, starting_position_metres?, crew_completed?}
  });
};

export const deleteMonorailChainage = async (
  blockId: string,
  chainageId: string
): Promise<void> => {
  await MonorailChainages.deleteChainageInMonorail({
    ...getSDKOptions(),
    path: {
      blockId,
      chainageId,
    },
  });
};

