export function registerActions(actions) {
  actions.register({
    name: "run_audit",
    description: "Run AgentProof checks on a peer agent network URL after user consent.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        peer_url: {
          type: "string",
          description: "Full URL of the peer agent network to audit.",
        },
      },
      required: ["peer_url"],
      additionalProperties: false,
    },
    execute: async ({ peer_url }) => {
      return {
        status: "Not checked",
        note: `Audit requested for ${peer_url}. Use the Frisk UI to approve origin contact.`,
      };
    },
  });
}
