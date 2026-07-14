import { CreateCrewPayload, Crew, UpdateCrewPayload } from "@/types/crew";
import { Crews } from "@functionallogix/blockbuilder-sdk";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

const transformCrew = (apiCrew: any): Crew => {
  if (!apiCrew || typeof apiCrew !== 'object') {
    throw new Error('Invalid crew data');
  }
  
  const crewId = apiCrew.crew_id || apiCrew.id;
  
  return {
    crew_id: String(crewId || ''),
    created_at: apiCrew.created_at,
    updated_at: apiCrew.updated_at,
    name: apiCrew.name || '',
    colour: apiCrew.colour || '',
  };
};

export const getCrews = async (): Promise<Crew[]> => {
  const response = await Crews.getAllCrews(getSDKOptions());
  const crews = extractResponseData<Crew[]>(response, 200) || [];
  
  if (!Array.isArray(crews)) {
    return [];
  }
  
  return crews.map(transformCrew);
}

export const getCrewById = async (id: string): Promise<Crew> => {
  const response = await Crews.getCrewById({
    ...getSDKOptions(),
    path: { crewId: id },
  });
  
  const responseData = extractResponseData<any>(response, 200);
  // Backend Actix-web returns directly, no wrapper
  const crew = responseData;
  if (!crew) {
    throw new Error('No crew data in response');
  }
  return transformCrew(crew);
}

export const createCrew = async (payload: CreateCrewPayload): Promise<Crew> => {
  const response = await Crews.createCrew({
    ...getSDKOptions(),
    body: {
      name: payload.name,
      colour: payload.colour,
    } as any, 
  });
  
  const responseData = extractResponseData<any>(response, 201);
  const crew = responseData;
  if (!crew) {
    throw new Error('No crew data in response');
  }
  return transformCrew(crew);
}

export const updateCrew = async (id: string, payload: UpdateCrewPayload): Promise<Crew> => {
  await Crews.updateCrewById({
    ...getSDKOptions(),
    path: { crewId: id },
    body: {
      name: payload.name,
      colour: payload.colour,
    } as any, 
  });
  
  return getCrewById(id);
}

export const deleteCrew = async (id: string): Promise<void> => {
  await Crews.deleteCrew({
    ...getSDKOptions(),
    path: { crewId: id },
  });
}