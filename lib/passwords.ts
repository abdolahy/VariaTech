import { ApiError } from "./errors";

export const PASSWORD_ITERATIONS = 600_000;

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decode(value: string) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export function validatePasswordStrength(password: unknown, email: string) {
  if (typeof password !== "string" || password.length < 14 || password.length > 128) {
    throw new ApiError(400, "WEAK_PASSWORD", "Le mot de passe doit contenir entre 14 et 128 caractères.");
  }
  const normalized = password.normalize("NFKC");
  if (!/[a-z]/.test(normalized) || !/[A-Z]/.test(normalized) || !/[0-9]/.test(normalized) || !/[^A-Za-z0-9\s]/.test(normalized)) {
    throw new ApiError(400, "WEAK_PASSWORD", "Utilisez une majuscule, une minuscule, un chiffre et un caractère spécial.");
  }
  const localPart = email.split("@")[0]?.toLowerCase() ?? "";
  if (localPart.length >= 4 && normalized.toLowerCase().includes(localPart)) {
    throw new ApiError(400, "WEAK_PASSWORD", "Le mot de passe ne doit pas contenir votre adresse email.");
  }
  return normalized;
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, PASSWORD_ITERATIONS);
  return { hash: encode(hash), salt: encode(salt), iterations: PASSWORD_ITERATIONS };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string, iterations: number) {
  let expected: Uint8Array;
  let saltBytes: Uint8Array;
  try {
    expected = decode(expectedHash);
    saltBytes = decode(salt);
  } catch {
    return false;
  }
  if (expected.length !== 32 || saltBytes.length !== 16 || iterations < 100_000 || iterations > 1_000_000) return false;
  const actual = await derive(password, saltBytes, iterations);
  let difference = actual.length ^ expected.length;
  for (let index = 0; index < Math.max(actual.length, expected.length); index += 1) {
    difference |= (actual[index] ?? 0) ^ (expected[index] ?? 0);
  }
  return difference === 0;
}

export function randomSessionToken() {
  return encode(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hashSessionToken(token: string) {
  return encode(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))));
}
