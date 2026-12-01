import { createHash } from "node:crypto";
import http from "node:http";
import { CLOUD } from "./env";

/**
 * Gemini + OpenRouter giả cho test: app chạy với GOOGLE_GEMINI_BASE_URL trỏ về đây và
 * OPENROUTER_BASE_URL trỏ về đây + "/api/v1".
 * - Key chứa "QUOTA" → 429 hết lượt trong ngày; key chứa "INVALID" → key không hợp lệ;
 *   key Gemini chứa "BUSY" → 503 model quá tải (gọi đọc hoá đơn; kiểm tra key vẫn được);
 *   key Gemini chứa "SLOW" → trả lời sau 5 giây (giả hàng chờ Google kẹt);
 *   key OpenRouter chứa "POLICY" → tài khoản chưa cho dùng model miễn phí.
 * - Nội dung trả về đặt trước qua POST /__scenario { bill, ride, cards } (cards: lá bài AI viết cho phòng bốc thăm).
 * - GET /__calls: các key đã được gọi theo thứ tự (để kiểm tra xoay vòng key, Gemini trước OpenRouter).
 * - GET /__last: lần gọi OpenRouter gần nhất (model, số ảnh, stream) để kiểm tra app gửi đúng.
 */
export interface Scenario {
  bill: object;
  ride: object;
  cards: string[];
}

export const DEFAULT_SCENARIO: Scenario = {
  bill: {
    itemCount: 2,
    isGroupOrder: false,
    storeName: "Phê La – GrabFood",
    billDate: "2026-11-27",
    total: 120000,
    items: [
      { person: "", name: "Trà sữa ô long", quantity: 2, unitPrice: 40000, amount: 80000, portions: 2 },
      { person: "", name: "Bánh tart trứng", quantity: 1, unitPrice: 40000, amount: 40000, portions: 1 },
    ],
    extras: [],
  },
  ride: { service: "GrabCar", amount: 60000, from: "Văn phòng", to: "Phê La" },
  cards: ["Hát một câu bài bất kỳ", "Kể một chuyện vui trong tuần", "Mời cả bàn một vòng trà sữa"],
};

/** Model OpenRouter giả: một model đọc được ảnh (mặc định của app) + một model chỉ đọc chữ */
const OPENROUTER_MODELS = [
  { id: "nvidia/nemotron-3.5-super-vl:free", architecture: { input_modalities: ["text", "image"] } },
  { id: "google/gemma-4-31b-it:free", architecture: { input_modalities: ["text", "image"] } },
  { id: "meta/text-only:free", architecture: { input_modalities: ["text"] } },
];

type OpenRouterBody = {
  model?: string;
  stream?: boolean;
  messages?: { content?: { type: string; text?: string; image_url?: { url: string } }[] }[];
};

/** Kiểm chữ ký giống Cloudinary thật: sha1(tham số xếp theo tên "a=1&b=2" + secret), bỏ file / api_key / signature */
function cloudSignatureOk(params: Record<string, string>) {
  if (params.api_key !== CLOUD.key) return false;
  const toSign = Object.keys(params)
    .filter((k) => !["file", "api_key", "signature"].includes(k) && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + CLOUD.secret).digest("hex") === params.signature;
}

export function startFakeGemini(port: number) {
  let scenario: Scenario = structuredClone(DEFAULT_SCENARIO);
  const calls: string[] = [];
  /** Ảnh trên Cloudinary giả: public_id → { ảnh, chế độ } */
  const cloud = new Map<string, { data: Buffer; type: string }>();
  let last: { model: string; images: number; stream: boolean } | null = null;

  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const raw = Buffer.concat(chunks);
    const body = raw.toString("utf8");
    const url = req.url ?? "";
    const json = (status: number, data: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };

    if (url === "/__scenario" && req.method === "POST") {
      scenario = { ...structuredClone(DEFAULT_SCENARIO), ...(JSON.parse(body || "{}") as Partial<Scenario>) };
      calls.length = 0;
      return json(200, { ok: true });
    }
    if (url === "/__calls") return json(200, calls);
    if (url === "/__last") return json(200, last);
    if (url === "/__cloudinary") return json(200, Object.fromEntries([...cloud].map(([id, v]) => [id, v.type])));
    if (url.startsWith(`/v1_1/${CLOUD.name}/image/`)) {
      // ----- Cloudinary giả -----
      const action = new URL(url, "http://x").pathname.split("/").at(-1);
      let params: Record<string, string> = {};
      let file: Buffer | null = null;
      if (req.method === "POST") {
        const form = await new Request("http://x", { method: "POST", headers: { "content-type": String(req.headers["content-type"]) }, body: raw }).formData();
        for (const [k, v] of form) {
          if (typeof v === "string") params[k] = v;
          else file = Buffer.from(await v.arrayBuffer());
        }
      } else {
        params = Object.fromEntries(new URL(url, "http://x").searchParams);
      }
      if (!cloudSignatureOk(params)) return json(401, { error: { message: "Invalid Signature" } });
      if (action === "upload") {
        if (!file || !params.public_id) return json(400, { error: { message: "Missing file" } });
        cloud.set(params.public_id, { data: file, type: params.type ?? "upload" });
        return json(200, { public_id: params.public_id, version: 1, type: params.type ?? "upload", format: "jpg" });
      }
      if (action === "download") {
        if (Number(params.expires_at) < Date.now() / 1000) return json(401, { error: { message: "Expired" } });
        const found = cloud.get(params.public_id);
        if (!found || found.type !== params.type) return json(404, { error: { message: "Resource not found" } });
        res.writeHead(200, { "Content-Type": "image/jpeg" });
        return res.end(found.data);
      }
      if (action === "destroy") return json(200, { result: cloud.delete(params.public_id) ? "ok" : "not found" });
      return json(404, { error: { message: "Unknown action" } });
    }
    if (url.startsWith("/api/v1/")) {
      // ----- OpenRouter giả (API giống OpenAI) -----
      const key = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      if (url === "/api/v1/models") return json(200, { data: OPENROUTER_MODELS });
      calls.push(key);
      if (key.includes("QUOTA")) {
        return json(429, { error: { code: 429, message: "Rate limit exceeded: free-models-per-day. Add 10 credits to unlock 1000 free model requests per day" } });
      }
      if (key.includes("INVALID")) return json(401, { error: { code: 401, message: "User not found." } });
      if (key.includes("POLICY")) {
        return json(404, { error: { code: 404, message: "No endpoints found matching your data policy (Free model publication). Configure: https://openrouter.ai/settings/privacy" } });
      }
      if (url === "/api/v1/key") return json(200, { data: { label: "sk-or-v1-fake", is_free_tier: true } });
      if (url !== "/api/v1/chat/completions" || req.method !== "POST") return json(404, { error: { code: 404, message: "Not found" } });

      const parsed = JSON.parse(body || "{}") as OpenRouterBody;
      const content = parsed.messages?.[0]?.content ?? [];
      const images = content.filter((c) => c.type === "image_url" && c.image_url?.url.startsWith("data:image/jpeg;base64,")).length;
      last = { model: String(parsed.model), images, stream: Boolean(parsed.stream) };
      const model = OPENROUTER_MODELS.find((m) => m.id === parsed.model);
      if (!model || (images > 0 && !model.architecture.input_modalities.includes("image"))) {
        return json(404, { error: { code: 404, message: "No endpoints found that support image input" } });
      }
      const isRide = content.some((c) => c.text?.includes("chuyến xe"));
      const isDeck = content.some((c) => c.text?.includes("lá bài"));
      // Model miễn phí hay bọc JSON trong ```json … ``` → app phải tự gỡ
      const answer = isDeck ? { cards: scenario.cards } : isRide ? scenario.ride : scenario.bill;
      const text = "```json\n" + JSON.stringify(answer) + "\n```";
      if (!parsed.stream) return json(200, { choices: [{ message: { role: "assistant", content: text } }] });
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(": OPENROUTER PROCESSING\n\n");
      const size = Math.ceil(text.length / 4);
      for (let i = 0; i < text.length; i += size) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: text.slice(i, i + size) } }] })}\n\n`);
      }
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    const key = String(req.headers["x-goog-api-key"] ?? new URL(url, "http://x").searchParams.get("key") ?? "");
    calls.push(key);
    if (key.includes("QUOTA")) {
      return json(429, { error: { code: 429, message: "Quota exceeded for metric: requests per day", status: "RESOURCE_EXHAUSTED" } });
    }
    if (key.includes("INVALID")) {
      return json(400, { error: { code: 400, message: "API key not valid. Please pass a valid API key.", status: "INVALID_ARGUMENT" } });
    }
    // Model không nhận mức suy nghĩ MINIMAL (app phải tự hỏi lại kiểu thường)
    if (key.includes("NOTHINK") && req.method === "POST" && body.includes("thinkingConfig")) {
      return json(400, { error: { code: 400, message: "Thinking level MINIMAL is not supported for this model.", status: "INVALID_ARGUMENT" } });
    }
    // Hàng chờ Google kẹt: trả lời sau 5 giây (app chạy test với AI_FIRST_TOKEN_TIMEOUT_MS nhỏ hơn thì phải bỏ, sang key dự phòng)
    if (key.includes("SLOW") && req.method === "POST") await new Promise((r) => setTimeout(r, 5000));
    if (key.includes("BUSY") && req.method === "POST") {
      return json(503, { error: { code: 503, message: "This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.", status: "UNAVAILABLE" } });
    }

    if (req.method === "GET" && url.includes("/models/")) return json(200, { name: "models/fake", displayName: "Fake" });

    const candidate = (text: string) => ({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP", index: 0 }] });
    if (url.includes(":streamGenerateContent")) {
      // Trả từng đoạn chữ như Gemini thật để app hiện dần từng món
      const text = JSON.stringify(scenario.bill);
      const size = Math.ceil(text.length / 3);
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      for (let i = 0; i < text.length; i += size) res.write(`data: ${JSON.stringify(candidate(text.slice(i, i + size)))}\r\n\r\n`);
      return res.end();
    }
    if (url.includes(":generateContent")) {
      // Một lần gọi không stream: viết lá bài (phòng bốc thăm) hoặc đọc hoá đơn xe
      const answer = body.includes("lá bài") ? { cards: scenario.cards } : scenario.ride;
      return json(200, candidate(JSON.stringify(answer)));
    }
    return json(404, { error: { code: 404, message: "not found", status: "NOT_FOUND" } });
  });

  return new Promise<http.Server>((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
