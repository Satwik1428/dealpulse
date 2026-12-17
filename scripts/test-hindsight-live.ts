import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { HindsightClient } from "@vectorize-io/hindsight-client";
import { sanitizeErrorMessage } from "../lib/server/hindsight/errors";

function loadLocalEnv() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  loadLocalEnv();

  const apiUrl =
    process.env.HINDSIGHT_API_URL?.trim() || "https://api.hindsight.vectorize.io";
  const apiKey = process.env.HINDSIGHT_API_KEY?.trim();

  if (!apiKey) {
    console.error(
      "SKIPPED / BLOCKED: HINDSIGHT_API_KEY is not set in environment or .env.local.",
    );
    process.exit(2);
  }

  const client = new HindsightClient({ baseUrl: apiUrl, apiKey });
  const runToken = crypto.randomUUID().slice(0, 8);
  const bankA = `dealpulse-smoke-a-${runToken}`;
  const bankB = `dealpulse-smoke-b-${runToken}`;
  const uniqueToken = `HELIOS-CAP-${runToken.toUpperCase()}`;
  const syntheticFact = `Prospect Meridian-Test (${uniqueToken}) capped FY27 annual tooling budget at $165,000 USD and mandated SOC 2 Type II before legal review.`;

  try {
    console.log(`1. Checking Hindsight API version at ${apiUrl}...`);
    const version = await client.getVersion();
    console.log(`   Connected: api_version=${version.api_version}`);

    console.log(`2. Creating isolated test banks ${bankA} and ${bankB}...`);
    await client.createBank(bankA, {
      name: "DealPulse Smoke Test Bank A",
      enableObservations: true,
    });
    await client.createBank(bankB, {
      name: "DealPulse Smoke Test Bank B",
      enableObservations: true,
    });

    console.log(`3. Retaining unique fact into ${bankA}...`);
    const retainRes = await client.retain(bankA, syntheticFact, {
      documentId: `smoke-doc-${runToken}`,
      context: "DealPulse live smoke test",
      metadata: { source: "smoke-test", token: uniqueToken },
    });
    if (!retainRes.success) {
      throw new Error("Hindsight retain returned success=false");
    }
    console.log(`   Retain accepted: items_count=${retainRes.items_count}`);

    console.log(`4. Polling recall on ${bankA} for token ${uniqueToken}...`);
    const deadlineMs = Date.now() + 30_000;
    let foundInA = false;
    let recalledCount = 0;

    while (Date.now() < deadlineMs) {
      const recallRes = await client.recall(
        bankA,
        `What is the budget cap and compliance requirement for ${uniqueToken}?`,
        { budget: "mid", maxTokens: 1024 },
      );
      recalledCount = recallRes.results?.length ?? 0;
      const combined = (recallRes.results ?? []).map((r) => r.text).join("\n");
      if (combined.includes(uniqueToken) || combined.includes("165,000")) {
        foundInA = true;
        break;
      }
      await sleep(2000);
    }

    if (!foundInA) {
      throw new Error(
        `Timed out waiting for retained fact (${uniqueToken}) in ${bankA} (last results=${recalledCount}).`,
      );
    }
    console.log(`   PASS: ${bankA} recalled the retained fact (${recalledCount} results).`);

    console.log(`5. Verifying cross-deal isolation on ${bankB}...`);
    const isolationRes = await client.recall(
      bankB,
      `What is the budget cap for ${uniqueToken}?`,
      { budget: "mid", maxTokens: 1024 },
    );
    const leaked = (isolationRes.results ?? []).some((r) =>
      r.text.includes(uniqueToken),
    );
    if (leaked) {
      throw new Error(`ISOLATION FAILURE: ${bankB} retrieved fact from ${bankA}!`);
    }
    console.log(
      `   PASS: ${bankB} returned ${isolationRes.results?.length ?? 0} results and 0 leaked facts from ${bankA}.`,
    );

    console.log(`6. Verifying reflect() on ${bankA}...`);
    const reflectRes = await client.reflect(
      bankA,
      `Summarize the budget cap and compliance requirement for ${uniqueToken}.`,
      { budget: "low", includeFacts: true },
    );
    if (!reflectRes.text || reflectRes.text.trim().length === 0) {
      throw new Error("reflect() returned empty text.");
    }
    console.log(
      `   PASS: reflect() returned ${reflectRes.text.length} chars (based_on memories=${reflectRes.based_on?.memories?.length ?? 0}).`,
    );

    console.log("\nALL LIVE HINDSIGHT SMOKE & ISOLATION CHECKS PASSED.");
  } catch (err) {
    console.error("LIVE SMOKE TEST FAILED:", sanitizeErrorMessage(err));
    process.exitCode = 1;
  } finally {
    await Promise.allSettled([
      client.deleteBank(bankA),
      client.deleteBank(bankB),
    ]);
  }
}

main();
