import { PinataSDK } from "pinata";

export interface MemoryBlob {
  version: string;
  fileName: string;
  encryptedContent: string;
  iv: string;
  authTag: string;
  agentAddress: string;
  timestamp: number;
}

let pinataClient: PinataSDK | null = null;

function getPinata(): PinataSDK {
  if (pinataClient) return pinataClient;

  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    throw new Error(
      "PINATA_JWT environment variable is required. Get one at https://app.pinata.cloud/"
    );
  }

  const gateway = process.env.PINATA_GATEWAY || "gateway.pinata.cloud";

  pinataClient = new PinataSDK({ pinataJwt: jwt, pinataGateway: gateway });
  return pinataClient;
}

/**
 * Pin encrypted memory data to IPFS via Pinata.
 * Returns the IPFS CID.
 */
export async function pinMemory(data: MemoryBlob): Promise<string> {
  const pinata = getPinata();
  const result = await pinata.upload.json(data as unknown as object);
  return result.cid;
}

/**
 * Retrieve encrypted memory data from IPFS via Pinata gateway.
 * Requires PINATA_GATEWAY to be set to your dedicated gateway
 * (e.g., "your-name.mypinata.cloud") for instant access.
 */
export async function getMemory(cid: string): Promise<MemoryBlob> {
  const pinata = getPinata();
  const response = await pinata.gateways.get(cid);

  if (typeof response.data === "string") {
    return JSON.parse(response.data) as MemoryBlob;
  }
  return response.data as unknown as MemoryBlob;
}
