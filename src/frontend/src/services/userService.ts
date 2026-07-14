import { Auth } from "@functionallogix/blockbuilder-sdk";
import { User } from "@/types/user";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

interface LoginPayload {
  username: string;
  password: string;
}

export const login = async (payload: LoginPayload): Promise<User> => {
  const response = await Auth.login({
    ...getSDKOptions(),
    body: {
      user: {
        username: payload.username,
        password: payload.password,
      },
    } as any,
  });

  const responseData = extractResponseData<any>(response, 200);
  
  const userData = responseData?.user || responseData;
  
  if (!userData) {
    console.error('[Login] Invalid response structure:', { response, responseData });
    throw new Error("Invalid response: user data not found");
  }
  
  if (!userData.token || !userData.email || !userData.username) {
    console.error('[Login] Missing required fields (expected: token, email, username):', userData);
    throw new Error("Invalid response: missing required user fields (token, email, username)");
  }
  
  const user: User = {
    pid: userData.email || "",  
    name: userData.username || "",
    token: userData.token || "",
    is_verified: false 
  };

  return user;
};