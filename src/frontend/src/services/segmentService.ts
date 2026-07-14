import { Segment, SegmentsArray, CreateSegmentPayload, UpdateSegmentPayload } from "@/types/segment";
import {
  getMonorailChainages,
  addMonorailChainage,
  updateMonorailChainage,
  deleteMonorailChainage,
  CreateMonorailChainagePayload,
  UpdateMonorailChainagePayload,
} from "./monorailService";
import { Chainage } from "@/types/chainage";

const chainageToSegment = (chainage: Chainage): Segment => {
  return {
    chainage_id: chainage.chainage_id,
    created_at: chainage.created_at,
    updated_at: chainage.updated_at,
    length: chainage.length,
    starting_position: chainage.starting_position,
    block_id: chainage.block_id,
    crew_id: chainage.crew_completed || '',
  };
};

const segmentToMonorailPayload = (payload: CreateSegmentPayload): CreateMonorailChainagePayload => {
  return {
    starting_position_metres: payload.starting_position,
    length_metres: payload.length,
    block_id: payload.block_id,
    crew_id: payload.crew_id,
  };
};

const updateSegmentToMonorailPayload = (payload: UpdateSegmentPayload): UpdateMonorailChainagePayload => {
  return {
    starting_position_metres: payload.starting_position,
    length_metres: payload.length,
    crew_id: payload.crew_id,
  };
};

const STORAGE_KEY_PREFIX = 'block_segments_';

const getStorageKey = (blockId: string) => `${STORAGE_KEY_PREFIX}${blockId}`;

const getSegmentsFromStorage = (blockId: string): SegmentsArray => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(getStorageKey(blockId));
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error reading segments from localStorage:', error);
    return [];
  }
};

const saveSegmentsToStorage = (blockId: string, segments: SegmentsArray): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(blockId), JSON.stringify(segments));
  } catch (error) {
    console.error('Error saving segments to localStorage:', error);
  }
};

const generateTempId = (): string => {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const getListSegment = async (block_id: string): Promise<SegmentsArray> => {
  try {
    const chainages = await getMonorailChainages(block_id);
    // Deduplicate by chainage_id to avoid duplicate React keys when backend/SDK returns duplicates
    const uniqueChainages = Array.from(
      new Map(chainages.map(c => [c.chainage_id, c])).values()
    );
    return uniqueChainages.map(chainageToSegment);
  } catch (error) {
    console.error('Error fetching monorail chainages:', error);
    return getSegmentsFromStorage(block_id);
  }
}

export const createSegment = async (payload: CreateSegmentPayload): Promise<Segment> => {
  try {
    const monorailPayload = segmentToMonorailPayload(payload);
    const chainage = await addMonorailChainage(payload.block_id, monorailPayload);
    return chainageToSegment(chainage);
  } catch (error) {
    console.error('Error creating monorail chainage:', error);
    const newSegment: Segment = {
      chainage_id: generateTempId(),
      block_id: payload.block_id,
      crew_id: payload.crew_id,
      starting_position: payload.starting_position,
      length: payload.length,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const existingSegments = getSegmentsFromStorage(payload.block_id);
    const updatedSegments = [...existingSegments, newSegment];
    saveSegmentsToStorage(payload.block_id, updatedSegments);
    return newSegment;
  }
}

export const updateSegment = async (chainage_id: string, payload: UpdateSegmentPayload): Promise<Segment> => {
  try {
    const monorailPayload = updateSegmentToMonorailPayload(payload);
    await updateMonorailChainage(payload.block_id, chainage_id, monorailPayload);
    
    const updatedSegment: Segment = {
      chainage_id,
      block_id: payload.block_id,
      crew_id: payload.crew_id,
      starting_position: payload.starting_position,
      length: payload.length,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return updatedSegment;
  } catch (error) {
    console.error('Error updating monorail chainage:', error);
    const existingSegments = getSegmentsFromStorage(payload.block_id);
    const segmentIndex = existingSegments.findIndex(s => s.chainage_id === chainage_id);
    
    if (segmentIndex === -1) {
      throw new Error(`Segment with id ${chainage_id} not found`);
    }

    const updatedSegment: Segment = {
      ...existingSegments[segmentIndex],
      ...payload,
      chainage_id,
      updated_at: new Date().toISOString(),
    };

    const updatedSegments = [...existingSegments];
    updatedSegments[segmentIndex] = updatedSegment;
    saveSegmentsToStorage(payload.block_id, updatedSegments);
    return updatedSegment;
  }
}

export const deleteSegment = async (block_id: string, chainage_id: string): Promise<void> => {
  try {
    await deleteMonorailChainage(block_id, chainage_id);
  } catch (error) {
    console.error('Error deleting monorail chainage:', error);
    const existingSegments = getSegmentsFromStorage(block_id);
    const filteredSegments = existingSegments.filter(s => s.chainage_id !== chainage_id);
    saveSegmentsToStorage(block_id, filteredSegments);
  }
}
