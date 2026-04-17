import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

const CONVERSATION_TTL = 60 * 60 * 24; // 24 hours

export async function getConversation(id: string) {
  try {
    const data = await redis.get<string>(`conversation:${id}`);
    if (!data) return null;
    return JSON.parse(data);
  } catch (e) {
    console.error("KV get error:", e);
    return null;
  }
}

export async function setConversation(id: string, conversation: unknown) {
  try {
    await redis.set(
      `conversation:${id}`,
      JSON.stringify(conversation),
      { ex: CONVERSATION_TTL }
    );
    return true;
  } catch (e) {
    console.error("KV set error:", e);
    return false;
  }
}

export async function deleteConversation(id: string) {
  try {
    await redis.del(`conversation:${id}`);
    return true;
  } catch (e) {
    console.error("KV delete error:", e);
    return false;
  }
}
