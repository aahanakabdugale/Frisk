import Dexie, { type Table } from "dexie";
import type { AuditReport } from "../frontend/src/agentproof/report";

export type ActivityEventType =
  | "origin_contact"
  | "audit_completed"
  | "action_decision"
  | "change_detected"
  | "error";

export interface ActivityLogEntry {
  id?: number;
  timestamp: string;
  type: ActivityEventType;
  origin: string;
  networkName: string;
  decision: "approved" | "declined" | "blocked" | "info";
  summary: string;
  sentKeys?: string[];
  blockedKeys?: string[];
  status?: string;
}

export interface ApprovedHashRecord {
  key: string; // `${origin}::${networkName}`
  origin: string;
  networkName: string;
  manifestHash: string;
  networkHash: string;
  manifestText: string;
  networkText: string;
  approvedAt: string;
}

export interface SettingRecord {
  key: string;
  value: string;
}

export class FriskDatabase extends Dexie {
  activityLogs!: Table<ActivityLogEntry, number>;
  approvedHashes!: Table<ApprovedHashRecord, string>;
  reports!: Table<AuditReport, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super("frisk_db");
    this.version(1).stores({
      activityLogs: "++id, timestamp, origin, type, decision",
      approvedHashes: "key, origin, networkName, approvedAt",
      reports: "id, peerUrl, origin, overallStatus, checkedAt",
      settings: "key",
    });
  }
}

export const db = new FriskDatabase();
