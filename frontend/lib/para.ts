import { Environment, ParaWeb } from "@getpara/react-sdk";
import { env } from "./env-config";

// Get API key from centralized environment configuration
// This will throw an error if the key is not set
const API_KEY = env.getParaApiKey();

export const para = new ParaWeb(Environment.BETA, API_KEY);