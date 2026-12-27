import { jest } from "@jest/globals";
import { MartLLMAdapter } from "./MartLLMAdapter";

describe("MartLLMAdapter", () => {
  const adapter = new MartLLMAdapter();

  it.each(["", "/", "/v1", "/v1/"])("fetches and prefixes model IDs with base suffix '%s'", async (suffix) => {
    const makeGetRequest = jest.fn(async () => ({
      data: [
        { id: "deepseek/deepseek-v4-pro", object: "model" },
        { id: "qwen/qwen-3-8-max", object: "model" },
      ],
    }));

    await expect(
      adapter.fetchModels(`https://api.martllm.com${suffix}`, "test-key", undefined, makeGetRequest)
    ).resolves.toEqual(["martllm@deepseek/deepseek-v4-pro", "martllm@qwen/qwen-3-8-max"]);
    expect(makeGetRequest).toHaveBeenCalledWith(
      "https://api.martllm.com/v1/models",
      expect.objectContaining({ Authorization: "Bearer test-key" }),
      "martllm"
    );
  });

  it("rejects malformed model-list entries", async () => {
    const makeGetRequest = jest.fn(async () => ({ data: [{ id: 123 }, { id: "" }, { id: "  " }, null, "model", {}] }));

    await expect(
      adapter.fetchModels("https://api.martllm.com/v1", "test-key", undefined, makeGetRequest)
    ).resolves.toEqual([]);
  });

  it("allows other providers to load when the catalog is unavailable", async () => {
    const offline = async () => {
      throw new Error("Offline");
    };
    await expect(adapter.fetchModels("https://api.martllm.com", "test-key", undefined, offline)).resolves.toEqual([]);
  });

  it("does not request models without a credential", async () => {
    const makeGetRequest = jest.fn();

    await expect(adapter.fetchModels("https://api.martllm.com", "", undefined, makeGetRequest)).resolves.toEqual([]);
    expect(makeGetRequest).not.toHaveBeenCalled();
  });
});
