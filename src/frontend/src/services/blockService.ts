import { Block, BlocksArray } from "@/types/block";
import { Blocks } from "@functionallogix/blockbuilder-sdk";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

interface CreateBlockPayload {
    title: string;
    total_length_metres: number;
    image?: string; 
}

interface UpdateBlockPayload {
    title?: string;
    length?: number;
    chainage?: number;
    status?: string;
    imageFile?: File | null;
    image?: string;
}

const transformBlock = (apiBlock: any): Block => {
  if (!apiBlock || typeof apiBlock !== 'object') {
    console.error('[BlockService] Invalid block data:', apiBlock);
    throw new Error('Invalid block data: apiBlock is null, undefined, or not an object');
  }
  
  const blockId = apiBlock.block_id || apiBlock.id;
  
  if (!blockId) {
    console.warn('[BlockService] Block missing ID:', apiBlock);
  }
  
  return {
    block_id: String(blockId || ''),
    title: apiBlock.title || '',
    status: apiBlock.status,
    length: apiBlock.total_length_metres ?? apiBlock.length ?? 0,
    chainage: apiBlock.current_chainage_metres ?? apiBlock.chainage ?? 0,
    image: apiBlock.image_path ?? apiBlock.image ?? '',
    created_at: apiBlock.created_at,
    updated_at: apiBlock.updated_at,
  };
};

const normalizeBlockStatus = (status?: string) => {
  if (!status) return status;
  const trimmed = status.trim().toLowerCase();
  if (trimmed === 'on progress' || trimmed === 'in progress') return 'InProgress';
  if (trimmed === 'complete' || trimmed === 'completed') return 'Complete';
  if (trimmed === 'draft') return 'Draft';
  return status; 
};

export const getListBlock = async (): Promise<BlocksArray> => {
  const response = await Blocks.getAllBlocks(getSDKOptions());
  const blocks = extractResponseData<Block[]>(response, 200) || [];
  
  if (!Array.isArray(blocks)) {
    return [];
  }
  
  return blocks
    .filter((block) => block != null)
    .map(transformBlock);
};

export const createBlock = async (payload: CreateBlockPayload): Promise<Block> => {
  const body: any = {
    title: payload.title,
    total_length_metres: payload.total_length_metres,
  };
  
  if (payload.image) {
    body.image = payload.image;
  }
  
  const response = await Blocks.createBlock({
    ...getSDKOptions(),
    body: body as any, 
  });
  
  const responseData = extractResponseData<any>(response, 201);
  // Backend Actix-web returns directly, no wrapper
  const block = responseData;
  if (!block) {
    throw new Error('No block data in response');
  }
  return transformBlock(block);
};

export const getBlockById = async (id: string): Promise<Block> => {
  const response = await Blocks.getBlockById({
    ...getSDKOptions(),
    path: { blockId: id },
  });
  
  const responseData = extractResponseData<any>(response, 200);
  const block = responseData;
  if (!block) {
    throw new Error('No block data in response');
  }
  return transformBlock(block);
};

export const deleteBlockById = async (id: string): Promise<void> => {
  await Blocks.deleteBlock({
    ...getSDKOptions(),
    path: { blockId: id },
  });
};

export const updateBlockById = async (
  id: string,
  payload: UpdateBlockPayload
): Promise<Block> => {
  const blockData: any = {};
  
  if (payload.title !== undefined) blockData.title = payload.title;
  if (payload.status !== undefined) blockData.status = normalizeBlockStatus(payload.status);
  if (payload.length !== undefined) blockData.total_length_metres = payload.length;
  if (payload.chainage !== undefined) blockData.current_chainage_metres = payload.chainage;
  if (payload.image !== undefined) blockData.image_path = payload.image;
  
  await Blocks.updateBlockById({
    ...getSDKOptions(),
    path: { blockId: id },
    body: blockData as any, 
  });
  
  return getBlockById(id);
};