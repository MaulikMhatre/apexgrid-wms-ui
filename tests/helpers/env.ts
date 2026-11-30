export const ENV = {
  uiBaseUrl: process.env.UI_BASE_URL || process.env.BASE_URL || "http://127.0.0.1:3000",
  apiBaseUrl: process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || "http://127.0.0.1:8000",
  admin: {
    username: process.env.EVAL_ADMIN_USERNAME || "",
    password: process.env.EVAL_ADMIN_PASSWORD || "",
  },
  auditor: {
    username: process.env.EVAL_AUDITOR_USERNAME || "",
    password: process.env.EVAL_AUDITOR_PASSWORD || "",
  },
  technician: {
    username: process.env.EVAL_TECHNICIAN_USERNAME || "",
    password: process.env.EVAL_TECHNICIAN_PASSWORD || "",
  },
};

export function requireRoleCreds(role: "admin" | "auditor" | "technician") {
  const creds = ENV[role];
  if (!creds.username || !creds.password) {
    throw new Error(
      `Missing EVAL_${role.toUpperCase()}_USERNAME or EVAL_${role.toUpperCase()}_PASSWORD environment variables.`
    );
  }
  return creds;
}
